---
name: ocr-image-files-windows
description: OCR image files (JPG/PNG) and scanned PDFs on Windows when read_file can't process them — uses winocr (Windows.Media.Ocr API wrapper) with no external dependencies like Tesseract.
source: auto-skill
extracted_at: '2026-06-30T01:55:00.000Z'
---

# OCR Image Files on Windows

## When to use
`read_file` cannot process image files (JPG, PNG, GIF, etc.) — it returns "Unsupported image file." Scanned PDFs (image-only, no text layer) also return empty from `pypdf.extract_text()`. When you need to read the *content* of forms, screenshots, photos of documents, or scanned PDFs on a Windows machine, use Windows' built-in OCR API via the `winocr` Python library.

## Prerequisites
- Python 3.x installed (check `python --version`)
- `pip` resolves to the **same** Python version as `python` (see gotcha below)

## Procedure

### 1. Install `winocr` and `pillow`

```bash
python -m pip install winocr pillow --quiet
```

**Gotcha — Python/pip version mismatch:** On Windows with multiple Python installations, `pip` may resolve to a different version than `python`. Verify:
```bash
python --version        # e.g. 3.12.10
pip --version           # may say python 3.13!
```
If mismatched, install explicitly via the python executable:
```bash
python -m pip install winocr pillow
```

### 2. Write a minimal OCR script

```python
import asyncio, os, winocr
from PIL import Image

async def ocr_image(path):
    img = Image.open(path)
    if img.mode not in ('RGB', 'L'):
        img = img.convert('RGB')
    result = await winocr.recognize_pil(img)
    return result.text

async def main():
    d = r"C:\path\to\images"
    files = sorted(f for f in os.listdir(d) if f.endswith(('.jpg', '.png')))
    for f in files:
        print(f"\n{'='*80}\nFILE: {f}\n{'='*80}")
        text = await ocr_image(os.path.join(d, f))
        print(text if text.strip() else "[No text detected]")

asyncio.run(main())
```

### 3. For scanned PDFs (image-only pages)

`pypdf` can detect scanned pages but cannot OCR them. Two paths:

**Path A — PDF is just a wrapper around the same images:** Check if standalone JPG/PNG versions exist alongside the PDF. They often do (e.g., phone screenshots exported as both). OCR the JPGs directly.

**Path B — PDF has unique scanned pages:** Extract embedded images with `pypdf`, then OCR each. Note: this fails if images use JPEG compression (common for scanned docs). In that case, use `pdf2image` (requires poppler) or convert pages to images via an alternative renderer.

```python
from pypdf import PdfReader

reader = PdfReader("scanned.pdf")
for i, page in enumerate(reader.pages):
    xobj = page.get("/Resources", {}).get("/XObject", {})
    if xobj:
        xobj = xobj.get_object()
        for name, ref in xobj.items():
            obj = ref.get_object()
            if obj.get("/Subtype") == "/Image":
                # Works for raw image data only — JPEG-compressed images
                # will raise "not enough image data" from PIL.Image.frombytes
                data = obj.get_data()
                mode = "L" if str(obj.get("/ColorSpace","")) == "/DeviceGray" else "RGB"
                img = Image.frombytes(mode, (obj["/Width"], obj["/Height"]), data)
                # → pass to winocr.recognize_pil(img)
```

If Path B fails with `ValueError: not enough image data`, the PDF images are JPEG-compressed. Fall back to rendering PDF pages with `pdf2image` (needs poppler) or open the PDF in a viewer and screenshot each page.

## What was learned (trial-and-error path)

1. **`read_file` on JPG** → "Unsupported image file" ❌
2. **`glob **/*.pdf`** → found a PDF file alongside the JPGs
3. **`read_file` on PDF** → "pdftotext is not installed" ❌
4. **`pypdf.extract_text()`** → 5 pages, all "[No text extracted — likely scanned/image PDF]" ❌ (no text layer)
5. **Extract embedded XObject images via pypdf** → `ValueError: not enough image data` ❌ (JPEG compression)
6. **`winocr` on standalone JPGs** → ✅ Successfully extracted all text

The `winocr` library wraps `Windows.Media.Ocr` — the same OCR engine that powers Windows Snipping Tool text extraction. It requires **no external binaries** (unlike Tesseract) and works out of the box on any modern Windows install. This makes it the path of least resistance for OCR on Windows.

## Cleanup
Always delete temporary OCR scripts created in the project directory after use — they are throwaway tooling, not project code.
