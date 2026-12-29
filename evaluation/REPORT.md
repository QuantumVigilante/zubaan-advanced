# Verification report

## Observed checks

- 22 backend tests passed on Linux with Python 3.12. The suite includes a mocked Sarvam client, transient retry, incomplete promise handling, rejected reviews, exact quote verification, Unicode offsets and upload limits.
- Actual PDF text extraction passed, including a rotated page and bounded coordinates. Actual English-photo OCR recovered the fee amount and cancellation text from a generated image.
- All 20 authored demo findings across the English and Hindi scenarios passed source verification. This establishes consistency of the demonstrations, not live model accuracy.
- Chromium checks passed at widths of 1440, 375 and 320 pixels. They exercised scenario selection, comparison, evidence selection, question-card download, Hindi, Parent mode and horizontal overflow.
- Real PDF upload through the UI passed. The extraction-review gate blocked comparison until confirmed. Page overlays appeared for a mocked comparison response. Editing the source disabled stale page highlights.
- A simulated Chromium microphone produced WAV data and a mocked Hindi transcript. Physical microphones and live transcription were not tested.
- After accessibility fixes, axe reported no violations in the scanned English home, document evidence and Hindi Parent-mode states. Human screen-reader testing and full WCAG 2.2 AA certification remain outstanding.
- Filters and Parent-mode back navigation passed. Bundled fonts load locally. Python source parses successfully.

## Live evaluation

No live Sarvam evaluation was run. Account access, latency, translation quality, actual contradiction recall and false support rates remain unmeasured. The included runner accepts an explicit --live flag and uses only fictional examples. It reports counts and failures without saving provider responses or source content.

The six-case corpus contains 20 expected promises across loan, insurance and subscription scenarios in English and Hindi. It is a small regression set authored alongside the application. Different promise segmentation is scored as a mismatch. Broader independently labelled data is required for a meaningful accuracy claim.

## Deployment and platform limits

Windows launcher logic was reviewed, but Windows execution and native dependency installation were not tested here. Use 64-bit Python 3.12. OCR capacity on free hosting is unverified. The OCR engine is intended here for printed English documents, with human review required. Long documents, handwriting and complex tables need manual handling.
