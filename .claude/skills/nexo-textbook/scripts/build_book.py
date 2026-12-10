"""Assemble a Nexo book file from unit files and check every exercise.

Usage: python build_book.py <book.json> <work dir with u1.py, u2.py, …> <out .nexobook.json>
book.json: {"id": "snu-korean-1a", "title": "서울대 한국어 1A", "subtitle": "Student's Book + Workbook",
            "language": "Korean", "sb": {"pdf": "...", "page_offset": 0}, "wb": {...}, "units": [1, 2, …],
            "tests": [{"number": 1, "title": "복습 1", "units": [1, 2], "pages": {"wb": [66, 83]}}, …]}
Review-test exercises are written into a unit file with section "<test title>" and moved into book.tests here.
"""
import importlib, json, os, re, sys

BLANK = re.compile(r'\[\[(.+?)\]\]|\{\{(.+?)\}\}')


def check_unit(u):
    problems, ids = [], set()
    for ex in u['exercises']:
        if ex['id'] in ids:
            problems.append(f"duplicate exercise id {ex['id']}")
        ids.add(ex['id'])
        if ex.get('book') not in ('SB', 'WB'):
            problems.append(f"{ex['id']}: book must be SB or WB")
        texts = [it['text'] for it in ex.get('items', [])]
        if not texts and not ex.get('choices'):
            problems.append(f"{ex['id']}: no items and no choices")
        for t in texts:
            if t.count('[[') != t.count(']]') or t.count('{{') != t.count('}}'):
                problems.append(f"{ex['id']}: unbalanced brackets in {t!r}")
            if ex.get('items') and not BLANK.search(t) and not ex.get('table'):
                problems.append(f"{ex['id']}: item without a blank {t!r}")
            if '□' in t:
                problems.append(f"{ex['id']}: '□' left in {t!r} — put the gap inside the phrase as [[...]]")
            for m in BLANK.finditer(t):
                if m[2] is not None:
                    if '=' not in m[2]:
                        problems.append(f"{ex['id']}: pick blank without answer {m[0]}")
                        continue
                    opts, ans = m[2].rsplit('=', 1)
                    if ans not in opts.split('|'):
                        problems.append(f"{ex['id']}: answer {ans!r} not among options in {m[0]}")
                elif m[1].count('(') != m[1].count(')'):
                    problems.append(f"{ex['id']}: unbalanced () in {m[0]}")
        for c in ex.get('choices', []):
            if not c['answer'] or any(not (0 <= a < len(c['options'])) for a in c['answer']):
                problems.append(f"{ex['id']}: choice answer out of range in {c['q']!r}")
    for key in ('vocab', 'grammar', 'dialogues', 'exercises', 'goals'):
        if not u.get(key):
            problems.append(f'empty {key}')
    return problems


def main():
    cfg = json.load(open(sys.argv[1]))
    work, out = os.path.abspath(sys.argv[2]), sys.argv[3]
    sys.path.insert(0, work)
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))  # common.py (img)
    units, missing, ok = [], [], True
    for n in cfg['units']:
        try:
            u = importlib.import_module(f'u{n}').UNIT
        except ModuleNotFoundError:
            missing.append(n)
            continue
        # Answers are saved per book + exercise id, so ids must be unique across the whole book.
        for e in u['exercises']:
            if not e['id'].startswith(f"u{u['number']}-"):
                e['id'] = f"u{u['number']}-{e['id']}"
        p = check_unit(u)
        ok &= not p
        sb = sum(e['book'] == 'SB' for e in u['exercises'])
        print(f"unit {n}: {len(u['vocab'])} words, {len(u['grammar'])} grammar, {len(u['exercises'])} exercises ({sb} SB)" + (f"  PROBLEMS: {p}" if p else ''))
        units.append(u)
    tests = []
    for t in cfg.get('tests', []):
        exs = [e for u in units for e in u['exercises'] if e.get('section') == t['title']]
        if exs:
            a, b = t['units'][0], t['units'][-1]
            tests.append({'id': f"r{t['number']}", 'titleEn': f'Review test · Units {a}–{b}', **t, 'exercises': exs})
        else:
            print('review test without exercises:', t['title'])
    for u in units:
        u['exercises'] = [e for e in u['exercises'] if e.get('section') not in {t['title'] for t in cfg.get('tests', [])}]
    print('review tests:', [(t['id'], len(t['exercises'])) for t in tests])
    book = {'format': 'nexo-book', 'version': 1, **{k: cfg[k] for k in ('id', 'title', 'subtitle', 'language')}, 'units': units, 'tests': tests}
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    with open(out, 'w', encoding='utf-8') as f:
        json.dump(book, f, ensure_ascii=False)
    print('wrote', out, round(os.path.getsize(out) / 1024), 'KB | missing units:', missing or 'none', '| checks', 'OK' if ok else 'FAILED')


if __name__ == '__main__':
    main()
