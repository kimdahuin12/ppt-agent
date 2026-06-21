<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Cursor Cloud specific instructions

- Single Next.js 16 app (`ppt-agent`); no database, no separate backend, no containers. Standard commands live in `package.json` (`dev`/`build`/`start`/`lint`) and the README.
- Dev server: `npm run dev` serves the whole app (UI + the `/api/generate-deck` SSE route) on `http://localhost:3000`.
- Demo mode is the default with no setup: when neither `OPENAI_API_KEY` (env/`.env.local`) nor a UI-supplied API key is present, the app uses `mockProvider` and generates a real `.pptx` end-to-end. Provide `OPENAI_API_KEY` only to exercise the real OpenAI path.
- The generate API streams Server-Sent Events; the final `complete` event carries the deck as base64 PPTX in `pptxBase64` (decode to a `PK`/zip `.pptx`).
- `npm run lint` currently reports only `no-unused-vars` warnings (0 errors); treat warnings as pre-existing, not setup failures.
