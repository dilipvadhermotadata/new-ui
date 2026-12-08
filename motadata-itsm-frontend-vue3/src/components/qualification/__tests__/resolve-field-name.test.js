import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({ default: { post: vi.fn() } }))
vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: (quals) => ({ type: 'FlatQualificationRest', quals }),
  buildRelationalQualificationStructure: (key, operator, value) => ({ key, operator, value }),
}))

const fetchForm = vi.fn()
vi.mock('@/state/form/helpers', () => ({ useFormMethods: () => ({ fetchForm }) }))
const getFormApi = vi.fn()
vi.mock('@modules/form/form-api', () => ({ getFormApi: (...args) => getFormApi(...args) }))

import api from '@api'

// The pending batches and name cache are module-level, so each test gets a fresh module.
let resolveFieldName
beforeEach(async () => {
  vi.resetModules()
  api.post.mockReset()
  fetchForm.mockReset().mockResolvedValue({ id: 5 })
  getFormApi.mockReset().mockResolvedValue({ id: 8 })
  ;({ resolveFieldName } = await import('../resolve-field-name'))
})

const removedFields = {
  objectList: [
    { id: 318, name: 'testcustom field' },
    { id: 322, displayName: 'Shown', name: 'internal' },
  ],
}

describe('resolveFieldName', () => {
  it("queries the form's removed fields filtered by the requested id", async () => {
    api.post.mockResolvedValue(removedFields)
    await expect(resolveFieldName('request', '318')).resolves.toBe('testcustom field')
    const [url, body, config] = api.post.mock.calls[0]
    expect(fetchForm).toHaveBeenCalledWith('request')
    expect(url).toBe('/5/field/search/byqual')
    expect(body.qualDetails.quals).toEqual([
      { key: 'removed', operator: 'equal', value: true },
      { key: 'id', operator: 'in', value: [318] },
    ])
    expect(config).toMatchObject({ params: { offset: 0, size: 1 }, loader: false, notify: false })
  })

  it('prefers displayName over name', async () => {
    api.post.mockResolvedValue(removedFields)
    await expect(resolveFieldName('request', 322)).resolves.toBe('Shown')
  })

  it('resolves undefined for an id not among the removed fields', async () => {
    api.post.mockResolvedValue(removedFields)
    await expect(resolveFieldName('request', 999)).resolves.toBeUndefined()
  })

  it('resolves undefined without a module name and makes no request', async () => {
    await expect(resolveFieldName(undefined, 318)).resolves.toBeUndefined()
    expect(fetchForm).not.toHaveBeenCalled()
    expect(api.post).not.toHaveBeenCalled()
  })

  it("resolves undefined when the module's form is unavailable", async () => {
    fetchForm.mockResolvedValue(null)
    await expect(resolveFieldName('request', 318)).resolves.toBeUndefined()
    expect(api.post).not.toHaveBeenCalled()
  })

  it('batches ids requested in the same tick into one request', async () => {
    api.post.mockResolvedValue(removedFields)
    const names = await Promise.all([
      resolveFieldName('request', 318),
      resolveFieldName('request', 322),
      resolveFieldName('request', 318),
    ])
    expect(names).toEqual(['testcustom field', 'Shown', 'testcustom field'])
    expect(api.post).toHaveBeenCalledTimes(1)
    expect(api.post.mock.calls[0][1].qualDetails.quals[1].value).toEqual([318, 322])
  })

  it('sends one request per module within a batch', async () => {
    api.post.mockResolvedValue(removedFields)
    await Promise.all([resolveFieldName('request', 318), resolveFieldName('problem', 318)])
    expect(fetchForm.mock.calls).toEqual([['request'], ['problem']])
    expect(api.post).toHaveBeenCalledTimes(2)
  })

  it('serves a found name from the cache on later calls', async () => {
    api.post.mockResolvedValue(removedFields)
    await resolveFieldName('request', 318)
    await expect(resolveFieldName('request', '318')).resolves.toBe('testcustom field')
    expect(api.post).toHaveBeenCalledTimes(1)
  })

  it('searches again for an id that was not found', async () => {
    api.post.mockResolvedValue({ objectList: [] })
    await resolveFieldName('request', 999)
    await resolveFieldName('request', 999)
    expect(api.post).toHaveBeenCalledTimes(2)
  })

  it('caches names per module', async () => {
    api.post.mockResolvedValue(removedFields)
    await resolveFieldName('request', 318)
    await resolveFieldName('problem', 318)
    expect(api.post).toHaveBeenCalledTimes(2)
  })

  it('resolves undefined on failure and retries on the next call', async () => {
    api.post.mockRejectedValueOnce(new Error('500')).mockResolvedValueOnce(removedFields)
    await expect(resolveFieldName('request', 318)).resolves.toBeUndefined()
    await expect(resolveFieldName('request', 318)).resolves.toBe('testcustom field')
    expect(api.post).toHaveBeenCalledTimes(2)
  })

  it.each(['cmdb', 'asset_hardware', 'asset_software', 'asset_non_it', 'asset_consumable'])(
    'looks up %s fields on the asset form',
    async (moduleName) => {
      api.post.mockResolvedValue({ objectList: [{ id: 340, name: 'CI field' }] })
      await expect(resolveFieldName(moduleName, 340)).resolves.toBe('CI field')
      expect(fetchForm).toHaveBeenCalledWith('asset')
    }
  )

  it('shares one asset-form request between cmdb and asset rows', async () => {
    api.post.mockResolvedValue({ objectList: [] })
    await Promise.all([resolveFieldName('cmdb', 340), resolveFieldName('asset', 338)])
    expect(api.post).toHaveBeenCalledTimes(1)
    expect(api.post.mock.calls[0][1].qualDetails.quals[1].value).toEqual([340, 338])
  })

  describe('service catalog', () => {
    const idsSent = (call) => api.post.mock.calls[call][1].qualDetails.quals[1].value

    it('looks up request-form fields without an item id', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 345, name: 'Req field' }] })
      await expect(resolveFieldName('service_catalog', 345)).resolves.toBe('Req field')
      expect(fetchForm).toHaveBeenCalledWith('request')
      expect(getFormApi).not.toHaveBeenCalled()
    })

    it("searches the item's form for ids the request form lacks, prefixing their names", async () => {
      api.post
        .mockResolvedValueOnce({ objectList: [{ id: 345, name: 'Req field' }] })
        .mockResolvedValueOnce({ objectList: [{ id: 84, name: 'Laptop Specifications' }] })
      const names = await Promise.all([
        resolveFieldName('service_catalog', 345, 3),
        resolveFieldName('service_catalog', 84, 3),
      ])
      expect(names).toEqual(['Req field', 'SR - Laptop Specifications'])
      expect(getFormApi).toHaveBeenCalledWith('service_catalog', '3')
      expect(api.post.mock.calls.map((c) => c[0])).toEqual([
        '/5/field/search/byqual',
        '/8/field/search/byqual',
      ])
      expect(idsSent(0)).toEqual([345, 84])
      expect(idsSent(1)).toEqual([84])
    })

    it("skips the item's form when the request form has every id", async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 345, name: 'Req field' }] })
      await resolveFieldName('service_catalog', 345, 3)
      expect(getFormApi).not.toHaveBeenCalled()
      expect(api.post).toHaveBeenCalledTimes(1)
    })

    it("loads an item's form once per batch", async () => {
      api.post.mockResolvedValue({ objectList: [] })
      await Promise.all([
        resolveFieldName('service_catalog', 84, 3),
        resolveFieldName('service_catalog', 85, 3),
      ])
      expect(getFormApi).toHaveBeenCalledTimes(1)
    })

    it('ignores parentId for other modules', async () => {
      api.post.mockResolvedValue({ objectList: [] })
      await resolveFieldName('request', 345, 3)
      expect(getFormApi).not.toHaveBeenCalled()
    })

    it("keeps request-form names when the item's form fails to load", async () => {
      getFormApi.mockRejectedValueOnce(new Error('500'))
      api.post.mockResolvedValue({ objectList: [{ id: 345, name: 'Req field' }] })
      const names = await Promise.all([
        resolveFieldName('service_catalog', 345, 3),
        resolveFieldName('service_catalog', 84, 3),
      ])
      expect(names).toEqual(['Req field', undefined])
    })

    it("resolves undefined when the item's form fails to load, and loads it again next call", async () => {
      getFormApi.mockRejectedValueOnce(new Error('500'))
      api.post
        .mockResolvedValueOnce({ objectList: [] })
        .mockResolvedValueOnce({ objectList: [] })
        .mockResolvedValueOnce({ objectList: [{ id: 84, name: 'Laptop Specifications' }] })
      await expect(resolveFieldName('service_catalog', 84, 3)).resolves.toBeUndefined()
      await expect(resolveFieldName('service_catalog', 84, 3)).resolves.toBe(
        'SR - Laptop Specifications'
      )
      expect(getFormApi).toHaveBeenCalledTimes(2)
    })
  })

  it('retries when fetching the form fails', async () => {
    fetchForm.mockRejectedValueOnce(new Error('500'))
    api.post.mockResolvedValue(removedFields)
    await expect(resolveFieldName('request', 318)).resolves.toBeUndefined()
    await expect(resolveFieldName('request', 318)).resolves.toBe('testcustom field')
  })
})
