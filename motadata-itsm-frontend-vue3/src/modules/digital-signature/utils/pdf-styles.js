/**
 * Shared PDF styles and constants for consistent point-based rendering.
 * Dimensions are based on 72 DPI (Standard PDF/DocuSign).
 */

export const A4_WIDTH_PT = 595.28
export const A4_HEIGHT_PT = 841.89
export const A4_MARGIN_PT = 57

export const CONTENT_WIDTH_PT = A4_WIDTH_PT - A4_MARGIN_PT * 2 // ~481.28pt
export const CONTENT_HEIGHT_PT = A4_HEIGHT_PT - A4_MARGIN_PT * 2 // ~727.89pt

/**
 * PDF_STYLE_CSS — raw CSS text (no <style> tags).
 * All selectors are scoped to `.pdf-styled-content` so they never leak to the
 * rest of the page.  The measurement helper and the preview both add this
 * class to their content root.
 */
export const PDF_STYLE_CSS = `
  /* Scoped PDF typography – targets only .pdf-styled-content and its children */
  .pdf-styled-content {
    font-family: Arial, Helvetica, sans-serif;
    font-size: 14pt;
    line-height: 22pt;
    letter-spacing: 0.2pt;
    color: #1e293b;
    margin: 0; padding: 0;
    white-space: pre-wrap;
    word-wrap: break-word;
    box-sizing: border-box;
  }

  .pdf-styled-content h1 { font-size: 26pt; line-height: 34pt; margin: 0; margin-bottom: 12pt; font-weight: 700; font-family: Arial, Helvetica, sans-serif; }
  .pdf-styled-content h2 { font-size: 20pt; line-height: 28pt; margin: 0; margin-bottom: 12pt; font-weight: 700; font-family: Arial, Helvetica, sans-serif; }
  .pdf-styled-content h3 { font-size: 18pt; line-height: 26pt; margin: 0; margin-bottom: 10pt; font-weight: 600; font-family: Arial, Helvetica, sans-serif; }
  .pdf-styled-content h4 { font-size: 16pt; line-height: 24pt; margin: 0; margin-bottom: 10pt; font-weight: 600; font-family: Arial, Helvetica, sans-serif; }
  .pdf-styled-content h5 { font-size: 14pt; line-height: 22pt; margin: 0; margin-bottom: 8pt;  font-weight: 600; font-family: Arial, Helvetica, sans-serif; }
  .pdf-styled-content h6 { font-size: 12pt; line-height: 20pt; margin: 0; margin-bottom: 8pt;  font-weight: 600; font-family: Arial, Helvetica, sans-serif; }

  .pdf-styled-content p { margin: 0; margin-bottom: 4pt; line-height: 22pt; min-height: 22pt; font-family: Arial, Helvetica, sans-serif; }
  .pdf-styled-content ul { margin: 0; padding-left: 20pt; list-style-type: disc; }
  .pdf-styled-content ol { margin: 0; padding-left: 20pt; list-style-type: decimal; }
  .pdf-styled-content li { margin: 0; margin-bottom: 4pt; line-height: 22pt; min-height: 22pt; font-family: Arial, Helvetica, sans-serif; }
  .pdf-styled-content li > p { margin: 0; }

  .pdf-styled-content table { margin-top: 16pt; margin-bottom: 16pt; width: 100%; table-layout: fixed; border-collapse: collapse; }
  .pdf-styled-content th, .pdf-styled-content td { padding: 4pt 8pt; line-height: 22pt; border: 1pt solid #dee5ed; }
  .pdf-styled-content blockquote { margin-top: 12pt; margin-bottom: 12pt; padding-left: 16pt; border-left: 4pt solid #dee5ed; font-style: italic; }
  .pdf-styled-content pre { margin-top: 12pt; margin-bottom: 12pt; padding: 12pt; font-size: 13pt; line-height: 20pt; background-color: #f1f5f9; border-radius: 4pt; }
  .pdf-styled-content code { font-size: 13pt; }
  .pdf-styled-content hr { margin-top: 16pt; margin-bottom: 16pt; border-top: 1pt solid #dee5ed; height: 1pt; }
  .pdf-styled-content img { margin-top: 12pt; margin-bottom: 12pt; max-width: 100%; display: block; }

  .pdf-styled-content strong, .pdf-styled-content b { font-weight: 700; }
  .pdf-styled-content em, .pdf-styled-content i { font-style: italic; }
  .pdf-styled-content a { color: #2563eb; text-decoration: underline; }
`
