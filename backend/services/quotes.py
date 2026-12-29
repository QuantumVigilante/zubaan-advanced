import re
from decimal import Decimal
from backend.schemas import Checked

AMOUNT = re.compile(r'(?:₹|INR\s*|Rs\.?\s*)([0-9][0-9,]*(?:\.[0-9]{1,2})?)(?![0-9])', re.IGNORECASE)


def verify(item, inputs, approved=True):
    position = inputs.paper.find(item.quote) if item.quote else -1
    missing = item.verdict == 'not_found'
    manual = not approved or item.promise not in inputs.pitch or (bool(item.quote) if missing else position < 0)
    data = item.model_dump()
    if manual:
        hindi = inputs.language == 'hi-IN'
        data.update(
            quote=None, verdict='not_found', condition=None,
            explanation='खुद जाँचें। इस निष्कर्ष की पुष्टि नहीं हो सकी।' if hindi else 'Check manually. The evidence or interpretation could not be confirmed.',
            question='कृपया इस वादे की सही शर्त लिखित में बताएं।' if hindi else 'Can you point to the exact clause and confirm this promise in writing?'
        )
    # Offsets use Python code points. The frontend converts to code-point arrays.
    checked = Checked(**data, manual=manual,
                      line=None if manual or missing else inputs.paper.count('\n', 0, position) + 1,
                      start=None if manual or missing else position,
                      end=None if manual or missing else position + len(item.quote))
    if not manual and item.verdict == 'contradicted' and item.category == 'fee':
        spoken = AMOUNT.findall(item.promise)
        written = AMOUNT.findall(item.quote or '')
        if len(spoken) == len(written) == 1:
            first = Decimal(spoken[0].replace(',', ''))
            second = Decimal(written[0].replace(',', ''))
            checked.spoken_amount = f'{first:,.2f}'
            checked.written_amount = f'{second:,.2f}'
            checked.difference = f'{abs(second-first):,.2f}'
    return checked
