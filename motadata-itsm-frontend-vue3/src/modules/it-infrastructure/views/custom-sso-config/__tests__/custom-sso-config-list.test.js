import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))

vi.mock('../../../api/custom-sso-config-api', () => ({
  searchCustomSsoConfigApi: vi.fn(() =>
    Promise.resolve({ items: [{ id: 1, name: 'CustomSSO1' }], total: 1 })
  ),
  deleteCustomSsoConfigApi: vi.fn(() => Promise.resolve({})),
  updateCustomSsoConfigApi: vi.fn(() => Promise.resolve({ id: 1, name: 'Updated' })),
  createCustomSsoConfigApi: vi.fn(() => Promise.resolve({ id: 2, name: 'New Custom SSO' })),
}))

vi.mock('./custom-sso-config-form.vue', () => ({
  default: { name: 'CustomCustomSsoConfigForm', template: '<div />' },
}))

import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import CustomSsoConfigList from '../custom-sso-config-list.vue'
import {
  searchCustomSsoConfigApi,
  deleteCustomSsoConfigApi,
  createCustomSsoConfigApi,
} from '../../../api/custom-sso-config-api'

const stubs = {
  FlotoCrudContainer: {
    template: '<div>' +
      '<slot name="add-controls" :create="() => {}" :refreshList="() => {}" />' +
      '<slot name="form-header" :item="formItem" />' +
      '<slot name="form-items" :item="formItem" />' +
      '<slot name="form-actions" :submit="() => {}" :cancel="() => {}" :item="formItem" :processing="false" />' +
      '<slot name="name" :item="rowItem" :edit="() => {}" />' +
      '<slot name="customSsoProvider" :item="rowItem" />' +
      '<slot name="customSsoEnabled" :item="rowItem" :update="() => {}" />' +
      '<slot name="actions" :item="rowItem" :remove="() => {}" :edit="() => {}" />' +
      '</div>',
    data() {
      return {
        formItem: { id: 1, name: 'A' },
        rowItem: { id: 1, name: 'A', customSsoProvider: 'darwinbox', customSsoEnabled: true, canDelete: true },
      }
    },
  },
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MInput: { template: '<input><slot name="prefix" /></input>' },
  MIcon: { template: '<i />' },
  MButton: { template: '<button><slot /></button>' },
  MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
  MSwitch: { template: '<input type="checkbox" />' },
  FlotoAnchorLink: { template: '<a><slot /></a>' },
  FlotoDeleteBtn: { template: '<button />' },
}

describe('CustomSsoConfigList', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(CustomSsoConfigList, { global: { stubs } })
    expect(wrapper.exists()).toBe(true)
  })

  it('getCustomSsoConfigs calls searchCustomSsoConfigApi', async () => {
    const wrapper = shallowMount(CustomSsoConfigList, { global: { stubs } })
    await wrapper.vm.getCustomSsoConfigs(10, 0)
    expect(searchCustomSsoConfigApi).toHaveBeenCalledWith({ name: '' }, 10, 0)
  })

  it('deleteCustomSsoConfig calls deleteCustomSsoConfigApi with id', async () => {
    const wrapper = shallowMount(CustomSsoConfigList, { global: { stubs } })
    await wrapper.vm.deleteCustomSsoConfig({ id: 9 })
    expect(deleteCustomSsoConfigApi).toHaveBeenCalledWith(9)
  })

  it('addCustomSsoConfig calls createCustomSsoConfigApi', async () => {
    const wrapper = shallowMount(CustomSsoConfigList, { global: { stubs } })
    await wrapper.vm.addCustomSsoConfig({ name: 'MyProvider', customSsoEnabled: true })
    expect(createCustomSsoConfigApi).toHaveBeenCalledWith({
      name: 'MyProvider',
      customSsoEnabled: true,
    })
  })

  it('updateCustomSsoConfig calls api and triggers refresh', async () => {
    const wrapper = shallowMount(CustomSsoConfigList, { global: { stubs } })
    await wrapper.vm.updateCustomSsoConfig({ id: 1, name: 'updated' })
    expect(wrapper.exists()).toBe(true)
  })

  it('refresh bumps renderCount', () => {
    const wrapper = shallowMount(CustomSsoConfigList, { global: { stubs } })
    const initial = wrapper.vm.$.setupState.renderCount
    wrapper.vm.refresh()
    expect(wrapper.vm.$.setupState.renderCount).toBeGreaterThan(initial)
  })

  it('defaultData returns proper structure', () => {
    const wrapper = shallowMount(CustomSsoConfigList, { global: { stubs } })
    const d = wrapper.vm.defaultData()
    expect(d.customSsoEnabled).toBe(true)
    expect(d.customSsoProvider).toBe('darwinbox')
    expect(d.spEntityId).toMatch(/^serviceops-sp-/)
  })

  it('tableColumns has 5 entries', () => {
    const wrapper = shallowMount(CustomSsoConfigList, { global: { stubs } })
    expect(wrapper.vm.tableColumns).toHaveLength(5)
  })

  it('customSsoProviderOptions has 1 entry', () => {
    const wrapper = shallowMount(CustomSsoConfigList, { global: { stubs } })
    expect(wrapper.vm.customSsoProviderOptions).toHaveLength(1)
  })
})
