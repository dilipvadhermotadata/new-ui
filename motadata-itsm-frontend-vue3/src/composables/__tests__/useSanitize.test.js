import { describe, it, expect } from 'vitest'
import { sanitizeHtml } from '../useSanitize'

// DOMPurify is exercised for real here — mocking it would leave the XSS
// guarantee this helper exists for completely untested.

describe('sanitizeHtml — empty input', () => {
  it.each([
    [undefined, 'undefined'],
    [null, 'null'],
    ['', 'an empty string'],
    [0, 'zero'],
    [false, 'false'],
  ])('returns an empty string for %s (%s)', (value) => {
    expect(sanitizeHtml(value)).toBe('')
  })
})

describe('sanitizeHtml — strips script vectors', () => {
  it('removes a script tag and its contents', () => {
    const out = sanitizeHtml('<p>safe</p><script>alert(1)</script>')
    expect(out).toContain('safe')
    expect(out).not.toContain('<script')
    expect(out).not.toContain('alert(1)')
  })

  it('removes inline event handlers', () => {
    const out = sanitizeHtml('<div onclick="steal()">text</div>')
    expect(out).not.toContain('onclick')
    expect(out).toContain('text')
  })

  it('removes a javascript: href but keeps the link text', () => {
    const out = sanitizeHtml('<a href="javascript:alert(1)">click</a>')
    expect(out).not.toContain('javascript:')
    expect(out).toContain('click')
  })

  it('removes an onerror image payload', () => {
    const out = sanitizeHtml('<img src=x onerror="alert(1)">')
    expect(out).not.toContain('onerror')
    expect(out).not.toContain('alert(1)')
  })

  it('removes an iframe', () => {
    expect(sanitizeHtml('<iframe src="//evil.test"></iframe>')).not.toContain('<iframe')
  })

  it('removes a svg-embedded script', () => {
    expect(sanitizeHtml('<svg><script>alert(1)</script></svg>')).not.toContain('alert(1)')
  })
})

describe('sanitizeHtml — keeps legitimate rich text', () => {
  it('keeps formatting tags', () => {
    const out = sanitizeHtml('<p><strong>bold</strong> and <em>italic</em></p>')
    expect(out).toContain('<strong>bold</strong>')
    expect(out).toContain('<em>italic</em>')
  })

  it('keeps lists, which rich-editor content relies on', () => {
    expect(sanitizeHtml('<ul><li>one</li></ul>')).toContain('<li>one</li>')
  })

  it('keeps table cell content', () => {
    expect(sanitizeHtml('<table><tr><td>cell</td></tr></table>')).toContain('cell')
  })

  it('keeps a safe href', () => {
    expect(sanitizeHtml('<a href="https://example.com">link</a>')).toContain('https://example.com')
  })

  it('keeps the style attribute, which the ADD_ATTR option opts into', () => {
    // editor output carries inline colour/size, so style must survive
    expect(sanitizeHtml('<p style="color: red">red</p>')).toContain('style')
  })

  it('leaves plain text untouched', () => {
    expect(sanitizeHtml('just words')).toBe('just words')
  })

  it('is idempotent — sanitising twice changes nothing further', () => {
    const once = sanitizeHtml('<p>safe</p><script>alert(1)</script>')
    expect(sanitizeHtml(once)).toBe(once)
  })
})
