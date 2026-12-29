# Zubaan Advanced

**Check what you were promised against what you’re about to sign.**

A salesperson says the processing fee is zero. The loan agreement lists ₹2,500 plus tax. Zubaan pairs the spoken promise with the written clause, shows the difference, and helps you ask for clarification in writing.

Built for the **Sarvam Year-End Hackathon · Save More Money** track.

![Zubaan showing a processing fee contradiction with the relevant line highlighted on the fictional sample agreement](docs/evidence.png)

*Fictional loan example showing how document highlighting works.*

## Try it in a minute

1. Open Zubaan and pick **The zero-fee loan**.
2. Select **Check these promises**. The sample confirms **1 of 4** promises in writing.
3. Select the processing fee, annual fee waiver, and early closure findings. Follow each one to its clause.
4. Switch to **हिन्दी**, turn on **Parent mode**, or download the question card to take into the conversation.

The fictional examples run without a key. Their verdicts are authored and checked against the sample texts. Custom comparisons and speech use Sarvam.

## How a live check works

| Stage | What Zubaan does |
| --- | --- |
| Capture | Record a short pitch, upload a WAV, or type the spoken promises. |
| Read | Upload a PDF, JPG, or PNG and review extracted text, amounts, and reading order. |
| Compare | Extract individual promises, compare each against the supplied terms, and review the verdicts for missed conditions. |
| Verify | Check each evidence quote against the source and highlight its location. Unverified findings are marked **Check manually**. |
| Ask | Download a question card, or hear an explanation in your preferred language. |

**Quick links** · [Windows setup](UPDATE-WINDOWS.md) · [Deploy on Render](DEPLOY.md) · [Verification report](evaluation/REPORT.md)

## Run

Use Python 3.12, 64-bit. On Windows, copy your existing .env next to start.cmd and double-click start.cmd. It creates a local environment, checks dependencies and starts the app. Open http://127.0.0.1:8000 after the server starts. Keep the terminal open for local use.

On macOS or Linux, from the folder containing requirements.txt, run

```sh
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m uvicorn backend.main:app --no-access-log
```

Copy .env.example to .env only for a fresh setup. Add your key locally, or preserve an existing .env. Environment variables override .env. The sample scenarios work without a key. Live comparison, transcription and speech need Sarvam access. Never put a key in frontend code.

## What changed

- PDF, JPG and PNG upload. Text PDFs use PyMuPDF. Scanned pages and images use local RapidOCR. The preview keeps page images and bounding boxes in browser memory and highlights blocks containing the verified quote.
- Required extraction review. Amounts, tables and reading order must be checked. Editing text disables page highlights so stale coordinates cannot be presented as evidence.
- Full English and Hindi primary workflows. Original quotations stay in their source language. AI explanations and questions use the chosen interface language. Voice results support Hindi, Tamil, Telugu, Bengali, Marathi and English.
- Three live reasoning stages. Extract verbatim promises, compare each against the complete supplied text, then audit verdicts for missed conditions. Missing extracted fragments or incomplete responses fail the request. Rejected findings become Check manually and earn no score.
- Exact quote and promise verification, code-point offsets, first-match line numbers and traceable source highlights. Repeated text uses the first matching occurrence.
- Fee differences calculated in code only when a contradicted fee has exactly one explicit rupee amount in each side. These are differences between quoted figures. They are not a savings total and do not reconcile tax, duration or eligibility.
- Three explicitly authored fictional scenarios covering conditional fee waivers, early closure, waiting periods, absent benefits and refund conditions. Demo verdicts are scripted and checked against source text. Live AI uses no prewritten answers.
- Fraunces editorial headings, Manrope interface text and Noto Sans Devanagari for Hindi. Fonts and their open licenses are bundled locally.
- A downloadable offline question card with quotes and explanations, Parent mode, result filters, keyboard support, reduced motion, and microphone recording converted to PCM WAV in memory.

## Limits and privacy

Documents up to 8 MiB, 5 pages, 15,000 extracted characters and 12-megapixel photos. Unsupported or unreadable pages fail with a friendly error. OCR runs in an isolated process with a 75-second limit. There are at most two active document readers per process. Encrypted PDFs must be unlocked locally. Handwriting, Hindi photo OCR and complex table interpretation are unsupported. Text-based PDFs may contain Indic text, depending on embedded font encoding. Verify extraction.

Audio upload requires 16-bit PCM WAV, 8–48 kHz, mono/stereo, strictly under 30 seconds, up to 6 MiB. Browser recording stops at 28 seconds and encodes at most 29 seconds. Browser permission plus HTTPS or localhost is required. Correct the transcript before comparing.

Pitch up to 3,000 characters, document up to 15,000 characters and 15 promises. The app rejects incomplete output rather than silently dropping promises. Speech input is up to 1,800 characters and translated output up to 2,500. Select one finding to listen.

The app has no database or document storage. Document processing and page previews use memory. Live text and audio are sent to Sarvam. Provider retention is separate and has not been verified. Downloads create local files under the user's control. Close the tab after use. Logs omit user content. Do not enable access/debug logging for real documents.

Each provider call has a 35-second SDK timeout, 40-second outer timeout and one transient retry with SDK retries disabled. Comparison involves three sequential calls and can take several minutes with retries. Public hosting may impose shorter timeouts. Rate limiting is per client IP, per process, 20 POSTs per minute. Host spending controls and reliable IP/proxy configuration are necessary for a public live service. See DEPLOY.md.

Exact quotes and a second AI review cannot establish semantic correctness. The same model performs both reasoning stages and can repeat errors. The extractor can miss promises. No confidence percentage or legal safety score is claimed. This is not legal or financial advice.

## Tests and evaluation

Run from the project root after installation

```sh
python -m pytest -q
```

Tests include mocked Sarvam retry and failure behavior, quote checks, Unicode offsets, incomplete claim handling, review rejection, request limits, source checking across 20 English/Hindi demo findings, actual PDF extraction, rotated-page coordinates and real English-photo OCR. The tests use only generated or fictional material.

The live evaluation corpus has six English/Hindi cases with 20 expected promises. To measure a real Sarvam deployment, run

```sh
python -m evaluation.run --live
```

This explicitly triggers billed API calls with fictional data and writes evaluation/live-results.json. It reports exact promise/verdict matches, contradictions found, unsupported support labels and failures. Different claim segmentation counts as a mismatch. This is a small authored regression corpus, not a representative benchmark. No live accuracy percentage is provided because no live evaluation was run here. Read evaluation/REPORT.md for observed checks.

## API

- GET /api/health returns readiness and configuration presence, never key validity.
- GET /api/scenarios returns authored fictional examples. GET /api/demo preserves the original simple-fee sample.
- POST /api/document accepts raw application/pdf, image/png or image/jpeg bytes and returns extracted text, page previews, bounding boxes and a review notice.
- POST /api/transcribe accepts raw audio/wav and returns pitch text.
- POST /api/compare accepts pitch, paper, language, demo and optional scenario. It returns findings with source offsets, verdicts, questions, verified counts and optional fee differences.
- POST /api/speech accepts language and text and returns base64 WAV plus translation.

## Model verification

Checked against Sarvam documentation during development

- https://docs.sarvam.ai/api-reference/speech-to-text/transcribe.md lists saaras:v4, transcribe mode and the 30-second REST limit.
- https://docs.sarvam.ai/api-reference/chat/chat-completions-v2.md lists sarvam-105b and JSON object output. The app requests 6,000 maximum output tokens and validates returned schemas.
- https://docs.sarvam.ai/api-reference/text-to-speech/convert.md lists bulbul:v3, shubh, WAV output, the selected languages and the 2,500-character text limit.

Unverified items include live account model access, authentication, billed usage, latency, spoken-language quality, live comparison accuracy, Windows physical microphone behavior and public host capacity for OCR. Linux real PDF/photo tests and Chromium simulated-microphone checks passed. Automated accessibility scans complement manual testing and do not certify WCAG conformance.

## 60-second presentation

0–10 seconds. “A parent hears that a loan has no fees. The agreement says something else.” Open the fictional zero-fee loan.

10–25 seconds. Compare and select the processing fee. “The promise says ₹0. The clause charges ₹2,500 before tax. The source is right here.” Show the exact highlighted text. Label it as an authored fictional demo.

25–38 seconds. Select the annual fee and early closure. “This waiver requires spending. This cancellation promise has a 12-instalment wait and a 3% charge.”

38–48 seconds. Switch to Hindi, compare again and enable Parent mode. “One promise at a time, in language my parents can understand.”

48–60 seconds. Show the question card. For a separately rehearsed live demo, upload demo/loan-sample.pdf, review text, enter a short Hindi promise and run a live comparison. Demonstrate page evidence and speech only after testing the real key. “Now we know what to ask before we sign.”

For repeatable browser checks, install requirements-dev.txt, run `python -m playwright install chromium`, start the server and run `python scripts/check_browser.py` in a second terminal. Set ZUBAAN_TEST_URL to test another origin. These checks use the fictional demos and do not call Sarvam.

Dependency license notes are in THIRD-PARTY.md. PyMuPDF uses AGPL-3.0 or a commercial license.
