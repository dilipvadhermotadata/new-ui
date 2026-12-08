import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))

vi.mock('@/components/data-picker/sso-config-picker.vue', () => ({
  default: { name: 'SsoConfigPicker', template: '<div />' },
}))

vi.mock('@/modules/it-infrastructure/helpers/option-map.js', () => ({
  ssoProviderOption: vi.fn(() => [
    { text: 'Azure AD', key: 'azure_ad' },
    { text: 'Google Workspace', key: 'google_workspace' },
  ]),
}))

vi.mock('../../../api/user-import-api', () => ({
  searchSsoUserImportConfigurationsApi: vi.fn(() =>
    Promise.resolve({ items: [{ id: 1, name: 'Import1' }], total: 1 })
  ),
  deleteSsoUserImportConfigurationsApi: vi.fn(() => Promise.resolve({ id: 1 })),
  updateSsoUserImportConfigurationsApi: vi.fn(() => Promise.resolve({ id: 1 })),
  createSsoUserImportConfigurationsApi: vi.fn(() => Promise.resolve({ id: 2 })),
  getImportUserApi: vi.fn(() => Promise.resolve({})),
  testSsoUserImportConfigurationApi: vi.fn(() => Promise.resolve({})),
  toggleSsoUserImportConfigurationsApi: vi.fn(() => Promise.resolve({})),
}))

vi.mock('../../../components/user-import-config/user-import-config-form.vue', () => ({
  default: { name: 'UserImportConfigForm', template: '<div />' },
}))

vi.mock('../../../components/user-import-config/user-import-schedule-tab.vue', () => ({
  default: { name: 'UserImportScheduleForm', template: '<div />' },
}))

vi.mock('../../../components/import-ldap-user-btn.vue', () => ({
  default: { name: 'ImportLdapUser', template: '<div />' },
}))

vi.mock('../../../components/user-import-config/user-import-history-drawer.vue', () => ({
  default: { name: 'UserImportHistoryDrawer', template: '<div />' },
}))

vi.mock('@/components/data-picker/proxy-server-picker.vue', () => ({
  default: { name: 'ProxyServerPicker', template: '<div />' },
}))

vi.mock('lodash/isEqual', () => ({
  default: vi.fn((a, b) => JSON.stringify(a) === JSON.stringify(b)),
}))

import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import SsoUserImportList from '../sso-user-import-list.vue'
import {
  searchSsoUserImportConfigurationsApi,
  deleteSsoUserImportConfigurationsApi,
  createSsoUserImportConfigurationsApi,
  getImportUserApi,
  testSsoUserImportConfigurationApi,
  toggleSsoUserImportConfigurationsApi,
} from '../../../api/user-import-api'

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
  SsoConfigPicker: true,
  ProxyServerPicker: true,
  UserImportConfigForm: true,
  UserImportScheduleForm: true,
  ImportLdapUser: true,
  UserImportHistoryDrawer: true,
}

function mountComponent() {
  return shallowMount(SsoUserImportList, { global: { stubs } })
}

describe('SsoUserImportList', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  describe('rendering', () => {
    it('renders without errors', () => {
      const wrapper = mountComponent()
      expect(wrapper.exists()).toBe(true)
    })

    it('component name is SsoUserImportList', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.$options.name).toBe('SsoUserImportList')
    })
  })

  describe('tableColumns', () => {
    it('has all expected column keys', () => {
      const wrapper = mountComponent()
      const keys = wrapper.vm.tableColumns.map((c) => c.key)
      expect(keys).toContain('name')
      expect(keys).toContain('ssoProvider')
      expect(keys).toContain('ssoConfigId')
      expect(keys).toContain('frequency')
      expect(keys).toContain('proxyConfigId')
      expect(keys).toContain('executionStatus')
      expect(keys).toContain('enabled')
      expect(keys).toContain('actions')
    })

    it('has 8 columns total', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.tableColumns).toHaveLength(8)
    })

    it('actions column has width 180px', () => {
      const wrapper = mountComponent()
      const actionsCol = wrapper.vm.tableColumns.find((c) => c.key === 'actions')
      expect(actionsCol.width).toBe('180px')
    })
  })

  describe('initial state', () => {
    it('searchTerm starts as empty string', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.searchTerm).toBe('')
    })

    it('isSchedulerEditing starts as false', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.isSchedulerEditing).toBe(false)
    })

    it('testProcessing starts as false', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.testProcessing).toBe(false)
    })

    it('processing starts as false', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.processing).toBe(false)
    })

    it('defaultData starts as empty object', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.defaultData).toEqual({})
    })
  })

  describe('canTestConnection', () => {
    it('returns true when clientId and clientSecret match defaultData', () => {
      const wrapper = mountComponent()
      wrapper.vm.defaultData = { clientId: 'cid', clientSecret: 'csec' }
      const result = wrapper.vm.canTestConnection({ clientId: 'cid', clientSecret: 'csec' })
      expect(result).toBe(true)
    })

    it('returns false when clientId differs from defaultData', () => {
      const wrapper = mountComponent()
      wrapper.vm.defaultData = { clientId: 'oldId', clientSecret: 'csec' }
      const result = wrapper.vm.canTestConnection({ clientId: 'newId', clientSecret: 'csec' })
      expect(result).toBe(false)
    })

    it('returns false when clientSecret differs from defaultData', () => {
      const wrapper = mountComponent()
      wrapper.vm.defaultData = { clientId: 'cid', clientSecret: 'oldSecret' }
      const result = wrapper.vm.canTestConnection({ clientId: 'cid', clientSecret: 'newSecret' })
      expect(result).toBe(false)
    })

    it('returns false when both clientId and clientSecret differ', () => {
      const wrapper = mountComponent()
      wrapper.vm.defaultData = { clientId: 'oldId', clientSecret: 'oldSecret' }
      const result = wrapper.vm.canTestConnection({ clientId: 'newId', clientSecret: 'newSecret' })
      expect(result).toBe(false)
    })

    it('returns true when defaultData is empty and item has no credentials', () => {
      const wrapper = mountComponent()
      wrapper.vm.defaultData = {}
      const result = wrapper.vm.canTestConnection({})
      expect(result).toBe(true)
    })
  })

  describe('updateDefaultData', () => {
    it('updates defaultData ref with provided data', () => {
      const wrapper = mountComponent()
      wrapper.vm.updateDefaultData({ clientId: 'abc', clientSecret: 'xyz' })
      expect(wrapper.vm.defaultData).toEqual({ clientId: 'abc', clientSecret: 'xyz' })
    })

    it('replaces existing defaultData completely', () => {
      const wrapper = mountComponent()
      wrapper.vm.defaultData = { clientId: 'old' }
      wrapper.vm.updateDefaultData({ clientId: 'new', clientSecret: 'sec' })
      expect(wrapper.vm.defaultData).toEqual({ clientId: 'new', clientSecret: 'sec' })
    })
  })

  describe('getSsoUserImports', () => {
    it('calls searchSsoUserImportConfigurationsApi with empty name when searchTerm is empty', async () => {
      const wrapper = mountComponent()
      await wrapper.vm.getSsoUserImports(10, 0)
      expect(searchSsoUserImportConfigurationsApi).toHaveBeenCalledWith({ name: '' }, 10, 0)
    })

    it('calls searchSsoUserImportConfigurationsApi with current searchTerm', async () => {
      const wrapper = mountComponent()
      wrapper.vm.searchTerm = 'myQuery'
      await wrapper.vm.getSsoUserImports(20, 5)
      expect(searchSsoUserImportConfigurationsApi).toHaveBeenCalledWith({ name: 'myQuery' }, 20, 5)
    })

    it('returns the API response', async () => {
      const wrapper = mountComponent()
      const result = await wrapper.vm.getSsoUserImports(10, 0)
      expect(result).toEqual({ items: [{ id: 1, name: 'Import1' }], total: 1 })
    })

    it('passes correct limit and offset to API', async () => {
      const wrapper = mountComponent()
      await wrapper.vm.getSsoUserImports(50, 100)
      expect(searchSsoUserImportConfigurationsApi).toHaveBeenCalledWith({ name: '' }, 50, 100)
    })
  })

  describe('deleteSsoUserImport', () => {
    it('calls deleteSsoUserImportConfigurationsApi with the correct id', async () => {
      const wrapper = mountComponent()
      await wrapper.vm.deleteSsoUserImport({ id: 42 })
      expect(deleteSsoUserImportConfigurationsApi).toHaveBeenCalledWith(42)
    })

    it('returns the API response data', async () => {
      const wrapper = mountComponent()
      const result = await wrapper.vm.deleteSsoUserImport({ id: 1 })
      expect(result).toEqual({ id: 1 })
    })

    it('calls deleteSsoUserImportConfigurationsApi exactly once', async () => {
      const wrapper = mountComponent()
      await wrapper.vm.deleteSsoUserImport({ id: 7 })
      expect(deleteSsoUserImportConfigurationsApi).toHaveBeenCalledTimes(1)
    })
  })

  describe('addSsoUserImport', () => {
    it('calls createSsoUserImportConfigurationsApi for non-google provider', async () => {
      const wrapper = mountComponent()
      await wrapper.vm.addSsoUserImport({ name: 'Import', ssoProvider: 'azure_ad' })
      expect(createSsoUserImportConfigurationsApi).toHaveBeenCalledWith({
        name: 'Import',
        ssoProvider: 'azure_ad',
      })
    })

    it('sets processing to true when called', () => {
      const wrapper = mountComponent()
      wrapper.vm.addSsoUserImport({ name: 'Import', ssoProvider: 'azure_ad' })
      expect(wrapper.vm.processing).toBe(true)
    })

    it('resets processing to false after successful creation (non-google)', async () => {
      const wrapper = mountComponent()
      await wrapper.vm.addSsoUserImport({ name: 'Import', ssoProvider: 'azure_ad' })
      expect(wrapper.vm.processing).toBe(false)
    })

    it('returns API result for non-google provider', async () => {
      const wrapper = mountComponent()
      const result = await wrapper.vm.addSsoUserImport({ name: 'Test', ssoProvider: 'azure_ad' })
      expect(result).toEqual({ id: 2 })
    })

    it('calls createSsoUserImportConfigurationsApi once for non-google provider', async () => {
      const wrapper = mountComponent()
      await wrapper.vm.addSsoUserImport({ ssoProvider: 'okta' })
      expect(createSsoUserImportConfigurationsApi).toHaveBeenCalledTimes(1)
    })
  })

  describe('toggleSsoUserImport', () => {
    it('calls toggleSsoUserImportConfigurationsApi with correct id and disabled=false', async () => {
      const wrapper = mountComponent()
      wrapper.vm.ssoUserImportListRef = { refresh: vi.fn() }
      await wrapper.vm.toggleSsoUserImport(1, false)
      expect(toggleSsoUserImportConfigurationsApi).toHaveBeenCalledWith(1, false)
    })

    it('calls toggleSsoUserImportConfigurationsApi with enabled=true', async () => {
      const wrapper = mountComponent()
      wrapper.vm.ssoUserImportListRef = { refresh: vi.fn() }
      await wrapper.vm.toggleSsoUserImport(5, true)
      expect(toggleSsoUserImportConfigurationsApi).toHaveBeenCalledWith(5, true)
    })

    it('calls toggleSsoUserImportConfigurationsApi exactly once per call', async () => {
      const wrapper = mountComponent()
      wrapper.vm.ssoUserImportListRef = { refresh: vi.fn() }
      await wrapper.vm.toggleSsoUserImport(2, false)
      expect(toggleSsoUserImportConfigurationsApi).toHaveBeenCalledTimes(1)
    })
  })

  describe('testConnection', () => {
    it('calls testSsoUserImportConfigurationApi with ssoProvider and data', async () => {
      const wrapper = mountComponent()
      wrapper.vm.testConnection({ ssoProvider: 'azure_ad', id: 1 })
      await nextTick()
      expect(testSsoUserImportConfigurationApi).toHaveBeenCalledWith('azure_ad', {
        ssoProvider: 'azure_ad',
        id: 1,
      })
    })

    it('sets testProcessing to true immediately when called', () => {
      const wrapper = mountComponent()
      wrapper.vm.testConnection({ ssoProvider: 'azure_ad', id: 1 })
      expect(wrapper.vm.testProcessing).toBe(true)
    })

    it('resets testProcessing to false after API call finishes', async () => {
      const wrapper = mountComponent()
      wrapper.vm.testConnection({ ssoProvider: 'azure_ad', id: 1 })
      await nextTick()
      await new Promise((r) => setTimeout(r, 0))
      expect(wrapper.vm.testProcessing).toBe(false)
    })

    it('passes full data object to testSsoUserImportConfigurationApi', async () => {
      const wrapper = mountComponent()
      const item = { ssoProvider: 'okta', id: 9, name: 'OktaImport', clientId: 'c123' }
      wrapper.vm.testConnection(item)
      await nextTick()
      expect(testSsoUserImportConfigurationApi).toHaveBeenCalledWith('okta', item)
    })
  })

  describe('handleImportUser', () => {
    it('calls getImportUserApi with ssoProvider and id', async () => {
      const wrapper = mountComponent()
      wrapper.vm.ssoUserImportListRef = { refresh: vi.fn() }
      await wrapper.vm.handleImportUser('azure_ad', 10)
      expect(getImportUserApi).toHaveBeenCalledWith('azure_ad', 10)
    })

    it('calls getImportUserApi exactly once', async () => {
      const wrapper = mountComponent()
      wrapper.vm.ssoUserImportListRef = { refresh: vi.fn() }
      await wrapper.vm.handleImportUser('okta', 3)
      expect(getImportUserApi).toHaveBeenCalledTimes(1)
    })
  })

  describe('handleEditScheduler', () => {
    it('sets isSchedulerEditing to true and calls editFn', () => {
      const wrapper = mountComponent()
      const editFn = vi.fn()
      wrapper.vm.handleEditScheduler(editFn)
      expect(wrapper.vm.isSchedulerEditing).toBe(true)
      expect(editFn).toHaveBeenCalled()
    })

    it('calls the editFn exactly once', () => {
      const wrapper = mountComponent()
      const editFn = vi.fn()
      wrapper.vm.handleEditScheduler(editFn)
      expect(editFn).toHaveBeenCalledTimes(1)
    })
  })

  describe('updateSsoUserImport', () => {
    it('calls update API for non-google provider with valid mapping fields', async () => {
      const { updateSsoUserImportConfigurationsApi } = await import('../../../api/user-import-api')
      const wrapper = mountComponent()
      wrapper.vm.userImportConfigFormRef = { isAllMappingFieldsValid: () => true }
      const result = await wrapper.vm.updateSsoUserImport({
        id: 1,
        ssoProvider: 'azure_ad',
      })
      expect(updateSsoUserImportConfigurationsApi).toHaveBeenCalled()
      expect(wrapper.vm.processing).toBe(false)
    })

    it('skips API and shows error when google provider has invalid mapping fields', async () => {
      const wrapper = mountComponent()
      const originalNotif = window.$errorNotification
      window.$errorNotification = vi.fn()
      wrapper.vm.userImportConfigFormRef = { isAllMappingFieldsValid: () => false }
      // mark canTestConnection to true so it goes to else branch
      wrapper.vm.defaultData = { clientId: 'c', clientSecret: 's' }
      const result = wrapper.vm.updateSsoUserImport({
        ssoProvider: 'google_workspace',
        clientId: 'c',
        clientSecret: 's',
      })
      expect(window.$errorNotification).toHaveBeenCalled()
      expect(result).toBeUndefined()
      window.$errorNotification = originalNotif
    })

    it('error notification path when google provider scheduler editing false and not able to test', () => {
      const wrapper = mountComponent()
      const originalNotif = window.$errorNotification
      window.$errorNotification = vi.fn()
      wrapper.vm.userImportConfigFormRef = { isAllMappingFieldsValid: () => false }
      // canTestConnection returns false since defaultData has different values
      wrapper.vm.defaultData = { clientId: 'x', clientSecret: 'y' }
      const result = wrapper.vm.updateSsoUserImport({
        ssoProvider: 'google_workspace',
        clientId: 'c',
        clientSecret: 's',
      })
      expect(window.$errorNotification).toHaveBeenCalled()
      expect(result).toBeUndefined()
      window.$errorNotification = originalNotif
    })
  })

  describe('addSsoUserImport google path', () => {
    it('begins google_workspace flow by opening oauth window', async () => {
      const wrapper = mountComponent()
      const originalOpen = window.open
      // The OAuth popup writes the code to storage. Assigning over getItem is a no-op on
      // jsdom's real Storage (it stores a key), so getCode() would poll forever.
      window.open = vi.fn(() => {
        localStorage.setItem('app:oauth.code', 'oauth-code-123')
        return { close: vi.fn() }
      })
      const result = await wrapper.vm.addSsoUserImport({
        ssoProvider: 'google_workspace',
        clientId: 'cid',
      })
      expect(window.open).toHaveBeenCalled()
      expect(result).toEqual({ id: 2 })
      window.open = originalOpen
    })
  })

  describe('updateSsoUserImport google path with valid mapping and different credentials', () => {
    it('opens oauth window and resolves with updated data', async () => {
      const wrapper = mountComponent()
      const originalOpen = window.open
      // The OAuth popup writes the code to storage. Assigning over getItem is a no-op on
      // jsdom's real Storage (it stores a key), so getCode() would poll forever.
      window.open = vi.fn(() => {
        localStorage.setItem('app:oauth.code', 'oauth-code-xyz')
        return { close: vi.fn() }
      })
      wrapper.vm.userImportConfigFormRef = { isAllMappingFieldsValid: () => true }
      wrapper.vm.defaultData = { clientId: 'old', clientSecret: 'old' }
      const result = await wrapper.vm.updateSsoUserImport({
        ssoProvider: 'google_workspace',
        clientId: 'newCid',
        clientSecret: 'newCsec',
      })
      expect(window.open).toHaveBeenCalled()
      expect(result).toBeDefined()
      window.open = originalOpen
    })
  })

  describe('refresh', () => {
    it('calls refresh on ssoUserImportListRef when set', () => {
      const wrapper = mountComponent()
      const refreshSpy = vi.fn()
      wrapper.vm.ssoUserImportListRef = { refresh: refreshSpy }
      wrapper.vm.refresh()
      expect(refreshSpy).toHaveBeenCalled()
    })
  })

  describe('ssoProviderOptions', () => {
    it('exposes ssoProviderOptions array', () => {
      const wrapper = mountComponent()
      expect(Array.isArray(wrapper.vm.ssoProviderOptions)).toBe(true)
    })
  })

  describe('frequency column', () => {
    function mountWithRow(rowItem) {
      const FlotoCrudContainer = {
        template: '<div><slot name="frequency" :item="rowItem" /></div>',
        data: () => ({ rowItem }),
      }
      return shallowMount(SsoUserImportList, {
        global: { stubs: { ...stubs, FlotoCrudContainer } },
      })
    }

    it.each([
      ['interval', 'hourly'],
      ['daily', 'daily'],
      [undefined, 'not_scheduled'],
    ])('frequency %s renders %s', (frequency, label) => {
      const wrapper = mountWithRow({ id: 1, frequency })
      expect(wrapper.find('td').text()).toBe(label)
    })
  })
})
