// The detail sidebar's field filter (all / empty / filled / required), shared
// by every panel that offers it so "empty" and "required" mean one thing.
// Import-light on purpose: form components pull it in too.

export function fieldFilterOptions(t) {
  return [
    { text: t('all_fields'), key: 'all' },
    { text: t('empty_fields'), key: 'empty' },
    { text: t('filled_fields'), key: 'filled' },
    { text: t('required_fields'), key: 'required' },
  ]
}

// "No value set": nothing, blank text (or the '---' placeholder), 0, an empty
// list or object. `false` is a chosen value on a boolean field, so it is filled.
export function isEmptyFieldValue(value) {
  if (value === undefined || value === null) return true
  if (typeof value === 'string') return value.trim() === '' || value === '---'
  if (typeof value === 'number') return value === 0 || Number.isNaN(value)
  if (Array.isArray(value)) return value.length === 0
  // Only a plain `{}` is empty; a Date/Moment has no enumerable keys but is a value.
  if (Object.getPrototypeOf(value) === Object.prototype) return Object.keys(value).length === 0
  return false
}

export function matchesFieldFilter(filter, { value, required }) {
  if (filter === 'empty') return isEmptyFieldValue(value)
  if (filter === 'filled') return !isEmptyFieldValue(value)
  if (filter === 'required') return !!required
  return true
}

// The asterisk on the form: `required` on the form-builder field definition,
// looked up by paramName (system fields) or id (custom fields).
export function formFieldRequired(fields, key) {
  const leaves = (fields || []).flatMap((f) => (f.type === 'section' ? f.fields || [] : [f]))
  const field = leaves.find((f) => f.paramName === key || f.id === key)
  return !!field?.required
}
