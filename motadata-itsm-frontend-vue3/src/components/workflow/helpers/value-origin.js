// Infers where a stored value came from when no valueOriginType was persisted
// with it. Matches only unambiguous token markers, and probes the first element
// of an array-wrapped value — a single reference under a multi-value operator
// is stored as ["$.ReferenceValueRest.{{…}}"], and missing that probe is what
// made such values reopen on the Direct tab.
export function inferValueOriginType(val, fallback = 'direct') {
  if (val && typeof val === 'object' && !Array.isArray(val) && val.expression) return 'expression'

  const probe = Array.isArray(val) ? val[0] : val
  if (typeof probe === 'string' && probe.includes('$.ExpressionValueRest.')) return 'expression'
  if (typeof probe === 'string' && probe.includes('$.ReferenceValueRest.')) return 'reference'
  return fallback
}

// For inputs that offer only Direct and Reference. Two things differ from the
// general helper: a persisted origin wins (as it did before these fields moved
// onto shared inference), and an expression token never resolves to
// 'expression' -- those combos pass hidden-types=['expression'] and render no
// expression slot, so returning it would blank the field.
export function inferReferenceOrigin(val, persistedType) {
  if (persistedType) return persistedType
  return inferValueOriginType(val) === 'reference' ? 'reference' : 'direct'
}
