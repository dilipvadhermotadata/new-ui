import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock(
  '../../../../api/usb-configuration-api.js',
  () => ({
    getUsbConfigurationApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
    deleteUsbConfigurationApi: vi.fn(() => Promise.resolve({})),
    updateUsbConfigurationApi: vi.fn(() => Promise.resolve({})),
    getUsbConfigurationSupportedDataApi: vi.fn(() => Promise.resolve({})),
  }),
  { virtual: true }
)
vi.mock('@/constants', () => ({
  default: { ASSET_CONFIGURATION: 'asset_configuration', USB_CONFIGURATION: 'usb_configuration' },
}))

import UsbConfigurationSelectionList from '../../../../components/asset-configuration/usb-configuration/usb-configuration-selection-list.vue'

describe('UsbConfigurationSelectionList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(UsbConfigurationSelectionList, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('defaults searchable to false', () => {
    const wrapper = shallowMount(UsbConfigurationSelectionList, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('searchable')).toBe(false)
  })

  it('accepts selectable prop', () => {
    const wrapper = shallowMount(UsbConfigurationSelectionList, {
      props: { selectable: true },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('selectable')).toBe(true)
  })

  it('accepts excludedIds prop', () => {
    const wrapper = shallowMount(UsbConfigurationSelectionList, {
      props: { excludedIds: [1, 2] },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('excludedIds')).toEqual([1, 2])
  })

  it('exposes refresh method', () => {
    const wrapper = shallowMount(UsbConfigurationSelectionList, {
      global: { plugins: [createPinia()] },
    })
    expect(typeof wrapper.vm.refresh).toBe('function')
  })
})

import { mount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'
import {
  getUsbConfigurationApi,
  deleteUsbConfigurationApi,
  updateUsbConfigurationApi,
  getUsbConfigurationSupportedDataApi,
} from '../../../../api/usb-configuration-api.js'

describe('UsbConfigurationSelectionList slots and handlers', () => {
  const item = {
    id: 3,
    name: 'cfg',
    usbConfigType: 'block',
    platform: 'windows',
    configApplicableOn: 'all',
    usbConfigAction: 'allow',
    description: 'd',
  }
  const remove = vi.fn()
  const refreshList = vi.fn()
  const Crud = {
    name: 'FlotoCrudContainer',
    props: ['fetchFn', 'deleteFn', 'updateFn'],
    methods: { refresh: vi.fn() },
    render() {
      const s = this.$slots
      return h('div', [
        s['add-controls']?.({ refreshList }),
        ...[
          'name',
          'usbConfigType',
          'configApplicableOn',
          'platform',
          'usbConfigAction',
          'description',
          'actions',
        ].map((k) => s[k]?.({ item, remove })),
        s.default?.({ a: 1 }),
      ])
    },
  }
  const mountIt = (props = {}) =>
    mount(UsbConfigurationSelectionList, {
      props,
      slots: { default: '<i class="dflt" />' },
      global: {
        stubs: {
          FlotoCrudContainer: Crud,
          UsbConfigurationTypePicker: true,
          FlotoSearchBar: true,
          FlotoDeleteBtn: true,
        },
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    getUsbConfigurationSupportedDataApi.mockResolvedValue({ windows: ['block', 'allow'] })
  })

  it('renders cells with values and default slot', async () => {
    const w = mountIt()
    await flushPromises()
    const text = w.text()
    expect(text).toContain('cfg')
    expect(text).toContain('windows')
    expect(w.find('.dflt').exists()).toBe(true)
    expect(w.findComponent({ name: 'UsbConfigurationTypePicker' }).props('options')).toEqual([
      { text: 'block', key: 'block' },
      { text: 'allow', key: 'allow' },
    ])
  })

  it('getUsbConfigTypeOptions falls back to empty for unknown platform', async () => {
    getUsbConfigurationSupportedDataApi.mockResolvedValue(null)
    const w = mountIt()
    await flushPromises()
    expect(w.vm.$.setupState.getUsbConfigTypeOptions('linux')).toEqual([])
  })

  it('renders --- placeholders for empty fields', () => {
    Object.assign(item, { name: '', description: '' })
    const w = mountIt()
    expect(w.text()).toContain('---')
    Object.assign(item, { name: 'cfg', description: 'd' })
  })

  it('searchable renders search bar and applies criteria', () => {
    const w = mountIt({ searchable: true })
    w.findComponent({ name: 'FlotoSearchBar' }).vm.$emit('change', { quals: [1] })
    expect(refreshList).toHaveBeenCalled()
    expect(w.vm.$.setupState.searchCriterias).toEqual({ quals: [1] })
  })

  it('fetch passes excludedIds and criteria', async () => {
    const w = mountIt({ excludedIds: [1] })
    await w.findComponent(Crud).props('fetchFn')(10, 0)
    expect(getUsbConfigurationApi).toHaveBeenCalledWith({ excludedIds: [1] }, { quals: [] }, 10, 0)
  })

  it('fetch without excludedIds sends empty filters', async () => {
    const w = mountIt()
    await w.findComponent(Crud).props('fetchFn')(5, 1)
    expect(getUsbConfigurationApi).toHaveBeenCalledWith({}, { quals: [] }, 5, 1)
  })

  it('delete and update delegate to api', async () => {
    const w = mountIt()
    const crud = w.findComponent(Crud)
    await crud.props('deleteFn')({ id: 7 })
    await crud.props('updateFn')({ id: 7, name: 'x' })
    expect(deleteUsbConfigurationApi).toHaveBeenCalledWith(7)
    expect(updateUsbConfigurationApi).toHaveBeenCalledWith({ id: 7, name: 'x' })
  })

  it('delete button confirm triggers remove, selection-change re-emitted', () => {
    const w = mountIt({ disabled: true })
    const del = w.findComponent({ name: 'FlotoDeleteBtn' })
    del.vm.$emit('confirm')
    expect(remove).toHaveBeenCalled()
    w.findComponent(Crud).vm.$emit('selection-change', [1])
    expect(w.emitted('selection-change')[0][0]).toEqual([1])
  })

  it('refresh delegates to list', () => {
    const w = mountIt()
    const spy = vi.fn()
    w.vm.$.setupState.list = { refresh: spy }
    w.vm.refresh()
    expect(spy).toHaveBeenCalled()
  })
})
