import os
from pathlib import Path
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[1]
load_dotenv(ROOT / ".env")
KEY = os.getenv("SARVAM_API_KEY", "").strip()
LIVE = bool(KEY and KEY != "paste_your_key_here")
MAX_AUDIO = 6 * 1024 * 1024
