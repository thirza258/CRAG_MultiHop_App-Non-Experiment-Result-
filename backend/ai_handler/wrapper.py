"""RAGAS judge wrappers.

These build the LangChain clients RAGAS grades answers with. Two deliberate
choices here:

* The **key** is resolved from the current request, so a user who brought their
  own key pays for their own evaluation instead of silently spending the
  server's.
* The **models** are not. They stay whatever the pipeline configured as its
  judge (``evaluation_llm_model`` / ``evaluation_embedding_model``) rather than
  following the user's model pick — a judge that is the same model as the one
  being judged scores its own output, which is exactly the bias the separate
  judge configuration exists to avoid.
"""

import logging

from langchain_core.embeddings import Embeddings
from langchain_openai import ChatOpenAI, OpenAIEmbeddings
from pydantic import PrivateAttr
from ragas.llms import LangchainLLMWrapper
from ragas.embeddings import LangchainEmbeddingsWrapper

from ai_handler.llm import get_session_free_models
from ai_handler.openrouter import (
    OPENROUTER_BASE_URL,
    MissingAPIKeyError,
    get_session_free_embedding_models,
    is_credit_exhausted_error,
)
from common.runtime import api_keys as api_keys_module
from common.runtime.context import openrouter_api_key, request_secrets

logger = logging.getLogger(__name__)


def _judge_api_key() -> str:
    """The key the judge should spend, or raise if there is none to spend."""
    key = openrouter_api_key()
    if not key:
        raise MissingAPIKeyError(
            "No OpenRouter API key available for answer evaluation."
        )
    return key


class _FallbackOpenRouterChat(ChatOpenAI):
    """ChatOpenAI with session-shuffled free OpenRouter fallback on 402."""

    _fallback_models: list[str] = PrivateAttr(default_factory=lambda: get_session_free_models())

    def _generate(self, messages, stop=None, run_manager=None, **kwargs):
        try:
            return super()._generate(messages, stop=stop, run_manager=run_manager, **kwargs)
        except Exception as exc:
            if not is_credit_exhausted_error(exc):
                raise
            logger.warning(
                "[Evaluation] OpenRouter credits exhausted (%s), falling back to shuffled free chat models",
                api_keys_module.scrub(str(exc), request_secrets()),
            )
            for free_model in [m for m in self._fallback_models if m != self.model_name]:
                try:
                    delegate = ChatOpenAI(
                        api_key=self.openai_api_key,
                        base_url=OPENROUTER_BASE_URL,
                        model=free_model,
                        temperature=self.temperature,
                    )
                    result = delegate._generate(
                        messages, stop=stop, run_manager=run_manager, **kwargs
                    )
                    self.model_name = free_model
                    logger.info("[Evaluation] Fallback succeeded with free model: %s", free_model)
                    return result
                except Exception as fb_exc:
                    logger.warning(
                        "[Evaluation] Free chat model %s failed: %s",
                        free_model,
                        api_keys_module.scrub(str(fb_exc), request_secrets()),
                    )
            raise

    async def _agenerate(self, messages, stop=None, run_manager=None, **kwargs):
        try:
            return await super()._agenerate(messages, stop=stop, run_manager=run_manager, **kwargs)
        except Exception as exc:
            if not is_credit_exhausted_error(exc):
                raise
            logger.warning(
                "[Evaluation] OpenRouter credits exhausted (%s), falling back to shuffled free chat models",
                api_keys_module.scrub(str(exc), request_secrets()),
            )
            for free_model in [m for m in self._fallback_models if m != self.model_name]:
                try:
                    delegate = ChatOpenAI(
                        api_key=self.openai_api_key,
                        base_url=OPENROUTER_BASE_URL,
                        model=free_model,
                        temperature=self.temperature,
                    )
                    result = await delegate._agenerate(
                        messages, stop=stop, run_manager=run_manager, **kwargs
                    )
                    self.model_name = free_model
                    logger.info("[Evaluation] Fallback succeeded with free model: %s", free_model)
                    return result
                except Exception as fb_exc:
                    logger.warning(
                        "[Evaluation] Free chat model %s failed: %s",
                        free_model,
                        api_keys_module.scrub(str(fb_exc), request_secrets()),
                    )
            raise


def llm_langchain_wrapper(model_name: str):
    langchain_llm = _FallbackOpenRouterChat(
        api_key=_judge_api_key(),
        base_url=OPENROUTER_BASE_URL,
        model=model_name,
        temperature=0,
    )
    return LangchainLLMWrapper(langchain_llm)


class _FallbackOpenRouterEmbeddings(Embeddings):
    """OpenAIEmbeddings with session-shuffled free OpenRouter fallback on 402."""

    def __init__(self, api_key: str, model: str):
        self.api_key = api_key
        self.model = model
        # Capture the session's shuffled order at construction time so RAGAS
        # worker threads stay consistent with the enclosing request session.
        self._fallback_models = get_session_free_embedding_models()

    def _client_for(self, model_name: str) -> OpenAIEmbeddings:
        return OpenAIEmbeddings(
            api_key=self.api_key,
            base_url=OPENROUTER_BASE_URL,
            model=model_name,
        )

    def _call_with_fallback(self, method_name: str, arg):
        try:
            return getattr(self._client_for(self.model), method_name)(arg)
        except Exception as exc:
            if not is_credit_exhausted_error(exc):
                raise
            logger.warning(
                "[Evaluation] OpenRouter credits exhausted (%s), falling back to shuffled free embedding models",
                api_keys_module.scrub(str(exc), request_secrets()),
            )
            for free_model in [m for m in self._fallback_models if m != self.model]:
                try:
                    result = getattr(self._client_for(free_model), method_name)(arg)
                    self.model = free_model
                    logger.info(
                        "[Evaluation] Fallback succeeded with free embedding model: %s",
                        free_model,
                    )
                    return result
                except Exception as fb_exc:
                    logger.warning(
                        "[Evaluation] Free embedding model %s failed: %s",
                        free_model,
                        api_keys_module.scrub(str(fb_exc), request_secrets()),
                    )
            raise

    def embed_documents(self, texts: list[str]) -> list[list[float]]:
        return self._call_with_fallback("embed_documents", texts)

    def embed_query(self, text: str) -> list[float]:
        return self._call_with_fallback("embed_query", text)


def embeddings_langchain_wrapper(model_name: str):
    langchain_embeddings = _FallbackOpenRouterEmbeddings(
        api_key=_judge_api_key(),
        model=model_name,
    )
    return LangchainEmbeddingsWrapper(langchain_embeddings)
