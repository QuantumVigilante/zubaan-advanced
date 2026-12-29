import io
import wave
from fastapi import HTTPException
from .provider import call
from backend.schemas import Transcript

async def transcribe(data):
    try:
        with wave.open(io.BytesIO(data)) as audio:
            n = audio.getnframes()
            rate = audio.getframerate()
            channels = audio.getnchannels()
            if not (8000 <= rate <= 48000 and channels in (1,2) and audio.getsampwidth()==2
                    and 0 < n < 30*rate):
                raise ValueError
            frames = audio.readframes(n)
            if len(frames) != n*2*channels:
                raise ValueError
            # Forward only PCM frames, stripping metadata and trailing chunks.
            buf = io.BytesIO()
            with wave.open(buf, "wb") as clean:
                clean.setparams(audio.getparams())
                clean.writeframes(frames)
            data = buf.getvalue()
    except Exception:
        raise HTTPException(400,"Use a valid 16-bit PCM WAV under 30 seconds, mono or stereo, 8–48 kHz.") from None
    result = await call(("speech_to_text","transcribe"), file=("pitch.wav",data,"audio/wav"),
                        model="saaras:v4",mode="transcribe")
    pitch = (result.transcript or "").strip()
    if not pitch or len(pitch)>3000:
        raise HTTPException(422,"Try a shorter, clearer recording or type the promises.")
    return Transcript(pitch=pitch)
