import { describe, it, expect, vi, beforeEach } from 'vitest'

const getAssetGroupsApi = vi.fn()
const initTechnicians = vi.fn()
const technicianOptions = { value: [] }

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (key) => key,
  getRootPluaralTranslator: () => (key) => key,
}))
vi.mock('@/state/category/api', () => ({ getCategoriesApi: vi.fn() }))
vi.mock('@/state/department/api', () => ({ fetchDepartmentsApi: vi.fn() }))
vi.mock('@/state/location/api', () => ({ getLocationsApi: vi.fn() }))
vi.mock('@/modules/asset-management/api/asset-group-api', () => ({ getAssetGroupsApi }))
vi.mock('@utils/file-download', () => ({ buildExportBlob: vi.fn() }))
vi.mock('@/state/technician/helpers', () => ({
  useTechnicianMethods: () => ({ initTechnicians }),
  useTechnicianComputed: () => ({ technicianOptions }),
}))

const { buildExportBlob } = await import('@utils/file-download')
const { buildAssetGroupExportRows, exportFormatOptions, exportBlobFn } =
  await import('../export-rows')

describe('buildAssetGroupExportRows', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    technicianOptions.value = [
      { id: 5, name: 'Asha', email: 'asha@x.com', userLogOnName: 'asha' },
      { id: 9, name: 'Ravi', email: null, userLogOnName: 'ravi' },
    ]
  })

  it('pages until every group is collected and resolves owners to email or logon name', async () => {
    getAssetGroupsApi
      .mockResolvedValueOnce({
        items: [
          { name: 'G1', owner: 5, assetGroupEmails: ['a@x.com', 'b@x.com'], description: 'd1' },
        ],
        total: 2,
      })
      .mockResolvedValueOnce({
        items: [{ name: 'G2', owner: 9, assetGroupEmails: null, description: 'd2' }],
        total: 2,
      })

    const rows = await buildAssetGroupExportRows('asset')

    expect(getAssetGroupsApi).toHaveBeenCalledTimes(2)
    expect(getAssetGroupsApi.mock.calls[1][3]).toBe(1) // offset advanced
    expect(initTechnicians).toHaveBeenCalled()
    expect(rows).toEqual([
      ['name', 'owner', 'email', 'description'],
      ['G1', 'asha@x.com', 'a@x.com, b@x.com', 'd1'],
      ['G2', 'ravi', '', 'd2'],
    ])
  })

  it('falls back to the display name when the owner has neither email nor logon name', async () => {
    technicianOptions.value = [{ id: 0, name: 'Unassigned', email: null }]
    getAssetGroupsApi.mockResolvedValueOnce({
      items: [{ name: 'G1', owner: 0, description: 'd' }],
      total: 1,
    })

    const rows = await buildAssetGroupExportRows('asset')
    expect(rows[1]).toEqual(['G1', 'Unassigned', '', 'd'])
  })

  it('stops instead of looping forever when a page comes back empty', async () => {
    getAssetGroupsApi.mockResolvedValue({ items: [], total: 50 })

    const rows = await buildAssetGroupExportRows('asset')

    expect(getAssetGroupsApi).toHaveBeenCalledTimes(1)
    expect(rows).toHaveLength(1)
  })

  it('leaves owner blank rather than crashing on an unknown id', async () => {
    getAssetGroupsApi.mockResolvedValueOnce({
      items: [{ name: 'G1', owner: 404, description: 'd' }],
      total: 1,
    })

    const rows = await buildAssetGroupExportRows('asset')
    expect(rows[1]).toEqual(['G1', '', '', 'd'])
  })
})

describe('exportFormatOptions', () => {
  it('offers csv and excel only - ECM_001 ships no pdf or word', () => {
    expect(exportFormatOptions().map((o) => o.value)).toEqual(['csv', 'excel'])
  })
})

describe('exportBlobFn', () => {
  beforeEach(() => vi.clearAllMocks())

  it('awaits the row builder, then builds a blob in the chosen format', async () => {
    const rows = [['Department (L1)'], ['Support']]
    const downloadFn = exportBlobFn(() => Promise.resolve(rows))

    await downloadFn({ exportFormat: 'excel' })

    expect(buildExportBlob).toHaveBeenCalledWith(rows, 'excel')
  })

  it('accepts a synchronous row builder too', async () => {
    await exportBlobFn(() => [['a']])({ exportFormat: 'csv' })
    expect(buildExportBlob).toHaveBeenCalledWith([['a']], 'csv')
  })

  it('does not build rows until the user actually submits', () => {
    const rowsFn = vi.fn()
    exportBlobFn(rowsFn)
    expect(rowsFn).not.toHaveBeenCalled()
  })
})
