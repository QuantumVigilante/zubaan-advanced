from typing import Literal
from pydantic import BaseModel, Field, ConfigDict, StrictBool

Language = Literal['en-IN', 'hi-IN', 'ta-IN', 'te-IN', 'bn-IN', 'mr-IN']
Verdict = Literal['in_writing', 'contradicted', 'not_found']

class Inputs(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    pitch: str = Field(min_length=1, max_length=3000)
    paper: str = Field(min_length=1, max_length=15000)
    demo: bool = False
    scenario: str | None = None
    language: Language = 'en-IN'

class Finding(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    promise: str = Field(min_length=1, max_length=3000)
    verdict: Verdict
    quote: str | None = Field(default=None, max_length=5000)
    explanation: str = Field(min_length=1, max_length=600)
    question: str = Field(min_length=1, max_length=400)
    category: Literal['fee', 'eligibility', 'cancellation', 'coverage', 'timing', 'other'] = 'other'
    condition: str | None = Field(default=None, max_length=500)

class Analysis(BaseModel):
    findings: list[Finding] = Field(max_length=15)

class Claims(BaseModel):
    promises: list[str] = Field(max_length=15)

class Review(BaseModel):
    approved: list[StrictBool] = Field(max_length=15)

class Checked(Finding):
    manual: bool
    line: int | None
    start: int | None = None
    end: int | None = None
    spoken_amount: str | None = None
    written_amount: str | None = None
    difference: str | None = None

class Report(BaseModel):
    findings: list[Checked]
    written: int
    reviewed: bool = False
    demo: bool = False

class Speech(BaseModel):
    language: Language
    text: str = Field(min_length=1, max_length=1800)

class Audio(BaseModel):
    wav: str
    translation: str

class Transcript(BaseModel):
    pitch: str

class Health(BaseModel):
    ok: bool
    configured: bool

class TextBlock(BaseModel):
    text: str
    start: int
    end: int
    box: list[float] = Field(min_length=4, max_length=4)

class DocumentPage(BaseModel):
    number: int
    image: str
    blocks: list[TextBlock]
    ocr: bool

class Document(BaseModel):
    text: str
    pages: list[DocumentPage]
    needs_review: bool
    notice: str
