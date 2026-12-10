# Unit file format — one Python file per unit: `<work>/u<N>.py`

Each file defines `UNIT = {...}` and may call `img("<name>")` (from `scripts/common.py`) for pictures
cropped into `<work>/img/u<N>/<name>.jpg` by `scripts/crop.py`.

Sources: the PDFs and page ranges in `<work>/book.json` (see SKILL.md). Review tests (복습 and the like, spanning several units)
go into the unit that closes their range, as exercises with `section` = the test's title from book.json `tests`; the builder moves them out of the unit.

Transcribe Korean exactly as printed. Ignore handwriting someone added to the scan.
English: use the book's English where it exists (vocab page, glossary footers, dialogue translations page, grammar extension).
Where the book has none (grammar example sentences, reading texts, listening scripts, pattern-practice answers), write a natural English
translation yourself and set `"enBy": "nexo"` on that object (the UI marks those as not from the book).

```python
from common import img
UNIT = {
  'id': 'u1', 'number': 1, 'title': '안녕하세요?', 'titleEn': 'Hello',
  'pages': {'sb': [52, 69], 'wb': [38, 51]},
  'goals': [{'label': 'Vocabulary', 'items': ['나라 Countries', ...]}, ...],      # 학습 목표 page, with the book's English
  'vocab': [                                                                     # every word/phrase of the unit, no duplicates
     {'ko': '한국', 'en': 'Korea', 'page': 54, 'group': 'Countries', 'source': 'SB'},
     {'ko': '만나서 반갑습니다', 'en': 'Nice to meet you', 'page': 60, 'group': 'Expressions', 'source': 'SB', 'kind': 'phrase'},
     # groups = the unit's vocabulary summary page (어휘, near the end of the unit) + 'More words from this unit' (page-bottom footer
     # words of the SB unit) + 'From the workbook' (WB page-bottom footer words not already listed). kind: omit for single words, 'phrase' for multi-word expressions.
  ],
  'honorificPairs': [...],   # optional, only if the unit's vocab page has such a table: [regular, honorific, en]
  'grammar': [{
     'id': 'g1', 'pattern': 'N이에요/예요', 'page': 56,
     'short': 'to be N (polite)',                          # one-line English gloss, used as the Grammar section 'meaning'
     'dialogue': [['A', '...'], ['B', '...']],              # the model dialogue in the box
     'meaningKo': '...', 'meaningEn': '...',               # from Grammar Extension (문법 해설)
     'forms': {'title': '...', 'head': ['받침 X', '받침 O'], 'rows': [['...', '...']]},
     'box': ['...'],                                       # optional yellow note on the page
     'examples': [{'ko': '...', 'en': '...', 'enBy': 'nexo'}],   # 예 + Grammar Extension examples
     'notes': [{'ko': '...', 'en': '...', 'examples': [{'ko': '...', 'en': '...', 'enBy': 'nexo'}]}],
  }],
  'dialogues': [{'id': 'd1', 'title': '말하기 1 · ...', 'titleEn': 'Speaking 1 · ...', 'page': 58,
     'lines': [['스티븐', '...ko...', '...en from the translation page...']],
     'pron': [['못해요', '모태요']], 'tips': [{'title': '...', 'lines': ['...']}]}],
  'reading': {'title': '...', 'page': 64, 'paragraphs': [{'ko': '...', 'en': '...', 'enBy': 'nexo'}], 'writing': '쓰기 task ko + en'},
  'culture': {'title': '...', 'page': 66, 'blocks': [ {'ko': '...', 'en': '...'} ], 'table': {'head': [...], 'rows': [[...]]} (optional), 'note': '...' (optional)},
  'pronunciation': {'title': '...', 'page': 67, 'rules': [[where, sound, example]], 'warmup': ['...'], 'practice': ['...']},
  'exercises': [ ... ],
}
```

## Exercises — every exercise that has a checkable answer (from SB p252 / WB p232-250 keys, or an obvious single answer)

Common keys: `id` (unique in unit, e.g. 'sb-v1', 'wb-g2-3', 'wb-r1-5'), `book`: 'SB'|'WB', `page`, `section` (e.g. 'Vocabulary', the grammar
pattern, 'Listening', 'Reading', 'Self-check', 'Pattern practice', '복습 1'), `title` (Korean instruction), `titleEn` (book's English instruction),
`listening: True` for listening exercises (they get their own tab), optional `example` {'text': '보기 ...', 'img': img(...)},
optional `picture` (one big image) or `pictures` [{'label': '1', 'src': img(...)}].

Item text syntax (a gap inside a phrase stays inside it: `안[[녕하세요]]?`, never `(안□□□□?) [[안녕하세요]]`):
- `[[answer|alternative]]` typed blank. `(x)` inside an answer = optional part: `[[히엔 씨(의) 휴대폰이에요]]`.
  Put every acceptable answer the key gives; for full-sentence answers make subject/object optional where the key shows it optional.
- `{{a|b|c=b}}` pick-one blank (matching, O/X, word box, picture number).
Forms:
- `items: [{'text': '...', 'img': img('...') (optional), 'script': '...' (listening: what is heard for this item)}]`
- `choices: [{'q': '1) ...', 'options': ['...'], 'answer': [index, ...], 'multi': True|False}]` for multiple choice (indices 0-based)
- `table: ['', 'col1', 'col2']` + items whose text is `cell | [[a]] | [[b]]`
- listening exercises: `script` on the exercise (whole conversation) or per item; speakers as '여:' / '남:' / names.
- reading questions: `'reading': True` shows the unit's reading text above the questions; WB reading texts: put the text in `'passage': [{'ko','en','enBy'}]`.
Skip pure speaking / pair-work / free-writing tasks (no single answer), but keep their model sentences inside dialogues/tips if useful.

## Pictures
Crop with `python scripts/crop.py <work>/book.json <spec.json> <work>/img/u<N>` where spec = {"name": ["sb"|"wb", page, x0, y0, x1, y1]} in PAGE FRACTIONS (0-1).
Then check the crops visually (`python scripts/sheet.py <img dir> sheet.png`) before using them. Only crop pictures an item needs in order to be answerable.
