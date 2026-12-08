# Digital Signature Module – Workflow & Implementation Overview

This document describes the **end-to-end workflow** of the digital signature feature: what we built, how data flows, and how create/edit/save/PDF behave so that the UI is consistent and DocuSign-ready.

---

## 1. What We Achieved

- **Template builder**: Two-step wizard (Template Details → Document Setup) to create or edit signature templates.
- **Document setup**: Rich text editor (body content) + live PDF-style preview with **draggable signature fields** (overlay boxes) that can be placed on any page.
- **Single source of truth**: What you see in the preview (with visible signature boxes) is what we **save**; edit view uses the same rendering path as create so they look and behave the same.
- **PDF export**: Download produces a content-only PDF (signature boxes hidden in the image) with **transparent anchor text** in the PDF text layer for DocuSign (`signer_1`, `signer_2`, etc.).
- **Edit = Create**: On edit, saved “full preview” HTML is **parsed** into body content + fields array; the same component (PdfPreview with content + fields) renders both create and edit, so layout and signature boxes match.

---

## 2. Routes & Entry Points

| Route | Component | Purpose |
|-------|------------|--------|
| `/digital-signature` | `DigitalSignatureLayout` | Layout with sidebar; redirects to provider. |
| `/digital-signature/provider` | `ProviderList` | Manage DocuSign (or other) providers. |
| `/digital-signature/template` | `TemplateList` | List templates; filter by module (Request, Change, etc.); Create / Edit. |
| `/digital-signature/template/builder` | `TemplateBuilder` | **Create** template (no `id`). |
| `/digital-signature/template/builder/:id` | `TemplateBuilder` | **Edit** template (with `id`). |

- **Create**: User clicks “Create template” → navigate to `builder` (no id) → wizard starts with empty `wizardData`.
- **Edit**: User clicks edit on a row → navigate to `builder/:id` with `route.state.template` (from list) or we **fetch** template by id → `templateData` = normalized template → passed as `edit-item` to the wizard.

---

## 3. Wizard Flow (Template Builder)

The wizard has **two steps**; both use the same “Save” button (label: “Save and next” on step 0, “Save” on step 1).

### Step 0: Template Details

- **Component**: `TemplateDetailsStep`.
- **Data**: `wizardData.details` (name, description, module, provider, refModel, serviceCatalogId).
- **API**: Provider list for dropdown (e.g. DocuSign).
- **Action**: “Save and next” validates and moves to step 1.

### Step 1: Document Setup

- **Component**: `DocumentSetupStep`.
- **Data**: 
  - `wizardData.document.content` (HTML string: body or, after save, full preview HTML),
  - `wizardData.document.fields` (array of signature field definitions: pageIndex, x, y, width, height, signerName, signerColor, signerId, etc.),
  - `wizardData.document.file` (optional template file),
  - `wizardData.signers` (list of signers: role, name, email, etc.),
  - `wizardData.sequentialSend`.
- **UI**: 
  - **Left**: Signers list (add/remove/edit), drag handle to “drag signature to document”.
  - **Center**: Rich text **editor** (body content only; no overlay boxes in editor).
  - **Right**: **PdfPreview** – paginated A4 pages, same body content, plus **overlay** signature fields from `fields` (dashed border, signer name, delete icon). User can **drag** a signer block from the left and **drop** on the preview to add a field; drag existing fields to move; click X to remove.
- **Actions**: “Download PDF”, “Save”.

---

## 4. Data Flow – Create

1. **Initial state**  
   - `wizardData.document.content` = body HTML (from editor).  
   - `wizardData.document.fields` = [] → user adds fields by drag-and-drop on the preview.

2. **Adding a signature field**  
   - User drags “Signature” from the left panel and drops on a page in PdfPreview.  
   - PdfPreview emits `update:fields` with a new field: `{ id, pageIndex, x, y, width, height, signerName, signerColor, signerId, ... }`.  
   - DocumentSetupStep updates `fields` (and does **not** insert HTML into content; `insertSignatureAsHtml` is false). So **content** = body only; **fields** = overlay definitions.

3. **What the preview shows**  
   - PdfPreview receives `content` = body (stripped of any preview-only chrome) and `fields` = current list.  
   - It renders:
     - Paginated pages (A4, content height measured for page breaks).
     - For each page, `v-html` of body with CSS offset for that page.
     - For each field on that page, a **positioned-signature-field** div (dashed border, DocuSign anchor span, signer name, delete icon).  
   - So on **create**, the preview = body + overlay divs from `fields`.

4. **Save (last step)**  
   - Wizard calls `stepRef.getFullPreviewHtml()`.  
   - **getFullPreviewHtml()** (document-setup-step):  
     - If `contentOnlyForExport` is true (e.g. during PDF download), returns fallback (e.g. `getContentForPayload()` / `props.content`) so we **never** store the “content-only” DOM.  
     - Otherwise reads **PdfPreview root** `$el.innerHTML` → that string = full preview DOM (scroll area, pdf-content-wrapper, pdf-page(s), page-content-wrapper, body, **positioned-signature-field** divs, page numbers).  
   - Wizard builds payload:  
     - `document.content` = that full preview HTML (with **visible** signature boxes).  
     - Rest of payload = `wizardData` (details, signers, document.fields, etc.).  
   - `transformTemplateForServer(payload)` builds API payload: `id` (number for edit), `name`, `description`, `providerId`, `refModel`, `content` (full HTML string), `signers`, etc.  
   - Template-builder: if **create** → `saveTemplateApi(data)`; if **edit** → `updateTemplateApi({ id: numericId, ...data })`.

**Result**: Backend stores **one HTML string** = full preview (body + signature overlay structure). We also send signers and other metadata; the API may or may not store `fields` separately; our edit path does not rely on that because we **parse** the stored HTML on load.

---

## 5. Data Flow – Edit

1. **Loading the template**  
   - **From list**: Navigate with `router.push({ name: 'digital-signature-template-builder', params: { id }, state: { template } })` → template-builder gets `route.params.id` and `route.state.template`.  
   - **Direct / refresh**: No state → template-builder calls `searchTemplatesApi({ id })` and gets one template.  
   - In both cases we run **normalizeTemplateForWizard(item)** before setting `templateData`.

2. **Normalize for wizard (template-builder)**  
   - Ensures `signers` exists (default one signer if empty).  
   - Ensures `document.fields` is an array.  
   - **If** `document.content` is “full preview HTML” (contains `positioned-signature-field` or `pdf-content-wrapper`):  
     - Call **parseFullPreviewHtml(content)** (`@/data/digital-signature.js`).  
     - Parser: creates a temp div, sets `innerHTML`, then:  
       - **bodyContent** = inner HTML of `.pdf-content-inner`.  
       - **fields** = for each `.positioned-signature-field`, read from DOM: left/top/width/height from `style`, signer name from `.docusign-anchor-text`, color from `border-color`, `pageIndex` from parent `.pdf-page` index.  
     - If `parsed.bodyContent` is non-empty → `content = parsed.bodyContent`.  
     - If `parsed.fields.length` > 0 → `document.fields = parsed.fields`.  
   - So after normalize: **content** = body only; **fields** = extracted overlay definitions.  
   - Default content if empty: short placeholder HTML.

3. **Wizard receives normalized data**  
   - `applyEditItem(editItem)` fills `wizardData` (details, signers, document.content, document.fields, etc.).  
   - So in document-setup-step: `content` = body, `fields` = array of positioned fields.

4. **Why edit looks like create**  
   - Document-setup-step passes to PdfPreview:  
     - **content**: `contentForPdfPreview` → after normalize, content no longer contains `positioned-signature-field`, so we use stripped body (same as create).  
     - **fields**: `normalizedFieldsForPreview` (from `props.fields`).  
   - PdfPreview is **not** in “full HTML” mode (`isFullPreviewHtml` is false). It renders the **same** as create: paginated pages + overlay divs from `fields`. So **edit = create** in behavior and look.

---

## 6. Content vs Full Preview HTML – Summary

| Scenario | `document.content` (stored / in wizard) | What PdfPreview receives | How it’s rendered |
|----------|----------------------------------------|---------------------------|--------------------|
| **Create (before save)** | Body only (from editor) | Body (stripped) + `fields` | Pages + overlays from `fields` |
| **After save (backend)** | Full preview HTML (scroll + wrapper + pages + body + positioned-signature-field divs) | — | — |
| **Edit (after load)** | Body only (from parseFullPreviewHtml) | Body + `fields` (parsed) | Same as create: pages + overlays |

So we **store** the full preview HTML once (so we have a complete snapshot), but on **edit** we **never** render that blob with `v-html`. We always **parse → body + fields** and use the same rendering path as create.

---

## 7. PDF Download (Document Setup Step)

- **Button**: “Download PDF” in the preview header.  
- **Goal**: One PDF file, content-only (no visible signature boxes), but with **invisible** anchor text in the text layer for DocuSign (e.g. `signer_1`, `signer_2`).

**Steps**:

1. **getFullPreviewHtml()** is called **before** hiding signatures (and logged for debug) so we never use “content-only” DOM for storage.  
2. Set **contentOnlyForExport = true** → PdfPreview adds a class so `.positioned-signature-field` and `.pdf-page-number` are made transparent (opacity 0, etc.).  
3. Zoom set to 100%, wait for layout/fonts.  
4. For each `.pdf-page`:  
   - Optional fixes (Oklch, fonts, layout) for html2canvas.  
   - **html2canvas(pageEl)** → canvas → image.  
   - **jsPDF**: add page, `addImage(canvas, …)`.  
   - For each signature field on that page: compute anchor string = `(signerRole || signerName || "Signer").trim().replace(/\s+/g, "_").toLowerCase()` → e.g. `signer_1`.  
   - Add **transparent** text to PDF: `pdf.setGState({ opacity: 0 }); pdf.text(anchorString, xMm, yMm); pdf.restoreGraphicsState()`.  
5. **contentOnlyForExport = false** so UI shows boxes again.  
6. Save file: `digital-signature-template.pdf`.

So: **screen** = preview with visible boxes; **saved template** = full preview HTML with visible boxes; **downloaded PDF** = content-only image + invisible DocuSign anchors.

---

## 8. File Roles (Key Files)

| File | Role |
|------|------|
| **digital-signature-routes.js** | Routes: layout, provider list, template list, template builder (create/edit). |
| **digital-signature-api.js** | APIs for providers and templates; uses `transformTemplate` / `transformTemplateForServer` from `@/data/digital-signature`. |
| **views/template-builder.vue** | Wraps wizard; loads template (state or fetch), **normalizeTemplateForWizard** (incl. parseFullPreviewHtml), handleSave (save/update), handleCancel. |
| **views/template-list.vue** | List templates, filters by module; Create → builder; Edit → builder with id + state. |
| **components/wizard/digital-signature-wizard.vue** | Two steps; wizardData; on Save (step 1) gets **getFullPreviewHtml()** and builds payload; applyEditItem for edit. |
| **components/wizard/steps/template-details-step.vue** | Form: name, description, module, provider, refModel, serviceCatalogId. |
| **components/wizard/steps/document-setup-step.vue** | Editor + signers + PdfPreview; contentForEditor, contentForPreview, **contentForPdfPreview** (body or full HTML if not normalized); **getFullPreviewHtml()**, getContentForPayload(); **handleDownloadPdf** (html2canvas + jsPDF + anchor text). |
| **components/pdf-preview.vue** | Receives content + fields; **isFullPreviewHtml** (content has positioned-signature-field/pdf-content-wrapper); if true renders v-html of content (rare after we normalize on edit); else **paginated pages** + overlay signature divs from `fields`; drag/drop add/move, delete; DocuSign anchor span + signature-field-ui. |
| **data/digital-signature.js** | transformProvider, transformTemplate, transformTemplateForServer; **parseFullPreviewHtml(html)** → { bodyContent, fields }; getRefModelForPayload; **id as number** in payload for edit. |

---

## 9. Data Shapes

**Template (UI / wizard)**  
- `details`: name, description, module, providerId, refModel, serviceCatalogId.  
- `document`: content (string), fields (array), file.  
- `signers`: array of { id, type, role, name, email, order, anchorString, … }.  
- `sequentialSend`, `enabled`.

**Field (one signature overlay)**  
- id, pageIndex, x, y, width, height, signerName, signerColor, signerId, signerRole.

**API payload (transformTemplateForServer)**  
- id (number for edit), name, description, providerId, refModel, serviceCatalogId, enabled, sequentialSend.  
- content (full preview HTML string).  
- signers (array, mapped with uiSignerToApi).

---

## 10. Decisions We Made

- **Overlay model**: Signatures are **overlays** (separate `fields` array), not inline nodes in the body. Body = editor HTML only; fields = positioned boxes. So we can place boxes anywhere and keep editor simple.  
- **Save full preview HTML**: On save we store the **entire** preview DOM (with visible signature divs) so we have one snapshot; edit then **parses** it to body + fields so we don’t need a separate “fields” API or two sources of truth.  
- **Edit = create rendering**: By normalizing with **parseFullPreviewHtml** and always passing body + fields to PdfPreview, edit uses the **same** component and logic as create → same look and behavior.  
- **PDF**: Content-only image (signatures hidden via CSS during capture) + transparent anchor text for DocuSign; no duplicate anchor logic in the DOM.  
- **ID in payload**: Edit save sends **numeric** `id` (e.g. `9`) so backend receives a long/number, not string `"9"`.

---

## 11. Quick Reference – “What happens when…”

| User action | What happens |
|-------------|----------------|
| Create template | Builder (no id) → Step 0 → Step 1 → add body + drag fields → Save → getFullPreviewHtml() → payload.content = full HTML → saveTemplateApi. |
| Edit template | List → builder(id) with state or fetch → normalizeTemplateForWizard (parse full HTML → body + fields) → wizard with body + fields → same preview as create → Save → same getFullPreviewHtml() → updateTemplateApi with numeric id. |
| Download PDF | contentOnlyForExport = true → html2canvas each page → jsPDF addImage + transparent anchor text per field → contentOnlyForExport = false → save file. |
| Add signature on preview | Drop on PdfPreview → emit update:fields with new field (pageIndex, x, y, …) → document-setup-step updates fields → overlay appears. |

This is the full workflow we implemented so that digital signature templates are created, saved, edited, and exported in a consistent and DocuSign-ready way.
