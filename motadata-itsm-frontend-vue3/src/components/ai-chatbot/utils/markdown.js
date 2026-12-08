/**
 * Markdown rendering utilities for AI chat messages
 * Provides a custom marked renderer with copy button support for code blocks
 */
import { Marked } from 'marked'
import DOMPurify from 'dompurify'
import { getRootTranslator } from '@/utils/get-module-translator'
import { copyToClipboard } from '@/utils/copy-to-clipboard'

const t = getRootTranslator()

const escapeAttr = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

function createMarkedInstance(withCopyButton = false) {
  const instance = new Marked()

  instance.use({
    breaks: true,
    gfm: true,
    renderer: {
      code({ lang, raw }) {
        const langLabel = lang || 'code'

        // Escape HTML so code is displayed as text, never rendered
        const rawCode = (raw || '').replace(/^```\w*\n?/, '').replace(/\n?```$/, '')
        const escaped = rawCode.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        const escapedForAttr = escaped.replace(/"/g, '&quot;')

        const headerRight = withCopyButton
          ? `<button class="copy-code-btn" data-code="${escapedForAttr}" title="${t('copy_code')}"><span class="copy-text">${t('copy')}</span></button>`
          : ''

        return `<div class="code-block-wrapper">
          <div class="code-block-header">
            <span class="code-lang">${langLabel}</span>
            ${headerRight}
          </div>
          <pre><code class="language-${lang || ''}">${escaped}</code></pre>
        </div>`
      },

      // Raw HTML — escape and show as plain text instead of rendering
      html({ text }) {
        return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      },

      // Links open in new tab. marked passes href/title raw, and model text can hold `javascript:` URLs or
      // quotes, so unsafe URLs render as plain text (DOMPurify's own URL rule) and attributes are escaped.
      link({ href, title, tokens }) {
        const text = this.parser.parseInline(tokens)
        if (!DOMPurify.isValidAttribute('a', 'href', href)) return text
        const titlePart = title ? ` title="${escapeAttr(title)}"` : ''
        return `<a href="${escapeAttr(href)}" target="_blank" rel="noopener noreferrer"${titlePart}>${text}</a>`
      },
    },

    hooks: {
      postprocess(html) {
        return html
          .replace(/<table>/g, '<div class="table-scroll-wrapper"><table>')
          .replace(/<\/table>/g, '</table></div>')
      },
    },
  })

  return instance
}

// Singleton instances — isolated, no global state mutation
const markedFull = createMarkedInstance(true)
const markedSimple = createMarkedInstance(false)

/**
 * Render markdown content with code block copy support
 * @param {string} content - Markdown content to render
 * @returns {string} - Rendered HTML
 */
export function renderMarkdown(content) {
  if (!content) return ''

  try {
    return markedFull.parse(content)
  } catch {
    return content
  }
}

/**
 * Render markdown without copy buttons (for streaming)
 * @param {string} content - Markdown content to render
 * @returns {string} - Rendered HTML
 */
export function renderMarkdownSimple(content) {
  if (!content) return ''

  try {
    return markedSimple.parse(content)
  } catch {
    return content
  }
}

/**
 * Unescape HTML entities in code
 * @param {string} code - Escaped code string
 * @returns {string} - Unescaped code
 */
function unescapeCode(code) {
  return (
    code
      ?.replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&amp;/g, '&') || ''
  )
}

/**
 * Setup copy handlers using event delegation
 * Call this once on a container element
 * @param {HTMLElement} container - Container element to attach delegation
 */
export function setupCopyCodeDelegation(container) {
  if (!container) return

  // Remove existing listener if any
  container.removeEventListener('click', handleCopyClick)

  // Add delegated click handler
  container.addEventListener('click', handleCopyClick)
}

/**
 * Delegated click handler for copy buttons
 */
async function handleCopyClick(e) {
  const btn = e.target.closest('.copy-code-btn')
  if (!btn) return

  e.preventDefault()
  const code = unescapeCode(btn.getAttribute('data-code'))

  if (code) {
    try {
      copyToClipboard(code)
      const textEl = btn.querySelector('.copy-text')
      if (textEl) {
        const originalText = textEl.textContent
        textEl.textContent = t('copied')
        setTimeout(() => {
          textEl.textContent = originalText
        }, 2000)
      }
    } catch {
      // Copy failed silently
    }
  }
}
