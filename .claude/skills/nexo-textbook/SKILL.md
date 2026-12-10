---
name: nexo-textbook
description: Turn a language textbook PDF (student's book and/or workbook, often scanned) into a private Nexo book file (.nexobook.json) for the Library section — every unit with vocabulary, grammar, dialogues, reading, culture, pronunciation and exercises checked against the book's answer key. Use when the user gives a textbook PDF and asks to digitise it, add it to Nexo or the Library, or make flashcards and exercises from it.
---

# Textbook PDF → Nexo book file

The result is one JSON file the user imports in Nexo (Library → Import book). It stays on their computer:
the content is copyrighted, so never commit it, upload it, or publish it anywhere. Write it to
`<project>/private-books/<book-id>.nexobook.json` (that folder is in `.gitignore`).

## 1. Look at the book first

1. Python with PyMuPDF: make a venv in the scratchpad (`python3 -m venv pdfenv && pdfenv/bin/pip install pymupdf`).
2. Check whether the PDFs have a text layer (`page.get_text()`); scans from Google Books have none.
3. Render the contents pages and the appendix pages (`scripts/render.py`) and read them as images:
   unit page ranges in the student's book (SB) and workbook (WB), review tests, grammar extension,
   culture extension, listening scripts, answer keys, glossary. Note whether book page = PDF page (else a page offset).
4. Write `<work>/book.json`:
```json
{ "id": "snu-korean-1b", "title": "서울대 한국어 1B", "subtitle": "Student's Book + Workbook", "language": "Korean",
  "sb": { "pdf": "/path/sb.pdf", "page_offset": 0 }, "wb": { "pdf": "/path/wb.pdf", "page_offset": 0 },
  "units": [9, 10, 11, 12, 13, 14, 15, 16],
  "tests": [{ "number": 1, "title": "복습 1", "units": [9, 10], "pages": { "wb": [60, 77] } }] }
```
5. Copy `FORMAT.md` to `<work>/FORMAT.md` and fill in the "Sources" part with this book's page ranges
   (units, review tests and which unit each test goes into, appendix pages). Review-test exercises are written
   in the unit that closes the test, with `section` = the test's title; the builder moves them into the book's
   own Review tests.

## 2. Read every unit

Units are independent, so they can be done in parallel (one sub-agent per unit) when the user agrees to the cost.
Each unit file `<work>/u<N>.py` follows FORMAT.md. How to read well:
- Read pages as images at a legible zoom (half pages at ~1.9, full pages at ~1.5). For Korean OCR on macOS,
  compile `scripts/ocr.swift` (`swiftc -O scripts/ocr.swift -o ocr`; `OCR_LANG=en-US ./ocr page.png` for digits)
  and always confirm OCR against the image — it drops and shifts lines.
- Vocabulary: the unit's vocabulary summary page + page-bottom footer words of the SB and WB (they include English).
- Grammar explanations and extra examples come from the Grammar Extension appendix; dialogue translations
  from the unit's translation page; listening scripts and answers from the appendix.
- Where the book has no English, translate yourself and mark `"enBy": "nexo"`.
- Exercises: every one with a checkable answer (answer key, or an obvious single answer). Skip free speaking
  and free writing, but keep the unit's writing task (쓰기) as `reading.writing`.
- Pictures an item needs: crop them (`scripts/crop.py`), check them on a contact sheet (`scripts/sheet.py`).
- Ignore handwriting a previous owner added to the scan.

## 3. Build and check

`python scripts/build_book.py <work>/book.json <work> <project>/private-books/<id>.nexobook.json`
It checks every exercise (balanced blanks, pick answers among their options, choice indices, no leftover '□',
required sections) and prints per-unit counts. Fix every problem it lists, rebuild, then spot-check a few
exercises against the answer key yourself.

Tell the user where the file is and how to import it (Library → Import book), the counts per unit, and
anything you were unsure about (page + what).
