"""Run opt-in live evaluation with fictional data. Never saves source content or provider responses."""
import argparse
import asyncio
import json
from pathlib import Path
from backend.schemas import Inputs
from backend.services.comparison import compare

async def evaluate():
    cases = json.loads(Path(__file__).with_name('cases.json').read_text(encoding='utf8'))
    total = matched = contradictions = found_contradictions = unsupported = predicted_supported = 0
    failures = []
    for case in cases:
        try:
            report = await compare(Inputs(pitch=case['pitch'], paper=case['paper'], language=case['language']))
            results = {finding.promise: finding for finding in report.findings}
            for expected in case['expected']:
                total += 1
                result = results.get(expected['promise'])
                correct = result is not None and not result.manual and result.verdict == expected['verdict']
                matched += correct
                if expected['verdict'] == 'contradicted':
                    contradictions += 1
                    found_contradictions += bool(correct)
                if result and result.verdict == 'in_writing' and not result.manual:
                    predicted_supported += 1
                    unsupported += expected['verdict'] != 'in_writing'
                if not correct:
                    failures.append({'case': case['id'], 'expected': expected['verdict'],
                                     'actual': 'missing' if result is None else ('manual' if result.manual else result.verdict)})
            expected_promises = {item['promise'] for item in case['expected']}
            for result in report.findings:
                if result.promise not in expected_promises:
                    failures.append({'case':case['id'],'expected':'no extra promise','actual':'extra promise'})
        except Exception:
            total += len(case['expected'])
            contradictions += sum(item['verdict'] == 'contradicted' for item in case['expected'])
            failures.append({'case':case['id'],'actual':'request failed'})
    summary = {'mode':'live Sarvam', 'cases':len(cases), 'expected_promises':total,
               'exact_promise_and_verdict_matches':matched,
               'contradictions_found':found_contradictions, 'expected_contradictions':contradictions,
               'unsupported_in_writing_matches':unsupported, 'predicted_in_writing_matches':predicted_supported,
               'failures':failures,
               'limitations':'Small authored corpus. Exact fragment matching penalises different segmentation. This is not a general accuracy estimate.'}
    output = Path(__file__).with_name('live-results.json')
    output.write_text(json.dumps(summary,indent=2),encoding='utf8')
    print(json.dumps(summary,indent=2))

if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--live',action='store_true',help='Allow billed Sarvam calls with fictional evaluation inputs.')
    args=parser.parse_args()
    if not args.live:
        parser.exit(message='Add --live to run billed model evaluation. Offline validation uses python -m pytest -q.\n')
    asyncio.run(evaluate())
