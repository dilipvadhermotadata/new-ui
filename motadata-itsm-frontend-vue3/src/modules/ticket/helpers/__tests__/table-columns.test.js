import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (k) => k,
  getRootPluaralTranslator: () => (k) => k,
}))

import { getAvailableColumnsForTable } from '../table-columns'

describe('getAvailableColumnsForTable — Request Type column', () => {
  it('offers a non-default requestType column in the Request module', () => {
    const columns = getAvailableColumnsForTable('request', [])
    const requestType = columns.find((c) => c.key === 'requestType')
    expect(requestType).toBeDefined()
    expect(requestType.default).toBe(false)
    expect(requestType.name).toBe('request_type')
    expect(requestType.modules).toEqual(['request'])
  })

  it.each(['problem', 'change', 'release'])(
    'does not offer the requestType column in the %s module',
    (moduleName) => {
      const columns = getAvailableColumnsForTable(moduleName, [])
      expect(columns.find((c) => c.key === 'requestType')).toBeUndefined()
    }
  )
})

describe('getAvailableColumnsForTable — TFS-45428 achiever columns', () => {
  const keysFor = (moduleName) => getAvailableColumnsForTable(moduleName, []).map((c) => c.key)

  it.each(['request', 'problem', 'change', 'release'])(
    'offers the closedBy column in the %s module',
    (moduleName) => {
      expect(keysFor(moduleName)).toContain('closedBy')
    }
  )

  it.each(['request', 'problem'])('offers the resolvedBy column in the %s module', (moduleName) => {
    expect(keysFor(moduleName)).toContain('resolvedBy')
  })

  it.each(['change', 'release'])(
    'does not offer the resolvedBy column in the %s module, which has no Resolved status',
    (moduleName) => {
      expect(keysFor(moduleName)).not.toContain('resolvedBy')
    }
  )

  it('offers the firstResponseBy column in the request module alone', () => {
    expect(keysFor('request')).toContain('firstResponseBy')
    expect(keysFor('problem')).not.toContain('firstResponseBy')
    expect(keysFor('change')).not.toContain('firstResponseBy')
    expect(keysFor('release')).not.toContain('firstResponseBy')
  })
})

describe('getAvailableColumnsForTable — Improvement 45531 sortable columns', () => {
  const sortableKeysFor = (moduleName) =>
    getAvailableColumnsForTable(moduleName, [])
      .filter((c) => c.sortable)
      .map((c) => c.key)

  it.each([
    ['request', ['subject', 'dueBy', 'totalResolutionTime', 'ticketAge']],
    ['problem', ['subject', 'dueBy', 'knownError', 'ticketAge']],
    ['change', ['subject', 'dueBy', 'ticketAge']],
    ['release', ['subject', 'dueBy']],
  ])('marks the %s columns sortable', (moduleName, expectedKeys) => {
    expect(sortableKeysFor(moduleName)).toEqual(expect.arrayContaining(expectedKeys))
  })

  it('leaves columns without a server-side sort field unsortable', () => {
    expect(sortableKeysFor('request')).not.toContain('resolutionDueLevel')
  })
})

describe('getAvailableColumnsForTable — Improvement 6000 user field sorting', () => {
  const sortableKeysFor = (moduleName) =>
    getAvailableColumnsForTable(moduleName, [])
      .filter((c) => c.sortable)
      .map((c) => c.key)

  it.each([
    ['request', ['requesterId', 'technicianId', 'closedBy', 'resolvedBy', 'firstResponseBy']],
    ['problem', ['requesterId', 'technicianId', 'closedBy', 'resolvedBy']],
    [
      'change',
      [
        'requesterId',
        'technicianId',
        'closedBy',
        'changeImplementor',
        'changeManager',
        'changeReviewer',
      ],
    ],
    [
      'release',
      [
        'requesterId',
        'technicianId',
        'closedBy',
        'releaseEngineer',
        'releaseManager',
        'qaManager',
        'releaseReviewer',
      ],
    ],
  ])('marks the %s user system columns sortable', (moduleName, expectedKeys) => {
    expect(sortableKeysFor(moduleName)).toEqual(expect.arrayContaining(expectedKeys))
  })

  it('keeps user custom field columns unsortable', () => {
    const columns = getAvailableColumnsForTable('request', [
      { id: 501, title: 'Approver', inputType: 'requester', type: 'requester' },
    ])
    expect(columns.find((c) => c.key === '501').sortable).toBeFalsy()
  })
})
