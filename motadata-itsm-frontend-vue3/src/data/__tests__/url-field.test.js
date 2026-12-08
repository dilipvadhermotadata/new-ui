/**
 * Test type: Unit
 * Covers: url-field.js — scheme auto-completion and the http(s)-only href guard for the
 * URL custom field (ACF_001 §2.2).
 */
import { describe, it, expect } from 'vitest'
import { hasExplicitScheme, normalizeUrlValue, toSafeHref } from '../url-field'

describe('normalizeUrlValue', () => {
  it('prefixes https:// when the user typed a bare host', () => {
    expect(normalizeUrlValue('google.com')).toBe('https://google.com')
    expect(normalizeUrlValue('intranet')).toBe('https://intranet')
  })

  it('keeps an http:// or https:// value exactly as entered', () => {
    expect(normalizeUrlValue('http://google.com')).toBe('http://google.com')
    expect(normalizeUrlValue('https://google.com')).toBe('https://google.com')
  })

  it('does not double-prefix a value that already carries some other scheme', () => {
    expect(normalizeUrlValue('ftp://example.com')).toBe('ftp://example.com')
    expect(normalizeUrlValue('javascript:alert(1)')).toBe('javascript:alert(1)')
  })

  it('treats a trailing port as part of the host, not as a scheme', () => {
    expect(normalizeUrlValue('localhost:8080')).toBe('https://localhost:8080')
  })

  it('keeps the path, query and hash the user typed', () => {
    expect(normalizeUrlValue('google.com/a/b?q=1#top')).toBe('https://google.com/a/b?q=1#top')
  })

  it('trims surrounding whitespace and leaves an empty value empty', () => {
    expect(normalizeUrlValue('  google.com  ')).toBe('https://google.com')
    expect(normalizeUrlValue('')).toBe('')
    expect(normalizeUrlValue(null)).toBe('')
    expect(normalizeUrlValue(undefined)).toBe('')
  })
})

describe('hasExplicitScheme', () => {
  it.each(['http://a.com', 'https://a.com', 'mailto:a@b.com', 'javascript:void(0)'])(
    'detects the scheme in %s',
    (value) => {
      expect(hasExplicitScheme(value)).toBe(true)
    }
  )

  it.each(['google.com', 'localhost:8080', 'intranet/path', ''])(
    'reports no scheme for %s',
    (value) => {
      expect(hasExplicitScheme(value)).toBe(false)
    }
  )
})

describe('toSafeHref', () => {
  it('returns the scheme-completed URL for anything http(s)', () => {
    expect(toSafeHref('google.com')).toBe('https://google.com')
    expect(toSafeHref('http://google.com')).toBe('http://google.com')
  })

  it('refuses to linkify a scheme that could execute — validation only runs on blur', () => {
    expect(toSafeHref('javascript:alert(1)')).toBe('')
    expect(toSafeHref('data:text/html,<script>')).toBe('')
    expect(toSafeHref('ftp://example.com')).toBe('')
  })

  it('has no href for an empty value', () => {
    expect(toSafeHref('')).toBe('')
    expect(toSafeHref(null)).toBe('')
  })
})
