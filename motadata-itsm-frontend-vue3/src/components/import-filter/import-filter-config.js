import Constants from '@constants'
import { buildFlatQualificationStructure } from '@data/qualification'
import { transformSearchCriteriaForServer } from '@data/search'

export const IMPORT_FILTER_MAX_FILE_SIZE_MB = 5

export const IMPORT_FILTER_OPERATORS = [
  { key: 'in_case_insensitive', labelKey: 'in' },
  { key: 'not_in_case_insensitive', labelKey: 'not_in' },
]

const ENDPOINT_FIELDS = [
  { key: 'name', labelKey: 'endpoint_id' },
  { key: 'hostName', labelKey: 'host_name' },
  { key: 'ipAddress', labelKey: 'ip_address' },
]

const IMPORT_FILTER_TYPES = {
  endpoint: {
    moduleName: Constants.AGENT,
    fields: ENDPOINT_FIELDS,
  },
  patch: {
    moduleName: Constants.PATCH,
    fields: [
      { key: 'name', labelKey: 'patch_id' },
      { key: 'kbId', labelKey: 'kb_number' },
      { key: 'uuid', labelKey: 'uuid' },
    ],
  },
}

export const getImportFilterConfig = (type) => IMPORT_FILTER_TYPES[type]

const normalize = (value) =>
  String(value ?? '')
    .trim()
    .replace(/\s+/g, ' ')

// Hand-made files often wrap values in quotes ('EP-2', "EP-2") or use Excel's
// leading apostrophe; no ID, host name, IP, KB number or UUID starts or ends with one
const unquote = (value) => value.replace(/^['"\s]+|['"\s]+$/g, '')

/** Index of the header matching `label`, ignoring case and extra spaces; -1 when none does. */
export function findMatchingHeader(headers, label) {
  const target = normalize(label).toLowerCase()
  return headers.findIndex((header) => normalize(header).toLowerCase() === target)
}

// Exports start with a title block (org name, report name, generated at...) above the headers
const HEADER_SEARCH_ROWS = 20

/** First row holding any of `labels` as a header; the first row when none does. */
export function findHeaderRow(rows, labels) {
  const limit = Math.min(rows.length, HEADER_SEARCH_ROWS)
  for (let headerRow = 0; headerRow < limit; headerRow++) {
    if (labels.some((label) => findMatchingHeader(rows[headerRow], label) >= 0)) {
      return headerRow
    }
  }
  return 0
}

/** Non-blank headers of `row` with their column positions, keyed for the column picker. */
export function listHeaders(row = []) {
  return (
    row
      // String keys: the picker treats a 0 key as no selection
      .map((header, columnIndex) => ({
        key: String(columnIndex),
        text: normalize(header),
        columnIndex,
      }))
      .filter(({ text }) => text)
  )
}

/** The column's trimmed values under its header row, without blanks or duplicates. */
export function collectColumnValues(rows, { headerRow = 0, columnIndex }) {
  const seen = new Set()
  const values = []
  rows.slice(headerRow + 1).forEach((row) => {
    const value = unquote(normalize(row[columnIndex]))
    const identity = value.toLowerCase()
    if (value && !seen.has(identity)) {
      seen.add(identity)
      values.push(value)
    }
  })
  return values
}

/** Same qualification shape the search bar sends, so it works on every search/byqual API. */
export function buildImportFilterQualification(type, { fieldKey, operator, values }) {
  const { moduleName, fields } = getImportFilterConfig(type)
  const field = fields.find(({ key }) => key === fieldKey)
  return transformSearchCriteriaForServer(moduleName, {
    paramName: field.key,
    operator: { value: operator },
    value: values,
    valueType: 'string',
  })
}

/** ANDs the imported conditions with whatever the search bar currently holds. */
export function withImportFilter(criterias, importFilter) {
  if (!importFilter) {
    return criterias
  }
  return buildFlatQualificationStructure([
    ...(criterias?.quals || []),
    ...importFilter.qualifications,
  ])
}

/**
 * Lets Import keep its loader until the list has fetched with the new filter:
 * `wait()` resolves once the next fetch passed through `track()` settles.
 */
export function createListLoadTracker() {
  let waiting = []
  return {
    wait: () => new Promise((resolve) => waiting.push(resolve)),
    track: (fetching) =>
      fetching.finally(() => {
        waiting.forEach((resolve) => resolve())
        waiting = []
      }),
  }
}
