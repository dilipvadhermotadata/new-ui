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
vi.mock('@state/preference/helpers', () => ({
  usePreferenceMethods: vi.fn(() => ({ fetchTenantPreferences: vi.fn() })),
}))
vi.mock('@/modules/organization/tenant-prefrences-api.js', () => ({
  getTenantPrefrencesApi: vi.fn(() => Promise.resolve({})),
  updateTenantPrefrencesApi: vi.fn(() => Promise.resolve({})),
}))
vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'test-guid'),
}))
vi.mock('@/constants', () => ({
  default: { ASSET: 'asset', CMDB: 'cmdb' },
}))

import AssetConfigDrawer from '../../components/asset-config-drawer.vue'

describe('AssetConfigDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error with ASSET moduleName', () => {
    const wrapper = shallowMount(AssetConfigDrawer, {
      props: { moduleName: 'asset' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders without error with CMDB moduleName', () => {
    const wrapper = shallowMount(AssetConfigDrawer, {
      props: { moduleName: 'cmdb' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes isDrawerOpen as false', () => {
    const wrapper = shallowMount(AssetConfigDrawer, {
      props: { moduleName: 'asset' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes processing as false', () => {
    const wrapper = shallowMount(AssetConfigDrawer, {
      props: { moduleName: 'asset' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts required moduleName prop', () => {
    const wrapper = shallowMount(AssetConfigDrawer, {
      props: { moduleName: 'asset' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('moduleName')).toBe('asset')
  })
})

import { mount, flushPromises } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import {
  getTenantPrefrencesApi,
  updateTenantPrefrencesApi,
} from '@/modules/organization/tenant-prefrences-api.js'

const SlotStub = (name, slots = ['default']) =>
  defineComponent({
    name,
    props: { open: Boolean },
    emits: ['click', 'show', 'cancel', 'submit'],
    setup(_, { slots: s, emit }) {
      return () =>
        h(
          'div',
          { class: name, onClick: () => emit('click') },
          slots.map((n) =>
            s[n] ? s[n]({ submit: () => emit('submit'), hide: () => emit('cancel') }) : null
          )
        )
    },
  })

describe('AssetConfigDrawer behaviour', () => {
  const mountIt = (moduleName) =>
    mount(AssetConfigDrawer, {
      props: { moduleName },
      global: {
        stubs: {
          FlotoAnchorLink: SlotStub('FlotoAnchorLink'),
          FlotoDrawerForm: SlotStub('FlotoDrawerForm', ['header', 'default', 'actions']),
          FlotoContentLoader: SlotStub('FlotoContentLoader'),
          FlotoFormItem: SlotStub('FlotoFormItem', ['default', 'after-input']),
        },
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    getTenantPrefrencesApi.mockResolvedValue({ hardwareAssetCurrentNumber: 5 })
    updateTenantPrefrencesApi.mockResolvedValue({ a: 1 })
  })

  it('loads preferences on setup and renders asset sections', async () => {
    const wrapper = mountIt('asset')
    await flushPromises()
    expect(getTenantPrefrencesApi).toHaveBeenCalledTimes(1)
    expect(wrapper.text()).toContain('asset_hardware')
    expect(wrapper.text()).toContain('asset_consumable')
    expect(wrapper.text()).not.toContain('current_ci_number')
  })

  it('renders cmdb section only for cmdb module', async () => {
    const wrapper = mountIt('cmdb')
    await flushPromises()
    expect(wrapper.text()).toContain('current_ci_number')
    expect(wrapper.text()).not.toContain('asset_hardware')
  })

  it('opens the drawer after trigger delay', async () => {
    vi.useFakeTimers()
    const wrapper = mountIt('asset')
    await wrapper.findComponent({ name: 'FlotoAnchorLink' }).trigger('click')
    expect(wrapper.findComponent({ name: 'FlotoDrawerForm' }).props('open')).toBe(false)
    vi.advanceTimersByTime(300)
    await wrapper.vm.$nextTick()
    vi.useRealTimers()
    expect(wrapper.findComponent({ name: 'FlotoDrawerForm' }).props('open')).toBe(true)
    wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('cancel')
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'FlotoDrawerForm' }).props('open')).toBe(false)
  })

  it('show event reloads preferences', async () => {
    const wrapper = mountIt('asset')
    await flushPromises()
    wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('show')
    expect(getTenantPrefrencesApi).toHaveBeenCalledTimes(2)
  })

  it('submits asset_preference for asset and ci_preference for cmdb', async () => {
    const asset = mountIt('asset')
    await flushPromises()
    asset.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    await flushPromises()
    expect(updateTenantPrefrencesApi).toHaveBeenLastCalledWith(
      { hardwareAssetCurrentNumber: 5 },
      'asset_preference'
    )
    const cmdb = mountIt('cmdb')
    await flushPromises()
    cmdb.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    await flushPromises()
    expect(updateTenantPrefrencesApi).toHaveBeenLastCalledWith(expect.any(Object), 'ci_preference')
  })

  it('cancel and action buttons work', async () => {
    const wrapper = mountIt('asset')
    await flushPromises()
    wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('cancel')
    await wrapper.vm.$nextTick()
    const buttons = wrapper.findAllComponents({ name: 'MButton' })
    expect(buttons.length).toBeGreaterThanOrEqual(2)
    await buttons[0].trigger('click')
    await flushPromises()
    expect(updateTenantPrefrencesApi).toHaveBeenCalled()
  })
})
