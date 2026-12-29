# Put Zubaan online

This package is arranged for a GitHub repository with requirements.txt and render.yaml at its root. It excludes .env and all local environments. Keep your key in your local .env and enter it privately in Render's secret configuration.

1. Upload the extracted package contents to your GitHub repository. Include backend, frontend, demo, requirements.txt, render.yaml and .gitignore. Check that requirements.txt is at the repository root.
2. Sign in to Render at https://dashboard.render.com/ and connect GitHub. Choose New, Blueprint, then the Zubaan repository. Render reads render.yaml.
3. Enter SARVAM_API_KEY in Render's private environment variable field when prompted. Confirm the Free plan and deploy.
4. Wait for Live and open the service's HTTPS onrender.com address. Test the fictional demo, then a live comparison with fictional inputs. Check microphone permission and read-aloud.
5. Share that HTTPS address in Discord. Your computer can be switched off.

Render's free web services sleep after 15 minutes of inactivity and wake on requests, so the first visit can be slow. Check current quotas at https://render.com/docs/free. Sarvam usage is billed separately to the key owner. This build has a basic per-IP rate limit. Set available provider spending controls before sharing widely.

GitHub Pages serves static files and cannot execute this FastAPI backend. The Render service runs both the UI and API together.

A key being configured does not prove that Sarvam accepts it. The /api/health route checks configuration presence only. Check the result of a live comparison before announcing the site.

## Document-reading upgrade

This release adds native PDF and OCR packages. Rebuild dependencies when updating. OCR uses additional RAM and CPU. The free hosting tier has not been validated for OCR capacity. Test a photo and a five-page PDF on the deployed instance before sharing. Some Linux hosts need libgl1 and libglib2.0-0 for OpenCV. If logs report libGL.so.1 missing, use a Docker deployment with these system packages installed. Review THIRD-PARTY.md before publishing.
