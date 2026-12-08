import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

// Three config-backed pickers whose bundled suites only smoke-test them: the
// load, the option shaping and the filters are all unreached.

const getProxyServerConfigApi = vi.hoisted(() => vi.fn().mockResolvedValue({ items: [] }))
const getResponseTemplatesApi = vi.hoisted(() => vi.fn().mockResolvedValue({ items: [] }))
const getWarrantySyncSearchApi = vi.hoisted(() => vi.fn().mockResolvedValue({ items: [] }))

vi.mock('@modules/patch-management/patch-management-api', () => ({ getProxyServerConfigApi }))
vi.mock('@/modules/response-template/response-template-api', () => ({ getResponseTemplatesApi }))
vi.mock('@/modules/asset-management/api/warranty-sync-api', () => ({ getWarrantySyncSearchApi }))
vi.mock('@constants', () => ({
  default: { ASSET_HARDWARE: 'asset_hardware', CMDB: 'cmdb' },
}))

import ProxyServerPicker from '../proxy-server-picker.vue'
import ResponseTemplatePicker from '../response-template-picker.vue'
import WarrantySyncPicker from '../warranty-sync-picker.vue'

const st = (w) => w.vm.$.setupState

const mountAsync = async (Comp, props = {}) => {
  const w = shallowMount(Comp, { props })
  await flushPromises()
  return w
}

beforeEach(() => {
  vi.clearAllMocks()
  getProxyServerConfigApi.mockResolvedValue({ items: [] })
  getResponseTemplatesApi.mockResolvedValue({ items: [] })
  getWarrantySyncSearchApi.mockResolvedValue({ items: [] })
})

describe('ProxyServerPicker', () => {
  it('shapes each server into a picker option', async () => {
    getProxyServerConfigApi.mockResolvedValue({ items: [{ id: 1, name: 'Primary' }] })
    const w = await mountAsync(ProxyServerPicker)
    expect(st(w).options[0]).toMatchObject({ id: 1, key: 1, text: 'Primary' })
  })

  it('keeps the other server fields alongside the option keys', async () => {
    getProxyServerConfigApi.mockResolvedValue({ items: [{ id: 1, name: 'P', host: 'h' }] })
    const w = await mountAsync(ProxyServerPicker)
    expect(st(w).options[0].host).toBe('h')
  })

  it('asks only for manually configured servers by default', async () => {
    await mountAsync(ProxyServerPicker)
    expect(getProxyServerConfigApi).toHaveBeenCalledWith({ types: ['configure_manually'] })
  })

  it('honours a caller-supplied type filter', async () => {
    await mountAsync(ProxyServerPicker, { types: ['auto'] })
    expect(getProxyServerConfigApi).toHaveBeenCalledWith({ types: ['auto'] })
  })

  it('offers nothing when the config is empty', async () => {
    expect(st(await mountAsync(ProxyServerPicker)).options).toEqual([])
  })

  it('offers every configured server', async () => {
    getProxyServerConfigApi.mockResolvedValue({ items: [{ id: 1 }, { id: 2 }] })
    expect(st(await mountAsync(ProxyServerPicker)).options).toHaveLength(2)
  })
})

describe('ResponseTemplatePicker', () => {
  it('shapes each template into a picker option', async () => {
    getResponseTemplatesApi.mockResolvedValue({ items: [{ id: 4, name: 'Greeting' }] })
    const w = await mountAsync(ResponseTemplatePicker, { moduleName: 'request' })
    expect(st(w).options[0]).toMatchObject({ id: 4, key: 4, text: 'Greeting' })
  })

  // Disabled templates must never be offered, or an agent could insert one.
  it('asks only for enabled templates', async () => {
    await mountAsync(ResponseTemplatePicker, { moduleName: 'request' })
    expect(getResponseTemplatesApi).toHaveBeenCalledWith({ enabled: true }, undefined, undefined)
  })

  it('pages the request when limits are given', async () => {
    const w = await mountAsync(ResponseTemplatePicker, { moduleName: 'request' })
    await st(w).getResponseTemplates(25, 50)
    expect(getResponseTemplatesApi).toHaveBeenLastCalledWith({ enabled: true }, 25, 50)
  })

  it('degrades to an empty list when the load fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    getResponseTemplatesApi.mockRejectedValue(new Error('boom'))
    const w = await mountAsync(ResponseTemplatePicker, { moduleName: 'request' })
    expect(st(w).options).toEqual([])
  })

  it('offers nothing when there are no templates', async () => {
    const w = await mountAsync(ResponseTemplatePicker, { moduleName: 'request' })
    expect(st(w).options).toEqual([])
  })
})

describe('WarrantySyncPicker — loading', () => {
  it('shapes each sync config into a picker option', async () => {
    getWarrantySyncSearchApi.mockResolvedValue({ items: [{ id: 7, name: 'Dell' }] })
    const w = await mountAsync(WarrantySyncPicker)
    expect(st(w).options[0]).toMatchObject({ id: 7, key: 7, text: 'Dell' })
  })

  it('prefers an explicit text over the name', async () => {
    getWarrantySyncSearchApi.mockResolvedValue({
      items: [{ id: 7, name: 'Dell', text: 'Dell API' }],
    })
    const w = await mountAsync(WarrantySyncPicker)
    expect(st(w).options[0].text).toBe('Dell API')
  })

  it('covers both hardware and CIs when no module is named', async () => {
    await mountAsync(WarrantySyncPicker)
    expect(getWarrantySyncSearchApi).toHaveBeenCalledWith({
      syncFor: ['asset_hardware', 'cmdb'],
    })
  })

  // "asset" is the generic module name; warranty sync only applies to hardware.
  it('narrows a generic asset module to hardware', async () => {
    await mountAsync(WarrantySyncPicker, { moduleName: 'asset' })
    expect(getWarrantySyncSearchApi).toHaveBeenCalledWith({ syncFor: ['asset_hardware'] })
  })

  it('scopes to any other named module directly', async () => {
    await mountAsync(WarrantySyncPicker, { moduleName: 'cmdb' })
    expect(getWarrantySyncSearchApi).toHaveBeenCalledWith({ syncFor: ['cmdb'] })
  })

  it('offers every config by default', async () => {
    getWarrantySyncSearchApi.mockResolvedValue({
      items: [
        { id: 1, enabled: true },
        { id: 2, enabled: false },
      ],
    })
    expect(st(await mountAsync(WarrantySyncPicker)).options).toHaveLength(2)
  })

  it('offers only enabled configs when asked', async () => {
    getWarrantySyncSearchApi.mockResolvedValue({
      items: [
        { id: 1, enabled: true },
        { id: 2, enabled: false },
      ],
    })
    const w = await mountAsync(WarrantySyncPicker, { onlyEnabledAllowed: true })
    expect(st(w).options.map((o) => o.id)).toEqual([1])
  })
})

describe('WarrantySyncPicker — mandatory default', () => {
  it('selects the primary config when one is required', async () => {
    getWarrantySyncSearchApi.mockResolvedValue({
      items: [
        { id: 1, primary: false },
        { id: 2, primary: true },
      ],
    })
    const w = await mountAsync(WarrantySyncPicker, { mandatory: true })
    expect(w.emitted('change').at(-1)).toEqual([2])
  })

  it('selects nothing when no config is marked primary', async () => {
    getWarrantySyncSearchApi.mockResolvedValue({ items: [{ id: 1, primary: false }] })
    const w = await mountAsync(WarrantySyncPicker, { mandatory: true })
    expect(w.emitted('change')).toBeUndefined()
  })

  it('leaves an existing value alone', async () => {
    getWarrantySyncSearchApi.mockResolvedValue({ items: [{ id: 2, primary: true }] })
    const w = await mountAsync(WarrantySyncPicker, { mandatory: true, modelValue: 1 })
    expect(w.emitted('change')).toBeUndefined()
  })

  it('selects nothing when a default is not required', async () => {
    getWarrantySyncSearchApi.mockResolvedValue({ items: [{ id: 2, primary: true }] })
    const w = await mountAsync(WarrantySyncPicker)
    expect(w.emitted('change')).toBeUndefined()
  })

  // The mount-time call runs before the fetch resolves, so the watcher is what
  // actually applies the default once options arrive.
  it('applies the default once the configs arrive', async () => {
    getWarrantySyncSearchApi.mockResolvedValue({ items: [{ id: 2, primary: true }] })
    const w = await mountAsync(WarrantySyncPicker, { mandatory: true })
    expect(w.emitted('change')).toHaveLength(1)
  })
})
