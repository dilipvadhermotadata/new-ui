// Provide/inject key for the Properties and Hardware tabs' field search: the
// tab owns the input, the list items own the fields it has to narrow.
export const FIELD_SEARCH_KEY = Symbol('assetPropertyFieldSearch')

// The Hardware tab's find-in-page search: items keep every field and wrap the
// occurrences in <mark> (FlotoMarkedContent); the tab counts and steps through them.
export const FIELD_HIGHLIGHT_KEY = Symbol('assetPropertyFieldHighlight')
