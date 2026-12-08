function normalizeFilterValues(values) {
  return (values || []).map((value) => String(value).trim().toLowerCase())
}

export function overlaps(allowValues, ignoreValues) {
  const ignoreSet = new Set(normalizeFilterValues(ignoreValues))
  return normalizeFilterValues(allowValues).some((value) => ignoreSet.has(value))
}

// Mirrors the server check: the same email or domain may not be both allowed and ignored.
export function hasValueInAllowAndIgnore(filterRules) {
  if (!filterRules) return false
  return (
    overlaps(filterRules.allowEmails, filterRules.ignoreEmails) ||
    overlaps(filterRules.allowDomains, filterRules.ignoreDomains)
  )
}
