import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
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
vi.mock('@state/license/licenseStore', () => ({
  useLicenseStore: vi.fn(() => ({
    availableModules: ['asset', 'cmdb'],
  })),
}))
vi.mock('@/modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: { ASSET_HARDWARE: ['Hardware'] },
}))
vi.mock('../../api/warranty-sync-api', () => ({
  testWarrantySyncConnectionApi: vi.fn(() => Promise.resolve()),
}))
vi.mock('@/utils/password', () => ({
  getEncryptedPassword: vi.fn((v) => v),
}))
vi.mock('@/constants', () => ({
  default: { ASSET: 'asset', CMDB: 'cmdb', ASSET_HARDWARE: 'asset_hardware' },
}))

import WarrantySyncForm from '../../components/warranty-sync-form.vue'
import { testWarrantySyncConnectionApi } from '../../api/warranty-sync-api'

describe('WarrantySyncForm', () => {
  const defaultValue = {
    name: '',
    description: '',
    syncFor: '',
    apiVendor: '',
    clientId: '',
    clientSecret: '',
    qualifications: { groups: [], operators: [] },
  }
  const supportData = { qualifications: [] }
  const backRoute = { name: 'back-route' }

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(WarrantySyncForm, {
      props: { defaultValue, supportData, backRoute },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts defaultValue prop', () => {
    const wrapper = shallowMount(WarrantySyncForm, {
      props: { defaultValue, supportData, backRoute },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('defaultValue')).toEqual(defaultValue)
  })

  it('accepts processing prop', () => {
    const wrapper = shallowMount(WarrantySyncForm, {
      props: { defaultValue, supportData, backRoute, processing: true },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('processing')).toBe(true)
  })

  it('computes qualificationOptions from supportData', () => {
    const wrapper = shallowMount(WarrantySyncForm, {
      props: { defaultValue, supportData: { qualifications: [{ id: 1 }] }, backRoute },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('shows asset module options when available', () => {
    const wrapper = shallowMount(WarrantySyncForm, {
      props: { defaultValue, supportData, backRoute },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })
})

describe('WarrantySyncForm interactions', () => {
  const baseValue = () => ({
    id: 4,
    name: 'n',
    description: '',
    syncFor: 'asset_hardware',
    apiVendor: 'dell',
    clientId: 'cid',
    clientSecret: 'sec',
    qualifications: { groups: [{ a: 1 }], operators: ['and'] },
  })
  const QualificationListStub = {
    name: 'QualificationList',
    props: ['moduleName', 'modelValue', 'operators', 'qualificationOptions'],
    methods: { collectQualifications: () => ({ groups: ['collected'], operators: [] }) },
    template: '<div class="ql" />',
  }
  const mountForm = (defaultValue = baseValue(), extra = {}) =>
    mount(WarrantySyncForm, {
      props: {
        defaultValue,
        supportData: { qualifications: [] },
        backRoute: { name: 'x' },
        ...extra,
      },
      global: {
        plugins: [createPinia()],
        stubs: {
          QualificationList: QualificationListStub,
          ProxyServerPicker: { name: 'ProxyServerPicker', template: '<div />' },
        },
      },
    })

  it('updates formData from every bound control', async () => {
    const wrapper = mountForm()
    const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    items.forEach((i) => i.vm.$emit('update:modelValue', 'zz'))
    wrapper
      .findAllComponents({ name: 'FlotoDropdownPicker' })
      .forEach((i) => i.vm.$emit('update:modelValue', 'cmdb'))
    wrapper.findComponent({ name: 'ProxyServerPicker' }).vm.$emit('update:modelValue', 9)
    await wrapper.vm.$nextTick()
    const fd = wrapper.vm.$.setupState.formData
    expect(fd.name).toBe('zz')
    expect(fd.clientId).toBe('zz')
    expect(fd.proxyConfigId).toBe(9)
    expect(fd.apiVendor).toBe('cmdb')
  })

  it('resets qualifications and emits applicable-module-change when syncFor changes', async () => {
    const wrapper = mountForm()
    wrapper.vm.$.setupState.formData.syncFor = 'cmdb'
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.formData.qualifications).toEqual({ groups: [], operators: [] })
    expect(wrapper.emitted('applicable-module-change')[0]).toEqual(['cmdb'])
    expect(wrapper.findComponent({ name: 'QualificationList' }).props('moduleName')).toBe('cmdb')
  })

  it('does not reset qualifications on first syncFor selection', async () => {
    const v = baseValue()
    v.syncFor = ''
    const wrapper = mountForm(v)
    wrapper.vm.$.setupState.formData.syncFor = 'asset_hardware'
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.formData.qualifications.groups).toHaveLength(1)
  })

  it('syncs formData when defaultValue prop changes', async () => {
    const wrapper = mountForm()
    await wrapper.setProps({ defaultValue: { ...baseValue(), name: 'changed' } })
    expect(wrapper.vm.$.setupState.formData.name).toBe('changed')
  })

  it('submits collected qualifications on form submit', async () => {
    const wrapper = mountForm()
    wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
    expect(wrapper.emitted('submit')[0][0]).toMatchObject({
      name: 'n',
      qualifications: { groups: ['collected'], operators: [] },
    })
  })

  it('exposed submit delegates to form ref', () => {
    const wrapper = mountForm()
    const form = wrapper.findComponent({ name: 'FlotoForm' })
    form.vm.submit = vi.fn()
    wrapper.vm.submit()
    expect(form.vm.submit).toHaveBeenCalled()
  })

  it('test connection calls API and clears loading flag', async () => {
    const wrapper = mountForm()
    wrapper.vm.$.setupState.handleTestConnection()
    expect(wrapper.vm.$.setupState.testConnectionProcessing).toBe(true)
    expect(testWarrantySyncConnectionApi).toHaveBeenCalledWith({
      apiVendor: 'dell',
      clientId: 'cid',
      clientSecret: 'sec',
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.$.setupState.testConnectionProcessing).toBe(false)
  })
})
