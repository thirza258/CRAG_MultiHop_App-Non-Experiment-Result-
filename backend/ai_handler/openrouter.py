"""Shared OpenRouter client construction.

Every component that talks to OpenRouter used to build its own ``OpenAI`` client
in ``__init__`` from ``os.getenv("OPENROUTER_API_KEY")``, and two of them raised
when that variable was missing. That had two consequences worth removing:

1. A deployment where users bring their own keys and the server has none could
   not even *construct* the pipeline — startup died on the first retriever.
2. The key was frozen at construction, so a per-request key was impossible on a
   singleton pipeline.

So clients are built here, on demand, from the key that applies to the current
request (see :mod:`common.runtime.context`), and cached by key fingerprint so a
call chain does not pay for a new client per step.
"""

import logging
import random
import threading
from typing import Any, Optional, Sequence

from openai import OpenAI

from common.runtime import api_keys as api_keys_module
from common.runtime.context import (
    get_or_set_session_free_embedding_models,
    openrouter_api_key,
    request_secrets,
)

logger = logging.getLogger(__name__)

OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1"

#: OpenRouter attributes traffic to an app with these; they are not credentials.
OPENROUTER_HEADERS = {
    "HTTP-Referer": "https://crag.nevatal.id",
    "X-Title": "CRAG MultiHop RAG",
}

#: Free embedding models listed on OpenRouter's /api/v1/embeddings/models catalog.
FREE_OPENROUTER_EMBEDDING_MODELS = [
    "nvidia/nemotron-3.5-embed-1b:free",
    "nvidia/nemotron-3.5-embed-8b:free",
]


def get_shuffled_free_embedding_models() -> list[str]:
    """Return free OpenRouter embedding models in a freshly shuffled order."""
    models = list(FREE_OPENROUTER_EMBEDDING_MODELS)
    random.shuffle(models)
    return models


def get_session_free_embedding_models() -> list[str]:
    """Return free OpenRouter embedding models shuffled once per runtime session."""
    return get_or_set_session_free_embedding_models(get_shuffled_free_embedding_models)


def is_credit_exhausted_error(exc_or_status: Any, message: str = "") -> bool:
    """Return True when an OpenRouter error indicates exhausted credits/quota."""
    code = None
    if isinstance(exc_or_status, int):
        code = exc_or_status
    else:
        for attr in ("status_code", "http_status", "code"):
            val = getattr(exc_or_status, attr, None)
            if isinstance(val, int):
                code = val
                break
        if code is None and hasattr(exc_or_status, "response"):
            resp = getattr(exc_or_status, "response", None)
            code = getattr(resp, "status_code", None)

    msg_str = f"{exc_or_status} {message}".lower()
    if code == 402:
        return True

    if "rate limit" in msg_str and not any(k in msg_str for k in ("credit", "payment", "balance")):
        return False

    credit_keywords = (
        "402",
        "credit",
        "payment required",
        "run out of credits",
        "insufficient balance",
        "insufficient credits",
        "insufficient_quota",
        "exceeded your current quota",
        "out of credit",
    )
    return any(kw in msg_str for kw in credit_keywords)


class MissingAPIKeyError(RuntimeError):
    """No OpenRouter key for this request — neither the user's nor the server's.

    Raised at call time rather than construction time so the failure lands in
    the stage that needed the key, where the pipeline's per-stage guards can
    degrade instead of taking the whole query down.
    """


#: Small bound: enough that a handful of concurrent users each reuse a client,
#: small enough that a stream of distinct keys cannot grow this without limit.
_MAX_CACHED_CLIENTS = 32

_CLIENT_CACHE = {}
_CACHE_LOCK = threading.Lock()


def openrouter_client(api_key: Optional[str] = None) -> OpenAI:
    """An OpenAI-SDK client pointed at OpenRouter, for the effective key.

    ``api_key`` is for callers that already hold one (the Celery indexing path);
    everything else should pass nothing and let the request context decide.
    """
    key = (api_key or openrouter_api_key() or "").strip()
    if not key:
        raise MissingAPIKeyError(
            "No OpenRouter API key available. Add one in the chat settings, or "
            "set OPENROUTER_API_KEY on the server."
        )

    cache_key = api_keys_module.fingerprint(key)

    client = _CLIENT_CACHE.get(cache_key)
    if client is not None:
        return client

    with _CACHE_LOCK:
        # Re-check inside the lock: two threads can miss simultaneously.
        client = _CLIENT_CACHE.get(cache_key)
        if client is not None:
            return client

        if len(_CLIENT_CACHE) >= _MAX_CACHED_CLIENTS:
            # Plain clear rather than an LRU: clients are cheap to rebuild and
            # this only happens when many distinct keys are in flight.
            logger.info("[OpenRouter] client cache full — clearing")
            _CLIENT_CACHE.clear()

        client = OpenAI(
            base_url=OPENROUTER_BASE_URL,
            api_key=key,
            default_headers=dict(OPENROUTER_HEADERS),
        )
        _CLIENT_CACHE[cache_key] = client
        logger.info("[OpenRouter] built client for key %s", cache_key)

    return client


def has_openrouter_key() -> bool:
    """Whether this request could talk to OpenRouter at all."""
    return bool((openrouter_api_key() or "").strip())


def _embed_batch(
    client: OpenAI,
    batch: list[str],
    model: str,
    *,
    encoding_format: Optional[str],
    sort_by_index: bool,
    require_full_batch: bool,
) -> Optional[list[list[float]]]:
    """Embed one batch and return vectors, or None when response data is missing/incomplete."""
    kwargs: dict[str, Any] = {"input": batch, "model": model}
    if encoding_format is not None:
        kwargs["encoding_format"] = encoding_format

    response = client.embeddings.create(**kwargs)
    data = getattr(response, "data", None) or []
    if not data:
        return None
    if require_full_batch and len(data) != len(batch):
        return None
    if sort_by_index and all(isinstance(getattr(item, "index", None), int) for item in data):
        data = sorted(data, key=lambda item: item.index)
    return [item.embedding for item in data]


def create_embeddings_with_fallback(
    client: OpenAI,
    texts: Sequence[str],
    model: str,
    *,
    batch_size: int = 100,
    encoding_format: Optional[str] = None,
    sort_by_index: bool = False,
    require_full_batch: bool = False,
    fail_on_error: bool = False,
    allow_fallback: bool = True,
    log_prefix: str = "[OpenRouter]",
) -> tuple[list[list[float]], str]:
    """Embed ``texts`` with ``model``, falling back to shuffled free models on 402.

    If a credit-exhausted error occurs on any batch, fallback restarts from batch 0
    using one free model for the entire call so vectors never mix across models.
    Returns ``(embeddings, model_actually_used)``.
    """
    if not texts:
        return [], model

    effective_batch_size = len(texts) if not batch_size or batch_size < 1 else batch_size
    all_embeddings: list[list[float]] = []
    credit_error: Optional[Exception] = None
    aborted = False

    for i in range(0, len(texts), effective_batch_size):
        batch = list(texts[i : i + effective_batch_size])
        batch_num = i // effective_batch_size
        try:
            vecs = _embed_batch(
                client,
                batch,
                model,
                encoding_format=encoding_format,
                sort_by_index=sort_by_index,
                require_full_batch=require_full_batch,
            )
        except Exception as exc:
            if allow_fallback and is_credit_exhausted_error(exc):
                credit_error = exc
                break
            if fail_on_error:
                raise
            logger.error(
                "%s Error fetching embeddings for batch %d: %s",
                log_prefix,
                batch_num,
                api_keys_module.scrub(str(exc), request_secrets()),
            )
            if require_full_batch:
                aborted = True
                break
            continue

        if vecs is None:
            logger.warning(
                "%s No embedding data received for batch %d",
                log_prefix,
                batch_num,
            )
            if require_full_batch:
                aborted = True
                break
            continue

        all_embeddings.extend(vecs)

    if credit_error is not None:
        logger.warning(
            "%s OpenRouter credits exhausted (%s), falling back to shuffled free embedding models",
            log_prefix,
            api_keys_module.scrub(str(credit_error), request_secrets()),
        )
        candidates = [m for m in get_session_free_embedding_models() if m != model]
        for free_model in candidates:
            fb_embeddings: list[list[float]] = []
            fb_ok = True
            for i in range(0, len(texts), effective_batch_size):
                batch = list(texts[i : i + effective_batch_size])
                try:
                    vecs = _embed_batch(
                        client,
                        batch,
                        free_model,
                        encoding_format=encoding_format,
                        sort_by_index=sort_by_index,
                        require_full_batch=require_full_batch,
                    )
                except Exception as fb_exc:
                    logger.warning(
                        "%s Free embedding model %s failed: %s",
                        log_prefix,
                        free_model,
                        api_keys_module.scrub(str(fb_exc), request_secrets()),
                    )
                    fb_ok = False
                    break
                if vecs is None or len(vecs) != len(batch):
                    logger.warning(
                        "%s Free embedding model %s returned incomplete data for batch %d",
                        log_prefix,
                        free_model,
                        i // effective_batch_size,
                    )
                    fb_ok = False
                    break
                fb_embeddings.extend(vecs)

            if fb_ok and len(fb_embeddings) == len(texts):
                logger.info(
                    "%s Fallback succeeded with free embedding model: %s",
                    log_prefix,
                    free_model,
                )
                return fb_embeddings, free_model

        if fail_on_error:
            raise credit_error
        return [], model

    if aborted:
        return [], model

    return all_embeddings, model
