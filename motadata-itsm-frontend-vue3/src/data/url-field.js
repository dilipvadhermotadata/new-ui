// URL custom field (ACF_001 §2.2). Shared by the field renderer and the vee-validate rule
// so the form, the hint and the stored value never disagree.

// A scheme is `word:` NOT followed by digits — `localhost:8080` is a host and port, while
// `mailto:` and `javascript:` are schemes we must not silently prefix.
const EXPLICIT_SCHEME_RE = /^[a-zA-Z][a-zA-Z0-9+.-]*:(?!\d)/

const HTTP_SCHEME_RE = /^https?:\/\//i

export function hasExplicitScheme(value) {
  return EXPLICIT_SCHEME_RE.test(String(value ?? '').trim())
}

/**
 * Prefixes `https://` when the user typed a bare host, otherwise returns the value
 * untouched — an already-schemed URL keeps the scheme it was given.
 */
export function normalizeUrlValue(value) {
  const trimmed = String(value ?? '').trim()
  if (!trimmed) {
    return trimmed
  }
  return hasExplicitScheme(trimmed) ? trimmed : `https://${trimmed}`
}

/**
 * The value as an `href`, or '' when it must not become one. Only http(s) is linkified:
 * validation runs on blur, so a `javascript:` value reaches the template before it is ever
 * reported invalid.
 */
export function toSafeHref(value) {
  const normalized = normalizeUrlValue(value)
  return HTTP_SCHEME_RE.test(normalized) ? normalized : ''
}
