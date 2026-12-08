# DocuSign integration – PDF export and round-trip preview

## 1. PDF for DocuSign: anchor hidden in PDF, tabs rendered by DocuSign via API

- **Download PDF** produces a content-only PDF: body text only; signature boxes are hidden. **Anchor text** is added to the PDF as **transparent text** (opacity 0) in the format **signer_1**, **signer_2** (lowercase, underscore) so DocuSign can read it; use `anchorString: "signer_1"` etc. in the DocuSign API. You can use either these anchor strings or position-based tabs (see §2).
- DocuSign will add its own “Sign here” tabs when you create the envelope; tab **positions** come from our `fields` array via the DocuSign API, not from the PDF.

Flow:

1. User builds the template in the wizard (editor + drag signature fields on preview).
2. On **Download PDF**, we temporarily hide signature overlays (`contentOnlyForExport`), capture each page with html2canvas → jsPDF, then show overlays again.
3. The file is **content-only** and ready to send to DocuSign.
4. When creating the envelope, send this PDF as the document and add **SignHere tabs** (and any other tabs) using the positions stored in `fields`.

---

## 2. Our `fields` shape → DocuSign tabs

Template builder stores **signature fields** like this (each item in `document.fields`):

```js
{
  id: string,           // e.g. "field-0-123"
  signerId: string,      // maps to your recipient (e.g. signer.id)
  signerName: string,    // display name
  signerRole: string,    // e.g. "Signer 1"
  signerColor: string,   // hex, for UI only
  pageIndex: number,     // 0-based page (page 1 = 0)
  x: number,            // pixels from left of page
  y: number,            // pixels from top of page
  width: number,
  height: number
}
```

DocuSign **SignHere** (and similar) tabs use:

- **documentId**: the document you uploaded (usually 1).
- **pageNumber**: 1-based (our `pageIndex + 1`).
- **xPosition**, **yPosition**: position from top-left of the **page** (DocuSign usually expects pixels; our `x`/`y` are in pixels relative to the same page box).
- **recipientId**: map our `signerId` to the DocuSign recipient ID for that signer.

Example mapping when creating the envelope:

- For each item in `document.fields`:
  - `pageNumber = field.pageIndex + 1`
  - `xPosition = field.x`
  - `yPosition = field.y`
  - Assign to the recipient that corresponds to `field.signerId` (using your signers list and DocuSign recipient IDs).

You can place tabs by **anchor** (`anchorString: "signer_1"` etc.) or by **position**. DocuSign “understands” where to sign from the **tabs you add via the API** using these coordinates.

---

## 3. Round-trip: same preview on the detail page

When you show the envelope/document on a **detail** page (e.g. “Request signature” or “View envelope”), you want the **same** layout as in the template builder.

Persist with the template/envelope:

- **content** (string): HTML from the rich editor (same as `wizardData.document.content`).
- **fields** (array): Same shape as above (`id`, `signerId`, `signerName`, `signerRole`, `pageIndex`, `x`, `y`, `width`, `height`, etc.).
- **signers** (array): So you can map signer names/roles when rendering.

On the detail page:

- Use the **same** `PdfPreview` (or the same logic): pass stored `content` and `fields` (normalized the same way as in the wizard, e.g. `normalizedFieldsForPreview`).
- Do **not** set `contentOnlyForExport` (or set it to `false`), so signature placeholders are visible and the preview matches the builder.
- Optionally show status per field (e.g. “Signed”) when you have envelope/recipient status from DocuSign.
- When the signed document comes back from DocuSign, you can show that PDF (e.g. in an iframe) in addition to or instead of the template preview.

So: **same `content` + same `fields` → same preview** as in the template builder.

---

## 4. Summary

| What | How |
|------|-----|
| PDF for DocuSign | Content-only (no visible boxes). Anchor text `signer_1`, `signer_2` added as transparent (opacity 0) to the PDF text layer. |
| Where DocuSign signs | Use `anchorString: "signer_1"` (etc.) in DocuSign API, or position-based: `pageNumber = pageIndex + 1`, `xPosition = x`, `yPosition = y`, recipient by `signerId`. |
| Detail page preview | Store and load `content` + `fields` (+ signers); render with same `PdfPreview` (without `contentOnlyForExport`) so layout matches the builder. |

---

## 5. Final flow: PDF download with DocuSign anchors

1. **Builder**  
   User edits content and drags signature fields (Signer 1, Signer 2, …) onto the preview. Data is stored in `fields` (signerRole, signerName, pageIndex, x, y, width, height, signerId).

2. **Download PDF (document-setup-step)**  
   - Set `contentOnlyForExport = true` (document-setup only) so signature elements are rendered but made transparent via CSS.  
   - Capture each page with **html2canvas** (no signature boxes visible in the image).  
   - Add the page image to the PDF with **jsPDF** `addImage()`.  
   - For each signature field on that page, add **transparent anchor text** to the PDF text layer:  
     - Anchor string = `(field.signerRole || field.signerName || "Signer").trim().replace(/\s+/g, "_").toLowerCase()` → e.g. `signer_1`, `signer_2`.  
     - Position in mm from field pixels: `xMm = (field.x * pdfW) / pageWidthPx`, `yMm = (field.y * pdfH) / pageHeightPx + 3`.  
     - Draw with `pdf.saveGraphicsState()` → `pdf.setGState(new pdf.GState({ opacity: 0 }))` → `pdf.text(anchorString, xMm, yMm)` → `pdf.restoreGraphicsState()`.  
   - Save the PDF. Result: content-only look, with invisible anchor strings in the text layer for DocuSign.

3. **DocuSign envelope**  
   Upload this PDF and create tabs using either **anchor** (`anchorString: "signer_1"`) or **position** (pageNumber, xPosition, yPosition from `fields`).

---

## 6. Robustness

- **Single source of anchor format:** Anchor strings are derived only when generating the PDF in document-setup-step. The UI continues to show human-readable labels (e.g. "Signer 1"); the PDF gets `signer_1`.  
- **No duplicate logic in DOM:** Anchor text is not rendered in the preview for export; it is added only via jsPDF. This avoids mismatches between DOM and PDF.  
- **Fallbacks:** If `signerRole`/`signerName` are missing, we use `"Signer"` → anchor `signer`. Page dimensions use `offsetWidth`/`offsetHeight` with fallbacks (794×1123) so coordinate conversion still works.  
- **Limitations:**  
  - PDF is image-based (html2canvas) plus a text layer for anchors. DocuSign must support finding text in the text layer for anchor-based placement.  
  - Very small or zero-size signature fields could yield overlapping anchors; consider ignoring zero-area fields if needed.  
  - Coordinate conversion assumes the captured page matches the same coordinate system as `fields` (same zoom and layout when `contentOnlyForExport` is set); we use 100% zoom during capture to align with stored positions.
