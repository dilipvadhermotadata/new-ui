export const reportTypeOptions = [
  { text: 'tabular', key: 'tabular' },
  { text: 'matrix', key: 'matrix' },
  { text: 'summary', key: 'summary' },
  { text: 'plugin', key: 'plugin' },
  { text: 'query', key: 'query' },
]

// Values the report search API expects for the `type` qualification — not the
// *DefinitionRest names used by the report payload itself.
export const reportSearchTypeOptions = [
  { text: 'tabular', key: 'datareport' },
  { text: 'matrix', key: 'matrixreport' },
  { text: 'summary', key: 'summaryreport' },
  { text: 'plugin', key: 'pluginreport' },
  { text: 'query', key: 'queryreport' },
]
