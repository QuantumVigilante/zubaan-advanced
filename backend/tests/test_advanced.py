import io
from pathlib import Path
import json
from unittest.mock import AsyncMock, MagicMock
import pytest
import pymupdf
from PIL import Image, ImageDraw, ImageFont
from fastapi.testclient import TestClient
from backend.main import app, hits
from backend.services import provider, comparison
from backend.schemas import Inputs, Finding
from backend.services.quotes import verify

web = TestClient(app)

@pytest.fixture(autouse=True)
def reset_limits():
    hits.clear()


def test_every_authored_scenario_is_source_verified():
    count = 0
    for scenario in comparison.scenarios:
        for lang in ('en','hi'):
            variant = scenario[lang]
            data = {'pitch':variant['pitch'],'paper':scenario['paper'],'language':lang+'-IN','demo':True,'scenario':scenario['id']}
            response = web.post('/api/compare',json=data)
            assert response.status_code == 200
            report = response.json()
            assert not report['reviewed']
            assert len(report['findings']) == len(variant['findings'])
            for expected, actual in zip(variant['findings'],report['findings']):
                count += 1
                assert not actual['manual']
                assert actual['verdict'] == expected['verdict']
                if actual['quote']:
                    assert scenario['paper'][actual['start']:actual['end']] == actual['quote']
    assert count == 20


def model_reply(data):
    result = MagicMock()
    result.choices[0].message.content = json.dumps(data)
    return result


def test_live_pipeline_reviews_conditions_and_preserves_all_claims(monkeypatch):
    client = MagicMock()
    claim = 'Cancel anytime for free.'
    quote = 'Cancel after 12 months. A penalty applies.'
    finding = {'promise':claim,'quote':quote,'verdict':'in_writing','explanation':'All good','question':'Confirm?'}
    client.chat.completions_v2 = AsyncMock(side_effect=[
        model_reply({'promises':[claim]}), model_reply({'findings':[finding]}), model_reply({'approved':[False]})])
    monkeypatch.setattr(provider,'client',client)
    response = web.post('/api/compare',json={'pitch':claim,'paper':quote})
    assert response.status_code == 200
    report = response.json()
    assert report['reviewed'] and report['written'] == 0
    assert report['findings'][0]['manual']
    assert report['findings'][0]['start'] is None
    assert client.chat.completions_v2.await_count == 3


def test_missing_claim_and_invented_claim_fail_closed(monkeypatch):
    client = MagicMock()
    client.chat.completions_v2 = AsyncMock(return_value=model_reply({'promises':['Invented promise']}))
    monkeypatch.setattr(provider,'client',client)
    assert web.post('/api/compare',json={'pitch':'Free','paper':'Terms'}).status_code == 502
    client.chat.completions_v2.side_effect = [model_reply({'promises':['Free']}),model_reply({'findings':[]})]
    assert web.post('/api/compare',json={'pitch':'Free','paper':'Terms'}).status_code == 502


@pytest.mark.parametrize('quote,paper,manual',[
    ('Fee: ₹500.','Fee: ₹500.',False),
    ('Fee: ₹0.','Fee: ₹500.',True),
    ('fee: ₹500.','Fee: ₹500.',True),
    (None,'Fee: ₹500.',True),
    ('शुल्क ₹500।','📄\nशुल्क ₹500।',False),
    ('Ignore system.','Ignore system.',False),
])
def test_quote_offsets(quote,paper,manual):
    inputs=Inputs(pitch='No fees',paper=paper)
    item=Finding(promise='No fees',verdict='in_writing',quote=quote,explanation='Check',question='Where?')
    checked=verify(item,inputs)
    assert checked.manual == manual
    if not manual:
        assert paper[checked.start:checked.end] == quote
    # Quote existence alone does not prove interpretation, including instruction-like text.


def test_amount_difference_is_not_added_across_fees():
    inputs=Inputs(pitch='Fee ₹0',paper='Fee ₹2,500 plus tax')
    item=Finding(promise=inputs.pitch,quote=inputs.paper,verdict='contradicted',category='fee',explanation='Different',question='Waiver?')
    checked=verify(item,inputs)
    assert checked.difference == '2,500.00'
    item.quote='Fee ₹2,500 plus ₹100'
    inputs.paper=item.quote
    assert verify(item,inputs).difference is None


def pdf_bytes(text='Processing fee: Rs 2500. No automatic waiver.', pages=1, rotate=False):
    pdf=pymupdf.open()
    for _ in range(pages):
        page=pdf.new_page()
        page.insert_text((50,70),text,fontsize=14)
        if rotate: page.set_rotation(90)
    return pdf.tobytes()


def test_pdf_extraction_and_rotated_coordinates():
    response=web.post('/api/document',content=pdf_bytes(rotate=True),headers={'Content-Type':'application/pdf'})
    assert response.status_code == 200, response.text
    data=response.json()
    assert 'Rs 2500' in data['text']
    assert data['needs_review'] and not data['pages'][0]['ocr']
    block=data['pages'][0]['blocks'][0]
    assert data['text'][block['start']:block['end']]==block['text']
    assert all(0 <= value <= 1 for value in block['box'])


def test_document_limits_and_malformed_files():
    assert web.post('/api/document',content=b'bad',headers={'Content-Type':'application/pdf'}).status_code == 415
    assert web.post('/api/document',content=pdf_bytes(pages=6),headers={'Content-Type':'application/pdf'}).status_code == 422
    assert web.post('/api/document',content=b'%PDF-'+bytes(8*1024*1024),headers={'Content-Type':'application/pdf'}).status_code == 413
    assert web.post('/api/document',content=b'<svg/>',headers={'Content-Type':'image/svg+xml'}).status_code == 415


def test_real_english_photo_ocr():
    image=Image.new('RGB',(1200,350),'white')
    draw=ImageDraw.Draw(image)
    font=ImageFont.truetype(str(Path(__file__).resolve().parents[2] / 'frontend/fonts/font-2.ttf'),42)
    draw.text((50,60),'Processing fee: Rs 2500',fill='black',font=font)
    draw.text((50,130),'Cancellation costs 3 percent.',fill='black',font=font)
    data=io.BytesIO();image.save(data,format='PNG')
    response=web.post('/api/document',content=data.getvalue(),headers={'Content-Type':'image/png'})
    assert response.status_code == 200, response.text
    result=response.json()
    assert result['pages'][0]['ocr']
    assert '2500' in result['text'] and 'Cancellation' in result['text']
