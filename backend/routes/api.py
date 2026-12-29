from fastapi import APIRouter, Body, Request
from backend import config, schemas
from backend.services import comparison, speech, transcription, documents

router = APIRouter()

@router.get("/health")
async def health() -> schemas.Health:
    return schemas.Health(ok=True, configured=config.LIVE)

@router.get("/demo")
async def demo() -> schemas.Inputs:
    return comparison.sample

@router.post("/compare")
async def compare(inputs: schemas.Inputs) -> schemas.Report:
    return await comparison.compare(inputs)

@router.post("/transcribe")
async def transcribe(data: bytes = Body(media_type="audio/wav")) -> schemas.Transcript:
    return await transcription.transcribe(data)

@router.post("/speech")
async def speak(request: schemas.Speech) -> schemas.Audio:
    return await speech.speak(request)


@router.get('/scenarios')
async def scenarios():
    return comparison.scenarios


@router.post('/document')
async def extract_document(request: Request) -> schemas.Document:
    return await documents.extract(await request.body(), request.headers.get('content-type', '').split(';')[0])
