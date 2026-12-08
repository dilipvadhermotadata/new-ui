import { describe, it, expect } from 'vitest'

import { usePreserveTextSpacingHtml } from '../usePreserveTextSpacingHtml'

const { textToHtml } = usePreserveTextSpacingHtml()

describe('usePreserveTextSpacingHtml', () => {
  it('exposes a textToHtml function', () => {
    expect(typeof usePreserveTextSpacingHtml().textToHtml).toBe('function')
  })

  it('exposes only textToHtml', () => {
    expect(Object.keys(usePreserveTextSpacingHtml())).toEqual(['textToHtml'])
  })

  describe('empty input', () => {
    it.each([
      ['', 'empty string'],
      [null, 'null'],
      [undefined, 'undefined'],
      [0, 'zero'],
    ])('returns an empty string for %s', (input) => {
      expect(textToHtml(input)).toBe('')
    })
  })

  describe('escaping', () => {
    it('escapes ampersands', () => {
      expect(textToHtml('a & b')).toBe('<p>a &amp; b</p>')
    })

    it('escapes angle brackets so markup cannot be injected', () => {
      expect(textToHtml('<script>alert(1)</script>')).toBe(
        '<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>'
      )
    })

    it('escapes the ampersand before the brackets, without double escaping', () => {
      expect(textToHtml('&lt;')).toBe('<p>&amp;lt;</p>')
    })
  })

  describe('paragraphs', () => {
    it('wraps a single line in a paragraph', () => {
      expect(textToHtml('hello')).toBe('<p>hello</p>')
    })

    it('splits on a blank line and joins with an empty spacer paragraph', () => {
      expect(textToHtml('one\n\ntwo')).toBe('<p>one</p><p></p><p>two</p>')
    })

    it('treats three or more newlines as one split', () => {
      expect(textToHtml('one\n\n\n\ntwo')).toBe('<p>one</p><p></p><p>two</p>')
    })

    it('turns a single newline into a line break within one paragraph', () => {
      expect(textToHtml('one\ntwo')).toBe('<p>one<br />two</p>')
    })

    it('handles several paragraphs', () => {
      expect(textToHtml('a\n\nb\n\nc')).toBe('<p>a</p><p></p><p>b</p><p></p><p>c</p>')
    })

    it('trims trailing whitespace on each paragraph', () => {
      expect(textToHtml('one   \n\ntwo')).toBe('<p>one</p><p></p><p>two</p>')
    })

    it('keeps leading whitespace, which is not trimmed', () => {
      expect(textToHtml('  indented')).toBe('<p> &nbsp;indented</p>')
    })
  })

  describe('space preservation', () => {
    it('leaves a single space alone', () => {
      expect(textToHtml('a b')).toBe('<p>a b</p>')
    })

    it('keeps the first of two spaces literal and escapes the rest', () => {
      expect(textToHtml('a  b')).toBe('<p>a &nbsp;b</p>')
    })

    it('scales to longer runs of spaces', () => {
      expect(textToHtml('a    b')).toBe('<p>a &nbsp;&nbsp;&nbsp;b</p>')
    })

    it('expands a tab into four non-breaking spaces', () => {
      expect(textToHtml('a\tb')).toBe('<p>a&nbsp;&nbsp;&nbsp;&nbsp;b</p>')
    })

    it('expands each tab in a run', () => {
      expect(textToHtml('a\t\tb')).toBe('<p>a&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;b</p>')
    })

    it('preserves indentation inside a multi-line paragraph', () => {
      expect(textToHtml('line\n    indented')).toBe('<p>line<br /> &nbsp;&nbsp;&nbsp;indented</p>')
    })
  })

  describe('combined behaviour', () => {
    it('escapes, preserves spacing and splits paragraphs together', () => {
      expect(textToHtml('a <b>  x\ny\n\nz')).toBe(
        '<p>a &lt;b&gt; &nbsp;x<br />y</p><p></p><p>z</p>'
      )
    })

    it('coerces a non-string input', () => {
      expect(textToHtml(42)).toBe('<p>42</p>')
    })

    it('returns a fresh function per call site', () => {
      expect(usePreserveTextSpacingHtml().textToHtml).not.toBe(
        usePreserveTextSpacingHtml().textToHtml
      )
    })
  })
})
