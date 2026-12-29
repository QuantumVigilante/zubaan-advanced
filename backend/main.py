import logging
import time
import asyncio
from collections import OrderedDict
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from backend.config import ROOT, MAX_AUDIO
from backend.routes.api import router

for name in ("httpx","httpcore","sarvamai","uvicorn.access"):
    logging.getLogger(name).setLevel(logging.CRITICAL)
app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
hits = OrderedDict()

def error(code, message):
    return JSONResponse({"detail":message}, status_code=code,headers={"Cache-Control":"no-store"})

@app.exception_handler(RequestValidationError)
async def invalid(request, exc):
    return error(422,"Check the fields and length limits, then try again.")

@app.middleware("http")
async def protect(request: Request, call_next):
    try:
        if request.method=="POST":
            ip = request.client.host if request.client else "local"
            now = time.monotonic()
            recent = [t for t in hits.pop(ip,[]) if now-t < 60]
            hits[ip] = recent
            if len(hits)>4096:
                hits.popitem(last=False)
            if len(recent)>=20:
                return error(429,"Too many requests. Wait a minute, then retry.")
            recent.append(now)
            audio = request.url.path=="/api/transcribe"
            document = request.url.path == "/api/document"
            mime = request.headers.get("content-type", "").split(";")[0] if document else ("audio/wav" if audio else "application/json")
            if document and mime not in {"application/pdf", "image/png", "image/jpeg"}:
                return error(415, "Choose a PDF, PNG or JPG document.")
            if request.headers.get("content-type","").split(";")[0]!=mime:
                return error(415,"Use a WAV recording or JSON text.")
            limit = 8 * 1024 * 1024 if document else (MAX_AUDIO if audio else 120000)
            data = bytearray()
            async with asyncio.timeout(20):
                async for part in request.stream():
                    if len(data)+len(part)>limit:
                        return error(413,"File too large. Limit documents to 8 MiB, audio to 6 MiB, or shorten the text.")
                    data.extend(part)
            request._body = bytes(data)
        response = await call_next(request)
    except TimeoutError:
        return error(408,"Upload timed out. Please retry.")
    except Exception:
        logging.error("Request failed without returning a response")
        return error(500,"Something went wrong. Try again with a shorter example.")
    response.headers.update({"Cache-Control":"no-store","X-Content-Type-Options":"nosniff",
        "Content-Security-Policy":"default-src 'self'; media-src 'self' data:; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"})
    return response

app.include_router(router,prefix="/api")
app.mount("/",StaticFiles(directory=ROOT/"frontend",html=True))
