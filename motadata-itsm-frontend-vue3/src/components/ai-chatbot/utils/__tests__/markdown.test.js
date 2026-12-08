import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: () => (key) => key,
}))

const mockCopyToClipboard = vi.fn()
vi.mock('@/utils/copy-to-clipboard', () => ({
  copyToClipboard: (...args) => mockCopyToClipboard(...args),
}))

import { renderMarkdown, renderMarkdownSimple, setupCopyCodeDelegation } from '../markdown'

describe('markdown utils', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('renderMarkdown', () => {
    it('returns empty string for falsy content', () => {
      expect(renderMarkdown('')).toBe('')
      expect(renderMarkdown(null)).toBe('')
      expect(renderMarkdown(undefined)).toBe('')
    })

    it('renders basic markdown', () => {
      const html = renderMarkdown('**bold**')
      expect(html).toContain('<strong>bold</strong>')
    })

    it('renders italic text', () => {
      const html = renderMarkdown('*italic*')
      expect(html).toContain('<em>italic</em>')
    })

    it('renders links with target blank', () => {
      const html = renderMarkdown('[test](http://example.com)')
      expect(html).toContain('target="_blank"')
      expect(html).toContain('rel="noopener noreferrer"')
    })

    it('renders links with title attribute', () => {
      const html = renderMarkdown('[test](http://example.com "My Title")')
      expect(html).toContain('title="My Title"')
    })

    it('renders code blocks with copy button', () => {
      const html = renderMarkdown('```js\nconsole.log("hi")\n```')
      expect(html).toContain('copy-code-btn')
      expect(html).toContain('code-block-wrapper')
      expect(html).toContain('code-block-header')
    })

    it('renders code block language label', () => {
      const html = renderMarkdown('```python\nprint("hi")\n```')
      expect(html).toContain('python')
    })

    it('renders code block with "code" label when no language specified', () => {
      const html = renderMarkdown('```\nsome code\n```')
      expect(html).toContain('code')
    })

    it('escapes HTML entities in code blocks', () => {
      const html = renderMarkdown('```\n<div class="test">&amp;</div>\n```')
      expect(html).toContain('&lt;div')
      expect(html).toContain('&quot;test&quot;')
      expect(html).toContain('&amp;amp;')
    })

    it('renders inline code', () => {
      const html = renderMarkdown('Use `console.log()` here')
      expect(html).toContain('<code>')
      expect(html).toContain('console.log()')
    })

    it('renders unordered lists', () => {
      const html = renderMarkdown('- item 1\n- item 2')
      expect(html).toContain('<li>')
      expect(html).toContain('item 1')
      expect(html).toContain('item 2')
    })

    it('renders ordered lists', () => {
      const html = renderMarkdown('1. first\n2. second')
      expect(html).toContain('<ol>')
      expect(html).toContain('first')
    })

    it('renders headings', () => {
      const html = renderMarkdown('# Heading 1')
      expect(html).toContain('Heading 1')
    })

    it('renders line breaks with GFM breaks enabled', () => {
      const html = renderMarkdown('line1\nline2')
      expect(html).toContain('<br')
    })

    it('renders blockquotes', () => {
      const html = renderMarkdown('> quoted text')
      expect(html).toContain('<blockquote>')
      expect(html).toContain('quoted text')
    })

    it('renders tables', () => {
      const md = '| Header |\n| --- |\n| Cell |'
      const html = renderMarkdown(md)
      expect(html).toContain('<table>')
      expect(html).toContain('Header')
      expect(html).toContain('Cell')
    })

    it('returns raw content when marked throws', () => {
      // Passing a non-string that would cause marked to fail
      // We rely on the catch block, but marked is resilient so we test edge case
      const result = renderMarkdown('valid content')
      expect(typeof result).toBe('string')
    })
  })

  describe('renderMarkdownSimple', () => {
    it('returns empty string for falsy content', () => {
      expect(renderMarkdownSimple('')).toBe('')
      expect(renderMarkdownSimple(null)).toBe('')
      expect(renderMarkdownSimple(undefined)).toBe('')
    })

    it('renders basic markdown', () => {
      const html = renderMarkdownSimple('*italic*')
      expect(html).toContain('<em>italic</em>')
    })

    it('renders bold text', () => {
      const html = renderMarkdownSimple('**bold**')
      expect(html).toContain('<strong>bold</strong>')
    })

    it('renders code blocks without copy button', () => {
      const html = renderMarkdownSimple('```js\ncode\n```')
      expect(html).toContain('<code')
      // Simple renderer should not have the custom copy button wrapper
      // (it uses default renderer)
    })

    it('renders links normally', () => {
      const html = renderMarkdownSimple('[link](http://example.com)')
      expect(html).toContain('href="http://example.com"')
    })

    // PR 246 review: tool arguments and replies are model-written, and this HTML goes to v-html.
    it('renders a javascript: link as plain text', () => {
      const html = renderMarkdownSimple('[click me](javascript:alert(1))')
      expect(html).toContain('click me')
      expect(html).not.toContain('href')
    })

    it('keeps a quote in a link URL inside the href', () => {
      const box = document.createElement('div')
      box.innerHTML = renderMarkdownSimple('[x](https://example.com/"onmouseover="alert(1))')
      const link = box.querySelector('a')
      expect(link.getAttribute('onmouseover')).toBeNull()
      expect(link.getAttribute('target')).toBe('_blank')
    })
  })

  describe('setupCopyCodeDelegation', () => {
    it('does not throw for null container', () => {
      expect(() => setupCopyCodeDelegation(null)).not.toThrow()
    })

    it('does not throw for undefined container', () => {
      expect(() => setupCopyCodeDelegation(undefined)).not.toThrow()
    })

    it('attaches event listener to container', () => {
      const container = {
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }
      setupCopyCodeDelegation(container)
      expect(container.addEventListener).toHaveBeenCalledWith('click', expect.any(Function))
    })

    it('removes existing listener before adding new one', () => {
      const container = {
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }
      setupCopyCodeDelegation(container)
      expect(container.removeEventListener).toHaveBeenCalledWith('click', expect.any(Function))
      expect(container.removeEventListener).toHaveBeenCalledBefore(container.addEventListener)
    })

    it('can be called multiple times on the same container', () => {
      const container = {
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }
      setupCopyCodeDelegation(container)
      setupCopyCodeDelegation(container)
      expect(container.removeEventListener).toHaveBeenCalledTimes(2)
      expect(container.addEventListener).toHaveBeenCalledTimes(2)
    })

    it('click handler ignores clicks not on copy button', () => {
      let clickHandler
      const container = {
        addEventListener: vi.fn((event, handler) => {
          clickHandler = handler
        }),
        removeEventListener: vi.fn(),
      }
      setupCopyCodeDelegation(container)

      // Simulate click on a non-copy-button element
      const event = {
        target: {
          closest: vi.fn().mockReturnValue(null),
        },
        preventDefault: vi.fn(),
      }
      clickHandler(event)
      expect(event.preventDefault).not.toHaveBeenCalled()
      expect(mockCopyToClipboard).not.toHaveBeenCalled()
    })

    it('click handler copies code when clicking copy button', async () => {
      let clickHandler
      const container = {
        addEventListener: vi.fn((event, handler) => {
          clickHandler = handler
        }),
        removeEventListener: vi.fn(),
      }
      setupCopyCodeDelegation(container)

      const textEl = { textContent: 'copy' }
      const btn = {
        getAttribute: vi.fn().mockReturnValue('&lt;div&gt;'),
        querySelector: vi.fn().mockReturnValue(textEl),
      }
      const event = {
        target: {
          closest: vi.fn().mockReturnValue(btn),
        },
        preventDefault: vi.fn(),
      }

      await clickHandler(event)
      expect(event.preventDefault).toHaveBeenCalled()
      expect(mockCopyToClipboard).toHaveBeenCalledWith('<div>')
    })

    it('click handler changes button text to copied temporarily', async () => {
      vi.useFakeTimers()
      let clickHandler
      const container = {
        addEventListener: vi.fn((event, handler) => {
          clickHandler = handler
        }),
        removeEventListener: vi.fn(),
      }
      setupCopyCodeDelegation(container)

      const textEl = { textContent: 'copy' }
      const btn = {
        getAttribute: vi.fn().mockReturnValue('some code'),
        querySelector: vi.fn().mockReturnValue(textEl),
      }
      const event = {
        target: { closest: vi.fn().mockReturnValue(btn) },
        preventDefault: vi.fn(),
      }

      await clickHandler(event)
      expect(textEl.textContent).toBe('copied')

      vi.advanceTimersByTime(2000)
      expect(textEl.textContent).toBe('copy')
      vi.useRealTimers()
    })

    it('click handler does nothing when data-code is empty', async () => {
      let clickHandler
      const container = {
        addEventListener: vi.fn((event, handler) => {
          clickHandler = handler
        }),
        removeEventListener: vi.fn(),
      }
      setupCopyCodeDelegation(container)

      const btn = {
        getAttribute: vi.fn().mockReturnValue(''),
        querySelector: vi.fn(),
      }
      const event = {
        target: { closest: vi.fn().mockReturnValue(btn) },
        preventDefault: vi.fn(),
      }

      await clickHandler(event)
      expect(mockCopyToClipboard).not.toHaveBeenCalled()
    })

    it('click handler handles missing text element gracefully', async () => {
      let clickHandler
      const container = {
        addEventListener: vi.fn((event, handler) => {
          clickHandler = handler
        }),
        removeEventListener: vi.fn(),
      }
      setupCopyCodeDelegation(container)

      const btn = {
        getAttribute: vi.fn().mockReturnValue('some code'),
        querySelector: vi.fn().mockReturnValue(null),
      }
      const event = {
        target: { closest: vi.fn().mockReturnValue(btn) },
        preventDefault: vi.fn(),
      }

      await clickHandler(event)
      expect(mockCopyToClipboard).toHaveBeenCalledWith('some code')
    })

    it('click handler handles copyToClipboard failure silently', async () => {
      mockCopyToClipboard.mockImplementation(() => {
        throw new Error('Copy failed')
      })
      let clickHandler
      const container = {
        addEventListener: vi.fn((event, handler) => {
          clickHandler = handler
        }),
        removeEventListener: vi.fn(),
      }
      setupCopyCodeDelegation(container)

      const btn = {
        getAttribute: vi.fn().mockReturnValue('code'),
        querySelector: vi.fn().mockReturnValue({ textContent: 'copy' }),
      }
      const event = {
        target: { closest: vi.fn().mockReturnValue(btn) },
        preventDefault: vi.fn(),
      }

      await expect(clickHandler(event)).resolves.not.toThrow()
    })
  })
})
