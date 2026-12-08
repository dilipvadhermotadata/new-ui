# Signature as Real HTML (Editor + Preview in Sync)

## Your idea
- Use preview with drag-and-drop: drop signature anywhere.
- Insert **actual HTML tag** for the signature into the document content.
- Same HTML is shown in **editor** and **preview** (and PDF) → no position mismatch, no overlay.

## Is it good?
**Yes.** One source of truth: the document HTML contains the signature placeholders. Editor, preview, and PDF all render the same HTML.

---

## Option 1: CodeMirror for “editor” + rendered preview
- **Editor** = CodeMirror editing **raw HTML**.
- **Preview** = same HTML rendered in a `div` (e.g. `v-html`).
- **Drop on preview** → figure out insertion point in the HTML → insert signature tag in CodeMirror.
- **Pros:** Full control over HTML; preview and “editor” (source) stay in sync.
- **Cons:** User edits HTML source, not WYSIWYG. CodeMirror is for code, not document editing.

---

## Option 2 (recommended): Keep WYSIWYG editor; drop on preview inserts HTML
- **Editor** = current RichEditor (WYSIWYG).
- **Preview** = same `content` (HTML) rendered; supports **drop**.
- **On drop:** Insert a signature **HTML element** into the `content` string at the drop position (or nearest block), then `emit('update:content', newContent)`.
- **Result:** Editor and preview both get the new HTML; signature is part of the document flow.
- **Pros:** No switch to CodeMirror; same UX; editor and preview stay in sync.
- **Cons:** Mapping “drop pixel position” to “insertion point in HTML” is non-trivial (see below).

---

## Option 3: TipTap + SignatureField everywhere (not used; we use RichEditor + overlay)
- Use **SignatureRichEditor** (TipTap + `SignatureField` extension) in document-setup.
- Signatures are **inline nodes** in the document; HTML contains `<span data-type="signature-field">`.
- **Preview** = same HTML in a read-only view (or same TipTap in read-only).
- **Pros:** Clean model; no overlay; PDF is just the HTML.
- **Cons:** Requires using TipTap for this step instead of current RichEditor.

---

## Implementing “drop on preview → insert HTML” (Option 2)

1. **Signature HTML snippet**  
   e.g.  
   `<span data-type="signature-field" data-signer-id="…" class="signature-field-inline">Signer 1</span>`

2. **Drop position → insertion point**  
   - **Simple:** Insert at **end of content** (or at end of the “current page” if we have a page notion in the HTML). Easiest; “anywhere” means “on this page” and we append the tag there.
   - **Finer:** On drop, use **document.elementFromPoint** (or drop event target) in the preview to find the element under the cursor (e.g. a `<p>` or a text node). Walk the content HTML and assign each block a “node id” or “offset”; then insert the signature **before** or **after** that block. More work, but true “drop anywhere”.

3. **After insert**  
   - Emit `update:content` with the new HTML.  
   - Editor re-renders; preview re-renders from same `content`.  
   - No separate `fields` overlay for that signature (or we keep `fields` only for backward compatibility / analytics and derive positions from DOM if needed).

4. **Preview styling**  
   - Style `[data-type="signature-field"]` in the preview (and in PDF) so the inline tag looks like a signature box (border, padding, background). Same class in editor if the RichEditor supports it.

5. **PDF**  
   - PDF is the same HTML (with inline signature tags). No overlay; no position mismatch.

---

## Recommendation
- **Short term:** Implement **Option 2** with “insert at end of page” or “insert at end of document” so that drop on preview adds the signature HTML and editor + preview stay in sync. No CodeMirror needed.
- **Later:** If you want true “drop anywhere” (inside a paragraph), add position-to-insertion-point mapping; or move this step to **Option 3** (TipTap + SignatureField) for a single, clean model.

CodeMirror is a good fit only if you want the “editor” to be **raw HTML source**; for WYSIWYG + “add signature and reflect in editor and preview”, Option 2 or 3 is better.
