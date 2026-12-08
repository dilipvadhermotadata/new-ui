# Preview & Save Structure – Target HTML

This document defines the **exact HTML structure** we use for the document preview and for **saved content**, so that create and edit look the same.

## Target structure (what we save and display)

The saved `document.content` and the preview DOM should match this shape:

```html
<!-- Preview Area with Scroll -->
<div class="flex-1 overflow-y-auto overflow-x-hidden bg-slate-100/30 custom-scrollbar">
  <div class="flex flex-col items-center py-12 px-4 gap-8">
    <div class="pdf-content-wrapper" style="width: 210mm; transform: scale(0.85); transform-origin: center top;">
      <!-- Render content with automatic page breaks -->
      <div class="pdf-page shadow-2xl bg-white relative mb-8" style="width: 210mm; height: 297mm; break-after: page; overflow: hidden;">
        <!-- Page Content with offset for pagination -->
        <div class="page-content-wrapper" style="width: 100%; height: 257mm; padding: 20mm; overflow: hidden; position: absolute; top: 0; left: 0; pointer-events: none;">
          <div class="pdf-editor-prose prose prose-sm prose-slate max-w-none break-words whitespace-pre-wrap pdf-content-inner" style="width: 170mm; position: relative; line-height: 1.5715; white-space: pre-wrap; letter-spacing: 0.02em; top: 0;">
            <!-- Document body (h1, h2, p, etc.) -->
          </div>
        </div>
        <!-- Signature Fields -->
        <div class="positioned-signature-field absolute cursor-move border-2 border-dashed rounded flex items-center justify-center text-xs font-bold" draggable="true" style="left: ...px; top: ...px; width: 150px; height: 60px; padding: 6px 8px; box-sizing: border-box; border-color: ...;">
          <!-- DocuSign anchorString (e.g. "Signer 1") -->
          <span class="docusign-anchor-text" data-docusign-anchor="Signer 1" style="...">Signer 1</span>
          <div class="flex flex-col items-center gap-1 signature-field-ui" style="...">
            <MIcon/icon /> <span>Signer 1</span>
          </div>
          <MIcon name="times" class="signature-field-ui absolute -top-2 -right-2 bg-red-500 ..." />
        </div>
        <!-- Page Number -->
        <div class="absolute bottom-2 right-4 text-xs text-slate-400 z-10 pdf-page-number">Page 1 of N</div>
      </div>
    </div>
  </div>
</div>
```

## Implementation plan

| Item | Responsibility | Notes |
|------|----------------|--------|
| **1. Build this DOM in preview** | `pdf-preview.vue` | Use `pdf-content-wrapper` → `pdf-page` → `page-content-wrapper` → `pdf-content-inner`; signature divs as siblings of `page-content-wrapper` with `positioned-signature-field`, `docusign-anchor-text`, `signature-field-ui`. |
| **2. Capture for save** | `document-setup-step.vue` | `getFullPreviewHtml()` returns `pdfPreviewRef.value.$el.innerHTML` (PdfPreview root) so the string includes scroll area + `pdf-content-wrapper` + all pages and signature fields. |
| **3. Payload on submit** | `digital-signature-wizard.vue` | Before save, call `getFullPreviewHtml()` and set `document.content` to that string so the backend stores this exact HTML. |
| **4. Edit = same display** | `pdf-preview.vue` | When `content` contains `positioned-signature-field` or `pdf-content-wrapper`, treat as full preview HTML: render with `v-html="content"` inside a single `pdf-content-wrapper` (no re-pagination) so edit matches create. |

## Key classes and attributes

- **Container**: `pdf-content-wrapper`, `pdf-page`, `page-content-wrapper`, `pdf-content-inner`
- **Signature block**: `positioned-signature-field`; inside: `docusign-anchor-text` + `data-docusign-anchor="Signer N"`; `signature-field-ui` on UI chunk and delete icon
- **Page number**: `pdf-page-number`
- **Styles**: `transform-origin: center top`, `break-after: page` (or `page-break-after: always`), same inline styles for signature position/size/colors

## Consistency checklist

- [ ] Preview (create) builds the structure above with signature overlays.
- [ ] `getFullPreviewHtml()` reads from the DOM node that contains this structure (PdfPreview root).
- [ ] Save sends this HTML as `document.content`.
- [ ] Edit loads `document.content`; if it’s full preview HTML, render as-is so it looks the same as create.
