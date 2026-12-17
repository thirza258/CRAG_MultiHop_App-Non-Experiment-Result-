"""Tests for the LLM client retry wrapper."""

import unittest
from unittest import mock

try:
    from ai_handler import llm
    from ai_handler import openrouter
    from common.runtime import context as runtime_context
    IMPORT_ERROR = ""
except Exception as exc:
    llm = None
    openrouter = None
    runtime_context = None
    IMPORT_ERROR = str(exc)


def _response(content):
    resp = mock.Mock()
    resp.choices = [mock.Mock(message=mock.Mock(content=content))]
    return resp


@unittest.skipIf(llm is None, f"ai_handler.llm unavailable: {IMPORT_ERROR}")
class ChatWithRetryTests(unittest.TestCase):
    def setUp(self):
        sleep_patcher = mock.patch.object(llm.time, "sleep")
        sleep_patcher.start()
        self.addCleanup(sleep_patcher.stop)

    def _call(self, client):
        return llm._chat_with_retry(client, "OpenRouter", "test-model", "hi", 0.0)

    def test_returns_stripped_content_on_success(self):
        client = mock.Mock()
        client.chat.completions.create.return_value = _response("  hello  ")

        self.assertEqual(self._call(client), "hello")
        client.chat.completions.create.assert_called_once()

    def test_none_content_becomes_empty_string(self):
        client = mock.Mock()
        client.chat.completions.create.return_value = _response(None)

        self.assertEqual(self._call(client), "")

    def test_retries_transient_failure_then_succeeds(self):
        client = mock.Mock()
        client.chat.completions.create.side_effect = [
            ConnectionError("blip"),
            _response("answer"),
        ]

        self.assertEqual(self._call(client), "answer")
        self.assertEqual(client.chat.completions.create.call_count, 2)

    def test_returns_error_string_after_all_attempts_fail(self):
        client = mock.Mock()
        client.chat.completions.create.side_effect = ConnectionError("down")

        result = self._call(client)

        self.assertEqual(
            client.chat.completions.create.call_count, llm._MAX_ATTEMPTS
        )
        self.assertIn("OpenRouter Error", result)
        self.assertIn("down", result)


def _credit_error(message="Insufficient credits"):
    err = RuntimeError(message)
    err.status_code = 402
    return err


def _embed_resp(vectors):
    resp = mock.Mock()
    resp.data = [mock.Mock(embedding=vec, index=i) for i, vec in enumerate(vectors)]
    return resp


@unittest.skipIf(openrouter is None, f"ai_handler.openrouter unavailable: {IMPORT_ERROR}")
class FreeEmbeddingFallbackTests(unittest.TestCase):
    def test_free_embedding_models_are_non_empty_and_free(self):
        self.assertTrue(openrouter.FREE_OPENROUTER_EMBEDDING_MODELS)
        for model_id in openrouter.FREE_OPENROUTER_EMBEDDING_MODELS:
            self.assertTrue(model_id.endswith(":free"))

    def test_get_shuffled_free_embedding_models_shuffles_without_mutating_source(self):
        original = list(openrouter.FREE_OPENROUTER_EMBEDDING_MODELS)
        with mock.patch.object(openrouter.random, "shuffle", side_effect=lambda seq: seq.reverse()):
            shuffled = openrouter.get_shuffled_free_embedding_models()

        self.assertEqual(shuffled, list(reversed(original)))
        self.assertEqual(openrouter.FREE_OPENROUTER_EMBEDDING_MODELS, original)

    def test_session_free_embedding_models_shuffle_once_per_session(self):
        calls = 0

        def fake_shuffle(seq):
            nonlocal calls
            calls += 1
            if calls % 2 == 1:
                seq.reverse()

        with mock.patch.object(openrouter.random, "shuffle", side_effect=fake_shuffle):
            with runtime_context.use_runtime(runtime_context.RuntimeSettings()):
                first = openrouter.get_session_free_embedding_models()
                second = openrouter.get_session_free_embedding_models()
            with runtime_context.use_runtime(runtime_context.RuntimeSettings()):
                next_session = openrouter.get_session_free_embedding_models()

        self.assertEqual(first, second)
        self.assertEqual(first, list(reversed(openrouter.FREE_OPENROUTER_EMBEDDING_MODELS)))
        self.assertEqual(next_session, list(openrouter.FREE_OPENROUTER_EMBEDDING_MODELS))
        self.assertEqual(calls, 2)

    def test_falls_back_to_shuffled_free_embedding_model_on_402(self):
        client = mock.Mock()
        client.embeddings.create.side_effect = [
            _credit_error(),
            _embed_resp([[0.5, 0.6]]),
        ]

        with mock.patch.object(
            openrouter,
            "get_session_free_embedding_models",
            return_value=["nvidia/nemotron-3.5-embed-8b:free", "nvidia/nemotron-3.5-embed-1b:free"],
        ):
            vecs, used_model = openrouter.create_embeddings_with_fallback(
                client, ["hello"], "google/gemini-embedding-2-preview"
            )

        self.assertEqual(vecs, [[0.5, 0.6]])
        self.assertEqual(used_model, "nvidia/nemotron-3.5-embed-8b:free")
        self.assertEqual(
            [c.kwargs["model"] for c in client.embeddings.create.call_args_list],
            ["google/gemini-embedding-2-preview", "nvidia/nemotron-3.5-embed-8b:free"],
        )

    def test_restarts_all_batches_from_zero_when_later_batch_hits_402(self):
        client = mock.Mock()
        client.embeddings.create.side_effect = [
            _embed_resp([[0.1]]),
            _credit_error(),
            RuntimeError("first free model down"),
            _embed_resp([[0.9]]),
            _embed_resp([[0.8]]),
        ]

        with mock.patch.object(
            openrouter,
            "get_session_free_embedding_models",
            return_value=["nvidia/nemotron-3.5-embed-1b:free", "nvidia/nemotron-3.5-embed-8b:free"],
        ):
            vecs, used_model = openrouter.create_embeddings_with_fallback(
                client, ["a", "b"], "paid/model", batch_size=1
            )

        self.assertEqual(vecs, [[0.9], [0.8]])
        self.assertEqual(used_model, "nvidia/nemotron-3.5-embed-8b:free")
        self.assertEqual(
            [c.kwargs["model"] for c in client.embeddings.create.call_args_list],
            [
                "paid/model",
                "paid/model",
                "nvidia/nemotron-3.5-embed-1b:free",
                "nvidia/nemotron-3.5-embed-8b:free",
                "nvidia/nemotron-3.5-embed-8b:free",
            ],
        )

    def test_does_not_fall_back_on_non_credit_errors(self):
        client = mock.Mock()
        client.embeddings.create.side_effect = ConnectionError("network down")

        with mock.patch.object(openrouter, "get_session_free_embedding_models") as get_free:
            with self.assertRaises(ConnectionError):
                openrouter.create_embeddings_with_fallback(
                    client, ["a"], "paid/model", fail_on_error=True
                )

        get_free.assert_not_called()

    def test_wrapper_falls_back_and_pins_chosen_free_model(self):
        from ai_handler import wrapper

        calls = []

        class StubOpenAIEmbeddings:
            def __init__(self, api_key, base_url, model):
                self.model = model

            def embed_query(self, text):
                calls.append(("query", self.model))
                if self.model == "paid/embed":
                    raise _credit_error()
                return [0.2, 0.3]

            def embed_documents(self, texts):
                calls.append(("docs", self.model))
                return [[0.4, 0.5] for _ in texts]

        with mock.patch.object(wrapper, "OpenAIEmbeddings", StubOpenAIEmbeddings), \
                mock.patch.object(
                    wrapper,
                    "get_session_free_embedding_models",
                    return_value=["nvidia/nemotron-3.5-embed-8b:free", "nvidia/nemotron-3.5-embed-1b:free"],
                ):
            emb = wrapper._FallbackOpenRouterEmbeddings(api_key="sk-or-test", model="paid/embed")
            q_vec = emb.embed_query("question")
            d_vecs = emb.embed_documents(["doc1"])

        self.assertEqual(q_vec, [0.2, 0.3])
        self.assertEqual(d_vecs, [[0.4, 0.5]])
        self.assertEqual(emb.model, "nvidia/nemotron-3.5-embed-8b:free")
        self.assertEqual(
            calls,
            [
                ("query", "paid/embed"),
                ("query", "nvidia/nemotron-3.5-embed-8b:free"),
                ("docs", "nvidia/nemotron-3.5-embed-8b:free"),
            ],
        )


@unittest.skipIf(llm is None, f"ai_handler.llm unavailable: {IMPORT_ERROR}")
class FreeChatFallbackTests(unittest.TestCase):
    def test_free_chat_models_are_valid_openrouter_free_ids(self):
        self.assertTrue(llm.FREE_OPENROUTER_MODELS)
        for model_id in llm.FREE_OPENROUTER_MODELS:
            self.assertTrue(model_id == "openrouter/free" or model_id.endswith(":free"))

    def test_session_free_chat_models_shuffle_once_per_session(self):
        calls = 0

        def fake_shuffle(seq):
            nonlocal calls
            calls += 1
            if calls % 2 == 1:
                seq.reverse()

        with mock.patch.object(llm.random, "shuffle", side_effect=fake_shuffle):
            with runtime_context.use_runtime(runtime_context.RuntimeSettings()):
                first = llm.get_session_free_models()
                second = llm.get_session_free_models()
            with runtime_context.use_runtime(runtime_context.RuntimeSettings()):
                next_session = llm.get_session_free_models()

        self.assertEqual(first, second)
        self.assertEqual(first, list(reversed(llm.FREE_OPENROUTER_MODELS)))
        self.assertEqual(next_session, list(llm.FREE_OPENROUTER_MODELS))
        self.assertEqual(calls, 2)

    def test_chat_with_retry_falls_back_to_session_shuffled_free_llm_on_402(self):
        client = mock.Mock()
        client.chat.completions.create.side_effect = [
            _credit_error(),
            _response("free answer"),
        ]

        with mock.patch.object(
            llm, "get_session_free_models", return_value=["google/gemma-4-26b-a4b-it:free"]
        ):
            result = llm._chat_with_retry(
                client, "OpenRouter", "paid/chat-model", "hi", 0.0
            )

        self.assertEqual(result, "free answer")
        self.assertEqual(
            [c.kwargs["model"] for c in client.chat.completions.create.call_args_list],
            ["paid/chat-model", "google/gemma-4-26b-a4b-it:free"],
        )

    def test_chat_wrapper_falls_back_and_pins_free_llm_on_402(self):
        from ai_handler import wrapper
        from langchain_core.messages import AIMessage, HumanMessage
        from langchain_core.outputs import ChatGeneration, ChatResult

        calls = []

        def fake_generate(self_chat, messages, stop=None, run_manager=None, **kwargs):
            calls.append(self_chat.model_name)
            if self_chat.model_name == "paid/judge":
                raise _credit_error()
            return ChatResult(generations=[ChatGeneration(message=AIMessage(content="ok"))])

        with mock.patch.object(wrapper.ChatOpenAI, "_generate", fake_generate), \
                mock.patch.object(
                    wrapper._FallbackOpenRouterChat,
                    "_generate",
                    wrapper._FallbackOpenRouterChat._generate,
                ), \
                mock.patch.object(
                    wrapper,
                    "get_session_free_models",
                    return_value=["google/gemma-4-26b-a4b-it:free"],
                ):
            chat = wrapper._FallbackOpenRouterChat(
                api_key="sk-or-test",
                base_url=openrouter.OPENROUTER_BASE_URL,
                model="paid/judge",
                temperature=0,
            )
            res = chat._generate([HumanMessage(content="grade this")])
            res2 = chat._generate([HumanMessage(content="grade next")])

        self.assertEqual(res.generations[0].message.content, "ok")
        self.assertEqual(res2.generations[0].message.content, "ok")
        self.assertEqual(chat.model_name, "google/gemma-4-26b-a4b-it:free")
        self.assertEqual(
            calls,
            ["paid/judge", "google/gemma-4-26b-a4b-it:free", "google/gemma-4-26b-a4b-it:free"],
        )


if __name__ == "__main__":
    unittest.main()
