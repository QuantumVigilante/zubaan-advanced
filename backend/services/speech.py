from fastapi import HTTPException
from backend.schemas import Audio
from .provider import call, chat

async def speak(request):
    result = await chat('Translate the entire text faithfully into '+request.language+
                        ' in native script. Preserve amounts and negations. Return {"translation":"..."}.',
                        {"text":request.text})
    text = result.get("translation") if isinstance(result,dict) else None
    if not isinstance(text,str) or not 0<len(text.strip())<=2500:
        raise HTTPException(502,"Could not translate this passage. Try a shorter one.")
    response = await call(("text_to_speech","convert"),text=text,language_code=request.language,
                          model="bulbul:v3",speaker="shubh",output_audio_codec="wav",enable_cached_responses=False)
    if not response.audios:
        raise HTTPException(502,"No speech returned. Please retry.")
    return Audio(wav=response.audios[0],translation=text)
