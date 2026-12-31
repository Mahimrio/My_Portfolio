"""Turns a PDF of handwritten notes into the pictures and the first draft of a handnote.

    python scripts/handnote_from_pdf.py "path/to/notes.pdf" jarvis-ai "JARVIS AI" [--pages 1-8,10]

Pictures go to public/handnotes/<slug>/ and the draft to src/content/handnotes/<slug>.ts. The PDF itself is never
copied, so its hidden data (author, software, comments) stays off the site. Needs PyMuPDF and Pillow.
"""

import argparse
import io
import json
import re
import sys
from pathlib import Path

import pymupdf
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
WIDTH = 1200
MOST_BYTES = 230_000
MOST_PAGES = 60


def read_range(text: str, count: int) -> list[int]:
    pages: list[int] = []
    for part in text.split(","):
        first, _, last = part.strip().partition("-")
        pages += range(int(first), int(last or first) + 1)
    wrong = [page for page in pages if not 1 <= page <= count]
    if wrong:
        sys.exit(f"The PDF has {count} pages, so there is no page {wrong[0]}.")
    return pages


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("pdf", type=Path)
    parser.add_argument("slug")
    parser.add_argument("title")
    parser.add_argument("--author", default="Mahim Abdullah Rianto")
    parser.add_argument("--pages", help="such as 1-8,10. All pages when left out")
    args = parser.parse_args()

    if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", args.slug):
        sys.exit("The slug must look like jarvis-ai.")
    folder = ROOT / "public" / "handnotes" / args.slug
    note = ROOT / "src" / "content" / "handnotes" / f"{args.slug}.ts"
    if note.exists() or (folder.exists() and any(folder.iterdir())):
        sys.exit(f"There is already a handnote for {args.slug}. Nothing was changed.")

    with pymupdf.open(args.pdf) as pdf:
        if pdf.needs_pass:
            sys.exit("The PDF is locked with a password.")
        numbers = read_range(args.pages, len(pdf)) if args.pages else list(range(1, len(pdf) + 1))
        if not 1 <= len(numbers) <= MOST_PAGES:
            sys.exit(f"A handnote has 1 to {MOST_PAGES} pages, and this would be {len(numbers)}. Choose some with --pages.")
        folder.mkdir(parents=True, exist_ok=True)
        entries = []
        for place, number in enumerate(numbers, start=1):
            page = pdf[number - 1]
            scale = WIDTH / page.rect.width
            pixels = page.get_pixmap(matrix=pymupdf.Matrix(scale, scale), alpha=False)
            image = Image.frombytes("RGB", (pixels.width, pixels.height), pixels.samples)
            for quality in (84, 76, 68, 60, 50):
                data = io.BytesIO()
                image.save(data, "WEBP", quality=quality, method=6)
                if data.tell() <= MOST_BYTES:
                    break
            name = f"page-{place:02}.webp"
            (folder / name).write_bytes(data.getvalue())
            shape = "" if 1.2 < image.height / image.width < 1.65 else "  <- not upright paper, will have empty space"
            print(f"page {number}: {name} {image.width}x{image.height} {data.tell() // 1024} KB{shape}")
            entries.append(
                f"    {{\n      title: 'TODO page {place}',\n      scan: {{\n"
                f"        src: 'handnotes/{args.slug}/{name}',\n        alt: 'TODO',\n        transcript: 'TODO',\n      }},\n    }},"
            )

    quote = lambda text: json.dumps(text, ensure_ascii=False)
    note.write_text(
        "import type { Handnote } from '../../handnote/types.ts';\n\n"
        f"const note: Handnote = {{\n  slug: {quote(args.slug)},\n  title: {quote(args.title)},\n  author: {quote(args.author)},\n"
        "  pages: [\n" + "\n".join(entries) + "\n  ],\n};\n\nexport default note;\n",
        encoding="utf-8",
    )
    print(f"\nDraft: {note.relative_to(ROOT).as_posix()}\nLook at every picture, then replace each TODO. The build stops while one is left.")


if __name__ == "__main__":
    main()
