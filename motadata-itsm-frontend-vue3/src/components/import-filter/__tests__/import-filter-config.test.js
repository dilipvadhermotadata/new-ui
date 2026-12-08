import { describe, it, expect } from 'vitest'
import {
  buildImportFilterQualification,
  createListLoadTracker,
  collectColumnValues,
  findHeaderRow,
  findMatchingHeader,
  getImportFilterConfig,
  listHeaders,
  withImportFilter,
} from '../import-filter-config'

const fieldKeys = (type) => getImportFilterConfig(type).fields.map(({ key }) => key)

describe('getImportFilterConfig', () => {
  it('offers Endpoint ID, Host Name and IP Address for every endpoint selection', () => {
    expect(fieldKeys('endpoint')).toEqual(['name', 'hostName', 'ipAddress'])
  })

  it('offers Patch ID, KB Number and UUID on patches', () => {
    expect(fieldKeys('patch')).toEqual(['name', 'kbId', 'uuid'])
  })
})

describe('findMatchingHeader', () => {
  it('matches ignoring case and extra spaces', () => {
    expect(findMatchingHeader(['IP', '  host   NAME '], 'Host Name')).toBe(1)
  })

  it('returns -1 for a partial match', () => {
    expect(findMatchingHeader(['Host'], 'Host Name')).toBe(-1)
  })

  it('returns -1 when there are no headers', () => {
    expect(findMatchingHeader([], 'Host Name')).toBe(-1)
  })
})

// Shape of the app's own list exports: a title block, a blank row, then the headers
const EXPORT_ROWS = [
  ['', 'Acme Corp'],
  ['List of Patches'],
  ['by Admin at : Tue, Nov 03, 2026 07:03 PM'],
  ['showing first 10000 records.'],
  [],
  ['Patch ID', 'Name', 'KB Number'],
  ['PCH-1', 'libxml2 update', '---'],
  ['PCH-2', 'Office update', 'KB5034441'],
]

describe('findHeaderRow', () => {
  it('uses the first row when it holds a known header', () => {
    expect(
      findHeaderRow(
        [
          ['Host', 'IP Address'],
          ['h', '1'],
        ],
        ['ip address']
      )
    ).toBe(0)
  })

  it('finds the header row below an export title block', () => {
    expect(findHeaderRow(EXPORT_ROWS, ['UUID', 'KB Number'])).toBe(5)
  })

  it('falls back to the first row when no known header is in the first 20 rows', () => {
    expect(findHeaderRow(EXPORT_ROWS, ['UUID'])).toBe(0)
    const late = [...Array.from({ length: 20 }, () => ['x']), ['UUID'], ['u1']]
    expect(findHeaderRow(late, ['UUID'])).toBe(0)
  })
})

describe('listHeaders', () => {
  it('keeps each non-blank header with its column position', () => {
    expect(listHeaders(['Host', '', '  IP   Address '])).toEqual([
      { key: '0', text: 'Host', columnIndex: 0 },
      { key: '2', text: 'IP Address', columnIndex: 2 },
    ])
  })

  it('returns nothing for a missing row', () => {
    expect(listHeaders()).toEqual([])
  })
})

describe('collectColumnValues', () => {
  it('reads only the rows under the header row', () => {
    expect(collectColumnValues(EXPORT_ROWS, { headerRow: 5, columnIndex: 0 })).toEqual([
      'PCH-1',
      'PCH-2',
    ])
  })

  it('skips the header row and reads only the chosen column', () => {
    const rows = [
      ['Host', 'IP'],
      ['h1', '10.0.0.1'],
      ['h2', '10.0.0.2'],
    ]
    expect(collectColumnValues(rows, { columnIndex: 1 })).toEqual(['10.0.0.1', '10.0.0.2'])
  })

  it('trims values and collapses inner spaces', () => {
    expect(collectColumnValues([['h'], ['  my   host ']], { columnIndex: 0 })).toEqual(['my host'])
  })

  it('ignores blank cells and short rows', () => {
    expect(
      collectColumnValues([['a', 'b'], ['1', ''], ['2'], ['3', '  ']], { columnIndex: 1 })
    ).toEqual([])
  })

  it('strips quotes wrapped around values, matched or not', () => {
    expect(
      collectColumnValues([['id'], ["'EP-1'"], ['"EP-2"'], ['\'EP-3"'], ["'EP-4"], ['" EP-5 "']], {
        columnIndex: 0,
      })
    ).toEqual(['EP-1', 'EP-2', 'EP-3', 'EP-4', 'EP-5'])
  })

  it('drops cells that hold only quotes', () => {
    expect(collectColumnValues([['id'], ['""'], ["''"]], { columnIndex: 0 })).toEqual([])
  })

  it('ignores duplicates regardless of case, keeping the first', () => {
    expect(
      collectColumnValues([['h'], ['Host1'], ['HOST1'], [' host1 '], ['h2']], { columnIndex: 0 })
    ).toEqual(['Host1', 'h2'])
  })
})

describe('buildImportFilterQualification', () => {
  it('builds a case-insensitive list qualification keyed by the agent module', () => {
    const qual = buildImportFilterQualification('endpoint', {
      fieldKey: 'hostName',
      operator: 'in_case_insensitive',
      values: ['h1', 'h2'],
    })
    expect(qual).toMatchObject({
      type: 'RelationalQualificationRest',
      leftOperand: { type: 'PropertyOperandRest', key: 'agent.hostName' },
      operator: 'in_case_insensitive',
      rightOperand: {
        type: 'ValueOperandRest',
        value: { type: 'ListStringValueRest', value: ['h1', 'h2'] },
      },
    })
  })

  it('keys patch fields by the patch module and supports Not In', () => {
    const qual = buildImportFilterQualification('patch', {
      fieldKey: 'kbId',
      operator: 'not_in_case_insensitive',
      values: ['KB1'],
    })
    expect(qual.leftOperand.key).toBe('patch.kbId')
    expect(qual.operator).toBe('not_in_case_insensitive')
  })
})

describe('withImportFilter', () => {
  const importFilter = { qualifications: [{ id: 'imported' }, { id: 'imported-2' }] }

  it('returns the criteria untouched when nothing is imported', () => {
    const criterias = { quals: [] }
    expect(withImportFilter(criterias, null)).toBe(criterias)
  })

  it('keeps the search bar criteria alongside the imported condition', () => {
    const result = withImportFilter({ quals: [{ id: 'search' }] }, importFilter)
    expect(result.type).toBe('FlatQualificationRest')
    expect(result.quals).toEqual([{ id: 'search' }, { id: 'imported' }, { id: 'imported-2' }])
  })

  it('builds a typed qualification from the empty patch list criteria', () => {
    expect(withImportFilter({}, importFilter)).toEqual({
      type: 'FlatQualificationRest',
      quals: [{ id: 'imported' }, { id: 'imported-2' }],
    })
  })

  it('does not mutate the search criteria', () => {
    const criterias = { quals: [] }
    withImportFilter(criterias, importFilter)
    expect(criterias.quals).toEqual([])
  })
})

describe('createListLoadTracker', () => {
  it('resolves waiters once the next tracked fetch settles, passing its result through', async () => {
    const tracker = createListLoadTracker()
    let done = false
    tracker.wait().then(() => (done = true))

    await expect(tracker.track(Promise.resolve('rows'))).resolves.toBe('rows')
    expect(done).toBe(true)
  })

  it('resolves waiters even when the fetch fails', async () => {
    const tracker = createListLoadTracker()
    const waiting = tracker.wait()

    await expect(tracker.track(Promise.reject(new Error('down')))).rejects.toThrow('down')
    await expect(waiting).resolves.toBeUndefined()
  })
})
