"""Bounded, isolated document decoding. User bytes never touch disk."""
import asyncio
import base64
import io
import multiprocessing
from fastapi import HTTPException
from backend.schemas import Document

slots = asyncio.Semaphore(2)
MAX_PAGES = 5
MAX_CHARS = 15000


def decode_worker(connection, data, mime):
    try:
        import pymupdf
        import numpy as np
        from PIL import Image, ImageOps
        Image.MAX_IMAGE_PIXELS = 12_000_000
        pages = []
        full_text = ''
        engine = None
        pdf = None
        if mime == 'application/pdf':
            pdf = pymupdf.open(stream=data, filetype='pdf')
            if pdf.needs_pass:
                raise ValueError('Unlock the PDF on your computer before uploading it.')
            if not 1 <= len(pdf) <= MAX_PAGES:
                raise ValueError('Choose a PDF with 1–5 pages. Split longer documents first.')
            sources = list(pdf)
        else:
            image = Image.open(io.BytesIO(data))
            if image.width * image.height > 12_000_000:
                raise ValueError('Reduce the photo to at most 12 megapixels.')
            image = ImageOps.exif_transpose(image).convert('RGB')
            sources = [image]
        for page_index, source in enumerate(sources):
            rows = []
            ocr = False
            if pdf is not None:
                if source.rect.width <= 0 or source.rect.height <= 0:
                    raise ValueError('This PDF contains an invalid page.')
                for block in source.get_text('blocks', sort=True):
                    text = block[4].strip()
                    if text:
                        # PyMuPDF text coordinates are unrotated; images follow the page rotation.
                        rect = pymupdf.Rect(block[:4]) * source.rotation_matrix
                        rows.append((text, [rect.x0/source.rect.width, rect.y0/source.rect.height,
                                            rect.x1/source.rect.width, rect.y1/source.rect.height]))
                scale = min(2.0, 1700 / max(source.rect.width, source.rect.height))
                pix = source.get_pixmap(matrix=pymupdf.Matrix(scale, scale), alpha=False)
                image = Image.frombytes('RGB', [pix.width, pix.height], pix.samples)
            else:
                image = source
            if not rows or sum(len(row[0]) for row in rows) < 20:
                ocr = True
                if engine is None:
                    from rapidocr_onnxruntime import RapidOCR
                    engine = RapidOCR(intra_op_num_threads=1, inter_op_num_threads=1)
                image.thumbnail((1700,1700))
                result, _ = engine(np.array(image))
                rows = []
                for points, text, confidence in result or []:
                    xs, ys = zip(*points)
                    rows.append((text, [min(xs)/image.width, min(ys)/image.height,
                                       max(xs)/image.width, max(ys)/image.height]))
            if not rows:
                raise ValueError('No readable text on a page. Try a sharper English document photo or paste its text.')
            if full_text:
                full_text += '\n\n'
            blocks = []
            for text, box in rows:
                if len(full_text) + len(text) + 1 > MAX_CHARS:
                    raise ValueError('The document exceeds 15,000 characters. Upload a shorter section with its conditions.')
                start = len(full_text)
                full_text += text
                blocks.append({'text':text, 'start':start, 'end':len(full_text),
                               'box':[max(0.,min(1.,float(value))) for value in box]})
                full_text += '\n'
            image.thumbnail((1000,1000))
            output = io.BytesIO()
            image.save(output, format='PNG')
            pages.append({'number':page_index+1,'image':base64.b64encode(output.getvalue()).decode(),
                          'blocks':blocks,'ocr':ocr})
        if pdf is not None:
            pdf.close()
        connection.send({'text':full_text.rstrip(), 'pages':pages, 'needs_review':True,
                         'notice':'Review extracted text and amounts before comparing. Photo OCR is intended for English documents. Reading order and tables may need correction.'})
    except ValueError as error:
        connection.send({'error':str(error)})
    except Exception:
        connection.send({'error':'Could not read this document. Use an unlocked PDF, JPG or PNG with clear text.'})
    finally:
        connection.close()


def isolated_decode(data, mime):
    context = multiprocessing.get_context('spawn')
    parent, child = context.Pipe(duplex=False)
    process = context.Process(target=decode_worker, args=(child, data, mime), daemon=True)
    process.start()
    child.close()
    try:
        if not parent.poll(75):
            raise HTTPException(408, 'Document reading timed out. Try fewer pages or a smaller image.')
        result = parent.recv()
        if 'error' in result:
            raise HTTPException(422, result['error'])
        return Document.model_validate(result)
    except EOFError:
        raise HTTPException(422, 'This document could not be decoded.') from None
    finally:
        parent.close()
        if process.is_alive():
            process.terminate()
        process.join(timeout=3)
        if process.is_alive():
            process.kill()
            process.join()


async def extract(data, mime):
    if not data or len(data) > 8 * 1024 * 1024:
        raise HTTPException(413, 'Choose a document up to 8 MiB.')
    valid = ((mime == 'application/pdf' and data.startswith(b'%PDF-')) or
             (mime == 'image/png' and data.startswith(b'\x89PNG\r\n\x1a\n')) or
             (mime == 'image/jpeg' and data.startswith(b'\xff\xd8\xff')))
    if not valid:
        raise HTTPException(415, 'Choose a PDF, PNG or JPG document.')
    if slots.locked():
        raise HTTPException(429, 'Document readers are busy. Please try again shortly.')
    async with slots:
        return await asyncio.to_thread(isolated_decode, data, mime)
