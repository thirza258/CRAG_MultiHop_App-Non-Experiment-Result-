# Translation Guidelines

## Workflow

- English (`en`) is the source. Preserve key names and interpolation variables such as `{{count}}` and `{{name}}` exactly.
- Translate intent, not word order. Keep labels short, use natural instructions, and preserve polite, professional tone.
- Do not translate API fields, route slugs, model IDs, identifiers, code, or user-provided content.
- Keep technical names such as CRAG, RAG, BM25, ChromaDB, and OpenRouter when they help users recognize the feature. Explain them in surrounding copy when needed.
- Assign content status explicitly: `draft`, `machine-translated`, `reviewed`, or `published`. A machine translation is not human-reviewed copy.
- UI catalog status lives in `frontend/src/i18n/catalogStatus.js`; public route status lives in `frontend/src/i18n/contentStatus.js`. Keep both in sync when reviews are completed.
- Have a fluent reviewer check meaning, terminology, punctuation, truncation, accessibility text, and screenshots before publishing a locale for search.

## Locale notes

- `zh-CN`: Simplified Chinese for Mainland China. Prefer concise UI labels and Chinese punctuation.
- `ja`: Use polite Japanese interface language. Keep product and model names in their original form.
- `hi`: Use contemporary Hindi in Devanagari. Commonly recognized technical terms may remain in English where that is clearer.
- `id`: Use clear, professional Bahasa Indonesia. Avoid overly formal phrasing.
- `es`: Use neutral international Spanish. Avoid region-specific slang.
- `ru`: Use natural contemporary Russian and check grammatical case and agreement.

## Glossary

| English term | Translation guidance |
|---|---|
| Document | 文档 / ドキュメント / दस्तावेज़ / dokumen / documento / документ; choose the most natural phrase in context. |
| Upload | 上传 / アップロード / अपलोड करना / unggah / subir / загрузить. |
| Indexing | 索引 / インデックス作成 / इंडेक्सिंग / pengindeksan / indexación / индексация. |
| Search / retrieval | 检索 / 検索 / खोज / pencarian / búsqueda / поиск. |
| Reranking | 重排 / 再ランキング / री-रैंकिंग / pemeringkatan ulang / reordenamiento / повторное ранжирование. |
| Faithfulness | 忠实度 / 忠実度 / तथ्यपरकता / kesetiaan / fidelidad / точность по источникам. |
| Multi-hop | 多跳 / マルチホップ / मल्टी-हॉप / multi-hop / varios pasos / многошаговый. |
| Ground truth | 标准答案 / 正解データ / सही उत्तर / jawaban acuan / referencia / эталонный ответ. |

The glossary gives preferred concepts, not literal replacements. Review the whole sentence for grammar and audience fit.
