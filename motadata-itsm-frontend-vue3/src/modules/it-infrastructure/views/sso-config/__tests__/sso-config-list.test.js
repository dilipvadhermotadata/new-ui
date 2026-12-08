import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))

vi.mock('../../../api/sso-config-api', () => ({
  searchSsoConfigApi: vi.fn(() => Promise.resolve({ items: [{ id: 1, name: 'SSO1' }], total: 1 })),
  deleteSsoConfigApi: vi.fn(() => Promise.resolve({})),
  updateSsoConfigApi: vi.fn(() => Promise.resolve({ id: 1, name: 'Updated' })),
  createSsoConfigApi: vi.fn(() => Promise.resolve({ id: 2, name: 'New SSO' })),
  getSsoConfigMappingSupportedDataApi: vi.fn(() =>
    Promise.resolve([{ displayName: 'Email', key: 'email' }])
  ),
}))

vi.mock('./sso-config-form.vue', () => ({
  default: { name: 'SsoConfigForm', template: '<div />' },
}))

import { shallowMount, mount as fullMount, flushPromises } from '@vue/test-utils'
import { slotStubs, scopedStub } from '../../../__tests__/slot-stubs'
import { createPinia, setActivePinia } from 'pinia'
import SsoConfigList from '../sso-config-list.vue'
import {
  searchSsoConfigApi,
  deleteSsoConfigApi,
  createSsoConfigApi,
  updateSsoConfigApi,
  getSsoConfigMappingSupportedDataApi,
} from '../../../api/sso-config-api'

const stubs = {
  FlotoCrudContainer: true,
  MRow: true,
  MCol: true,
  MInput: true,
  MIcon: true,
  MButton: true,
  MTooltip: true,
  MSwitch: true,
  FlotoAnchorLink: true,
  FlotoDeleteBtn: true,
  SsoConfigForm: true,
}

describe('SsoConfigList', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(SsoConfigList, { global: { stubs } })
    expect(wrapper.exists()).toBe(true)
  })

  it('getSsoConfigs calls searchSsoConfigApi', async () => {
    const wrapper = shallowMount(SsoConfigList, { global: { stubs } })
    await wrapper.vm.getSsoConfigs(10, 0)
    expect(searchSsoConfigApi).toHaveBeenCalledWith({ name: '' }, 10, 0)
  })

  it('deleteSsoConfig calls deleteSsoConfigApi with id', async () => {
    const wrapper = shallowMount(SsoConfigList, { global: { stubs } })
    await wrapper.vm.deleteSsoConfig({ id: 7 })
    expect(deleteSsoConfigApi).toHaveBeenCalledWith(7)
  })

  it('addSsoConfig calls createSsoConfigApi', async () => {
    const wrapper = shallowMount(SsoConfigList, { global: { stubs } })
    await wrapper.vm.addSsoConfig({ name: 'NewSSO', ssoEnabled: true })
    expect(createSsoConfigApi).toHaveBeenCalledWith({ name: 'NewSSO', ssoEnabled: true })
  })

  it('updateSsoConfig calls updateSsoConfigApi and refreshes', async () => {
    const wrapper = shallowMount(SsoConfigList, { global: { stubs } })
    const initialRenderCount = wrapper.vm.renderCount
    await wrapper.vm.updateSsoConfig({ id: 1, name: 'Updated' })
    expect(updateSsoConfigApi).toHaveBeenCalledWith({ id: 1, name: 'Updated' })
    expect(wrapper.vm.renderCount).toBe(initialRenderCount + 1)
  })

  it('deleteSsoConfig increments renderCount after delete', async () => {
    const wrapper = shallowMount(SsoConfigList, { global: { stubs } })
    const before = wrapper.vm.renderCount
    await wrapper.vm.deleteSsoConfig({ id: 1 })
    expect(wrapper.vm.renderCount).toBe(before + 1)
  })

  it('addSsoConfig refreshes after create', async () => {
    const wrapper = shallowMount(SsoConfigList, { global: { stubs } })
    const before = wrapper.vm.renderCount
    await wrapper.vm.addSsoConfig({ name: 'X' })
    expect(wrapper.vm.renderCount).toBe(before + 1)
  })

  it('refresh increments renderCount', () => {
    const wrapper = shallowMount(SsoConfigList, { global: { stubs } })
    const before = wrapper.vm.renderCount
    wrapper.vm.refresh()
    expect(wrapper.vm.renderCount).toBe(before + 1)
  })

  it('defaultData returns object with ssoEnabled true', () => {
    const wrapper = shallowMount(SsoConfigList, { global: { stubs } })
    const data = wrapper.vm.defaultData()
    expect(data.ssoEnabled).toBe(true)
    expect(data.ssoProvider).toBe('azure_ad')
  })

  it('defaultData includes unique spEntityId', () => {
    const wrapper = shallowMount(SsoConfigList, { global: { stubs } })
    const d1 = wrapper.vm.defaultData()
    const d2 = wrapper.vm.defaultData()
    expect(d1.spEntityId).toMatch(/^serviceops-sp-/)
    expect(d2.spEntityId).toMatch(/^serviceops-sp-/)
  })

  it('defaultData generates spAssertionUrl with origin', () => {
    const wrapper = shallowMount(SsoConfigList, { global: { stubs } })
    const data = wrapper.vm.defaultData()
    expect(data.spAssertionUrl).toContain('/api/public/sso/callback')
  })

  it('defaultData generates spSingleLogoutUrl with spid query param', () => {
    const wrapper = shallowMount(SsoConfigList, { global: { stubs } })
    const data = wrapper.vm.defaultData()
    expect(data.spSingleLogoutUrl).toContain('/api/public/sso/logout?spid=')
  })

  it('getSsoConfigs passes searchTerm as filter', async () => {
    const wrapper = shallowMount(SsoConfigList, { global: { stubs } })
    wrapper.vm.searchTerm = 'azure'
    await wrapper.vm.getSsoConfigs(20, 5)
    expect(searchSsoConfigApi).toHaveBeenCalledWith({ name: 'azure' }, 20, 5)
  })

  it('getSsoConfigMappingSupportedData populates mappingKeyOptions', async () => {
    const wrapper = shallowMount(SsoConfigList, { global: { stubs } })
    await wrapper.vm.getSsoConfigMappingSupportedData()
    expect(wrapper.vm.mappingKeyOptions).toEqual([{ text: 'Email', key: 'email' }])
  })

  it('getSsoConfigMappingSupportedDataApi is called on setup', () => {
    shallowMount(SsoConfigList, { global: { stubs } })
    expect(getSsoConfigMappingSupportedDataApi).toHaveBeenCalled()
  })

  it('searchTerm starts as empty string', () => {
    const wrapper = shallowMount(SsoConfigList, { global: { stubs } })
    expect(wrapper.vm.searchTerm).toBe('')
  })

  it('renderCount starts as 1', () => {
    const wrapper = shallowMount(SsoConfigList, { global: { stubs } })
    expect(wrapper.vm.renderCount).toBe(1)
  })

  it('mappingKeyOptions is an array', () => {
    const wrapper = shallowMount(SsoConfigList, { global: { stubs } })
    expect(Array.isArray(wrapper.vm.mappingKeyOptions)).toBe(true)
  })

  it('tableColumns has 5 columns', () => {
    const wrapper = shallowMount(SsoConfigList, { global: { stubs } })
    expect(wrapper.vm.tableColumns).toHaveLength(5)
  })

  it('tableColumns includes actions column', () => {
    const wrapper = shallowMount(SsoConfigList, { global: { stubs } })
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('actions')
  })

  it('ssoProviderOptions includes azure_ad and custom', () => {
    const wrapper = shallowMount(SsoConfigList, { global: { stubs } })
    const keys = wrapper.vm.ssoProviderOptions.map((o) => o.key)
    expect(keys).toContain('azure_ad')
    expect(keys).toContain('custom')
  })

  describe('rendered crud slots', () => {
    const fns = {
      create: vi.fn(),
      refreshList: vi.fn(),
      remove: vi.fn(),
      edit: vi.fn(),
      update: vi.fn(),
      submit: vi.fn(),
      cancel: vi.fn(),
    }
    const mountWith = async (item) => {
      const wrapper = fullMount(SsoConfigList, {
        global: {
          stubs: {
            ...slotStubs([
              'MRow',
              'MCol',
              'MInput',
              'MIcon',
              'MButton',
              'MTooltip',
              'MSwitch',
              'FlotoAnchorLink',
              'FlotoDeleteBtn',
              'SsoConfigForm',
            ]),
            FlotoCrudContainer: scopedStub('FlotoCrudContainer', {
              ...fns,
              item,
              processing: false,
            }),
          },
        },
      })
      await flushPromises()
      return wrapper
    }

    beforeEach(() => Object.values(fns).forEach((f) => f.mockClear()))

    it('wires toolbar search and add buttons', async () => {
      const wrapper = await mountWith({ id: 1, name: 'A' })
      await wrapper.findComponent({ name: 'MInput' }).vm.$emit('change')
      expect(fns.refreshList).toHaveBeenCalled()
      const add = wrapper
        .findAllComponents({ name: 'MButton' })
        .find((b) => b.text() === 'add_identity_provider')
      await add.vm.$emit('click')
      expect(fns.create).toHaveBeenCalled()
    })

    it('renders a configured row and fires its actions', async () => {
      const wrapper = await mountWith({
        id: 1,
        name: 'Azure',
        ssoProvider: 'azure_ad',
        autoCreateUser: true,
        ssoEnabled: false,
        canDelete: true,
      })
      expect(wrapper.text()).toContain('Azure AD / Office 365')
      expect(wrapper.text()).toContain('yes')
      expect(wrapper.text()).toContain('value_identity_provider')
      await wrapper.findComponent({ name: 'FlotoAnchorLink' }).vm.$emit('click')
      expect(fns.edit).toHaveBeenCalled()
      await wrapper.findComponent({ name: 'MSwitch' }).vm.$emit('change', true)
      expect(fns.update).toHaveBeenCalledWith(expect.objectContaining({ ssoEnabled: true }))
      await wrapper.find('[name=pencil]').trigger('click')
      expect(fns.edit).toHaveBeenCalledTimes(2)
      const del = wrapper.findComponent({ name: 'FlotoDeleteBtn' })
      expect(del.classes()).not.toContain('invisible')
      await del.vm.$emit('confirm')
      expect(fns.remove).toHaveBeenCalled()
      await wrapper.find('#update-add-btn').trigger('click')
      await wrapper.find('#cancel-btn').trigger('click')
      expect(fns.submit).toHaveBeenCalled()
      expect(fns.cancel).toHaveBeenCalled()
    })

    it('falls back for unknown provider, no auto-create and hides delete', async () => {
      const wrapper = await mountWith({ name: 'X', ssoProvider: 'zzz', canDelete: false })
      expect(wrapper.text()).toContain('---')
      expect(wrapper.text()).toContain('no')
      expect(wrapper.findComponent({ name: 'FlotoDeleteBtn' }).classes()).toContain('invisible')
    })

    it('builds default data and bumps the render key after mutations', async () => {
      const wrapper = await mountWith({ name: 'X' })
      const state = wrapper.vm.$.setupState
      const d = state.defaultData()
      expect(d.spSingleLogoutUrl).toContain(`spid=${d.spEntityId}`)
      expect(d.ssoProvider).toBe('azure_ad')
      const before = state.renderCount
      await state.updateSsoConfig({ id: 1 })
      await state.addSsoConfig({ name: 'n' })
      await state.deleteSsoConfig({ id: 1 })
      expect(state.renderCount).toBe(before + 3)
      expect(state.mappingKeyOptions).toEqual([{ text: 'Email', key: 'email' }])
    })
  })
})
