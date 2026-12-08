import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { reactive, nextTick, h } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
const shared = vi.hoisted(() => ({ route: null, prefs: null }))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => shared.route || { params: {}, query: {}, meta: {}, name: 'test-route' },
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('@/state/preference/helpers', async () => {
  const { ref } = await import('vue')
  shared.prefs = ref({ qrCodeSupport: false })
  return { usePreferenceComputed: vi.fn(() => ({ tenantPrefrences: shared.prefs })) }
})
vi.mock('@/modules/organization/components/asset-preferences-form.vue', () => ({
  default: { template: '<div />', name: 'AssetPrefrencesForm' },
}))
vi.mock('@/modules/asset-management/views/qr-code-label-template-list.vue', () => ({
  default: { template: '<div />', name: 'QRCodeLabelTemplateList' },
}))

import QRCode from '../../views/qrcode.vue'

describe('QRCode view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(QRCode, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes currentTab as qr_code_preference', () => {
    const wrapper = shallowMount(QRCode, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.currentTab).toBe('qr_code_preference')
  })

  it('tenantPrefrences.qrCodeSupport is accessible', () => {
    const wrapper = shallowMount(QRCode, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.tenantPrefrences).toBeDefined()
  })
})

describe('QRCode tabs', () => {
  const stubs = {
    AdminPage: {
      render() {
        return h('div', this.$slots.default?.())
      },
    },
    FlotoScrollView: {
      render() {
        return h('div', this.$slots.default?.())
      },
    },
    MTab: {
      name: 'MTab',
      props: ['activeKey'],
      emits: ['update:activeKey'],
      render() {
        return h('div', this.$slots.default?.())
      },
    },
    MTabPane: {
      name: 'MTabPane',
      render() {
        return h('section', this.$slots.default?.())
      },
    },
    AssetPrefrencesForm: {
      name: 'AssetPrefrencesForm',
      render() {
        return h('div', this.$slots['before-submit']?.({ preference: shared.preference }))
      },
    },
  }
  const mountIt = () => mount(QRCode, { global: { plugins: [createPinia()], stubs } })

  beforeEach(() => {
    shared.route = reactive({ params: {}, query: {}, meta: {} })
    shared.prefs.value = { qrCodeSupport: false }
    shared.preference = { qrCodeSupport: false }
  })

  it('renders the preference form by default and no label template tab without QR support', () => {
    const w = mountIt()
    expect(w.findComponent({ name: 'AssetPrefrencesForm' }).exists()).toBe(true)
    expect(w.findAllComponents({ name: 'MTabPane' })).toHaveLength(1)
    expect(w.text()).not.toContain('qr_code_field_configuration_note')
  })

  it('shows the configuration note only when preference has qrCodeSupport', () => {
    shared.preference = { qrCodeSupport: true }
    expect(mountIt().text()).toContain('note_text')
  })

  it('adds label template tab when tenant has QR support and renders it when active', async () => {
    shared.prefs.value = { qrCodeSupport: true }
    const w = mountIt()
    expect(w.findAllComponents({ name: 'MTabPane' })).toHaveLength(2)
    expect(w.findComponent({ name: 'QRCodeLabelTemplateList' }).exists()).toBe(false)
    w.findComponent({ name: 'MTab' }).vm.$emit('update:activeKey', 'label_template')
    await nextTick()
    expect(w.findComponent({ name: 'QRCodeLabelTemplateList' }).exists()).toBe(true)
    expect(w.findComponent({ name: 'AssetPrefrencesForm' }).exists()).toBe(false)
  })

  it('follows route tab query changes but ignores clearing it', async () => {
    shared.route.query.tab = 'label_template'
    const w = mountIt()
    expect(w.vm.currentTab).toBe('label_template')
    shared.route.query.tab = 'qr_code_preference'
    await nextTick()
    expect(w.vm.currentTab).toBe('qr_code_preference')
    shared.route.query.tab = undefined
    await nextTick()
    expect(w.vm.currentTab).toBe('qr_code_preference')
  })
})
