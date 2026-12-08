import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

// Three thin pickers whose only untested code is the pair of inline relays in
// their template: nothing ever emits `change` / `update:modelValue` at them,
// so the parent never sees the value the user picked.

const getProxyServerConfigApi = vi.hoisted(() => vi.fn())
const getResponseTemplatesApi = vi.hoisted(() => vi.fn())
const getWarrantySyncSearchApi = vi.hoisted(() => vi.fn())

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@modules/patch-management/patch-management-api', () => ({ getProxyServerConfigApi }))
vi.mock('@/modules/response-template/response-template-api', () => ({ getResponseTemplatesApi }))
vi.mock('@/modules/asset-management/api/warranty-sync-api', () => ({ getWarrantySyncSearchApi }))

import ProxyServerPicker from '../proxy-server-picker.vue'
import ResponseTemplatePicker from '../response-template-picker.vue'
import WarrantySyncPicker from '../warranty-sync-picker.vue'

const FlotoDropdownPicker = {
  name: 'FlotoDropdownPicker',
  props: {
    modelValue: null,
    options: null,
    asInput: Boolean,
    searchable: Boolean,
    unassignedValue: null,
  },
  emits: ['change', 'update:modelValue'],
  template: '<div class="dropdown" />',
}

const st = (w) => w.vm.$.setupState

const mountPicker = async (Comp, props = {}) => {
  const w = shallowMount(Comp, { props, global: { stubs: { FlotoDropdownPicker } } })
  await flushPromises()
  return w
}
const picker = (w) => w.findComponent(FlotoDropdownPicker)

beforeEach(() => {
  vi.clearAllMocks()
  getProxyServerConfigApi.mockResolvedValue({ items: [] })
  getResponseTemplatesApi.mockResolvedValue({ items: [] })
  getWarrantySyncSearchApi.mockResolvedValue({ items: [] })
})

describe('ProxyServerPicker', () => {
  it('offers the configured proxy servers by name', async () => {
    getProxyServerConfigApi.mockResolvedValue({ items: [{ id: 4, name: 'Edge' }] })
    const w = await mountPicker(ProxyServerPicker)
    expect(st(w).options).toEqual([{ id: 4, name: 'Edge', text: 'Edge', key: 4 }])
  })

  it('asks only for manually configured servers by default', async () => {
    await mountPicker(ProxyServerPicker)
    expect(getProxyServerConfigApi).toHaveBeenCalledWith({ types: ['configure_manually'] })
  })

  it('asks for the types the caller wants', async () => {
    await mountPicker(ProxyServerPicker, { types: ['auto_detect'] })
    expect(getProxyServerConfigApi).toHaveBeenCalledWith({ types: ['auto_detect'] })
  })

  it('offers nothing when none are configured', async () => {
    expect(st(await mountPicker(ProxyServerPicker)).options).toEqual([])
  })

  it('relays the chosen server to the parent', async () => {
    const w = await mountPicker(ProxyServerPicker)
    await picker(w).vm.$emit('update:modelValue', 4)
    expect(w.emitted('update:modelValue')[0]).toEqual([4])
  })

  it('relays a change to the parent', async () => {
    const w = await mountPicker(ProxyServerPicker)
    await picker(w).vm.$emit('change', 4)
    expect(w.emitted('change')[0]).toEqual([4])
  })

  it('relays a cleared value', async () => {
    const w = await mountPicker(ProxyServerPicker)
    await picker(w).vm.$emit('update:modelValue', undefined)
    expect(w.emitted('update:modelValue')[0]).toEqual([undefined])
  })

  it('forwards the value it was given', async () => {
    const w = await mountPicker(ProxyServerPicker, { modelValue: 4 })
    expect(picker(w).props('modelValue')).toBe(4)
  })

  it('hides disabled servers from the menu', async () => {
    getProxyServerConfigApi.mockResolvedValue({
      items: [
        { id: 4, name: 'Edge', enabled: true },
        { id: 5, name: 'Off', enabled: false },
      ],
    })
    const w = await mountPicker(ProxyServerPicker)
    const [enabled, disabled] = st(w).options
    expect(enabled.archived).toBeUndefined()
    expect(disabled).toMatchObject({ key: 5, text: 'Off', archived: true })
  })

  it('still hands a saved disabled server to the dropdown so its name resolves', async () => {
    getProxyServerConfigApi.mockResolvedValue({
      items: [{ id: 5, name: 'Off', enabled: false }],
    })
    const w = await mountPicker(ProxyServerPicker, { modelValue: 5 })
    expect(picker(w).props('options')).toEqual([expect.objectContaining({ key: 5, text: 'Off' })])
  })
})

describe('ResponseTemplatePicker', () => {
  it('offers the enabled templates by name', async () => {
    getResponseTemplatesApi.mockResolvedValue({ items: [{ id: 7, name: 'Ack' }] })
    const w = await mountPicker(ResponseTemplatePicker, { moduleName: 'request' })
    expect(st(w).options).toEqual([{ id: 7, name: 'Ack', text: 'Ack', key: 7 }])
    expect(getResponseTemplatesApi).toHaveBeenCalledWith({ enabled: true }, undefined, undefined)
  })

  it('offers nothing when the load fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    getResponseTemplatesApi.mockRejectedValue(new Error('boom'))
    const w = await mountPicker(ResponseTemplatePicker, { moduleName: 'request' })
    expect(st(w).options).toEqual([])
  })

  it('pages when the caller asks for a page', async () => {
    const w = await mountPicker(ResponseTemplatePicker, { moduleName: 'request' })
    await st(w).getResponseTemplates(10, 20)
    expect(getResponseTemplatesApi).toHaveBeenLastCalledWith({ enabled: true }, 10, 20)
  })

  it('relays the chosen template to the parent', async () => {
    const w = await mountPicker(ResponseTemplatePicker, { moduleName: 'request' })
    await picker(w).vm.$emit('update:modelValue', 7)
    expect(w.emitted('update:modelValue')[0]).toEqual([7])
  })

  it('relays a change to the parent', async () => {
    const w = await mountPicker(ResponseTemplatePicker, { moduleName: 'request' })
    await picker(w).vm.$emit('change', 7)
    expect(w.emitted('change')[0]).toEqual([7])
  })
})

describe('WarrantySyncPicker', () => {
  it('relays the chosen integration to the parent', async () => {
    const w = await mountPicker(WarrantySyncPicker)
    await picker(w).vm.$emit('update:modelValue', 3)
    expect(w.emitted('update:modelValue')[0]).toEqual([3])
  })

  it('relays a change to the parent', async () => {
    const w = await mountPicker(WarrantySyncPicker)
    await picker(w).vm.$emit('change', 3)
    expect(w.emitted('change')[0]).toEqual([3])
  })

  it('forwards the value it was given', async () => {
    const w = await mountPicker(WarrantySyncPicker, { modelValue: 3 })
    expect(picker(w).props('modelValue')).toBe(3)
  })
})
