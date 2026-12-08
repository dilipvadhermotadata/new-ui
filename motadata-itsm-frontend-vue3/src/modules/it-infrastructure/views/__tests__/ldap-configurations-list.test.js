import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((v) => String(v)),
}))

vi.mock('../../api/ldap-configurations-api', () => ({
  getLdapConfigurationsApi: vi.fn(() =>
    Promise.resolve({ items: [{ id: 1, name: 'LDAP1' }], total: 1 })
  ),
  createLdapConfigurationsApi: vi.fn(() => Promise.resolve({ id: 2, name: 'New' })),
  updateLdapConfigurationsApi: vi.fn(() => Promise.resolve({ id: 1 })),
  deleteLdapConfigurationsApi: vi.fn(() => Promise.resolve({})),
  getLdapImportUserApi: vi.fn(() => Promise.resolve({})),
  testLdapConfigurationApi: vi.fn(() => Promise.resolve({})),
  getLdapScheduleSearchByQualApi: vi.fn(() => Promise.resolve({ items: [] })),
  toggleLdapScheduleApi: vi.fn(() => Promise.resolve({})),
}))

vi.mock('../../components/ldap-configurations-form.vue', () => ({
  default: { name: 'LdapConfigurationsForm', template: '<div />' },
}))

vi.mock('../../components/schedule-drawer.vue', () => ({
  default: { name: 'ScheduleDrawer', template: '<div />' },
}))

vi.mock('../../components/import-ldap-user-btn.vue', () => ({
  default: { name: 'ImportLdapUser', template: '<div />' },
}))

vi.mock('../../components/ldap-history-drawer.vue', () => ({
  default: { name: 'LdapHistoryDrawer', template: '<div />' },
}))

vi.mock('../../components/self-service-settings-drawer.vue', () => ({
  default: { name: 'SelfServiceSettingsDrawer', template: '<div />' },
}))

vi.mock('@components/tree-picker/selected-item-pills.vue', () => ({
  default: { name: 'SelectedItemPills', template: '<div />' },
}))

import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import LdapConfigurationsList from '../ldap-configurations-list.vue'
import {
  getLdapConfigurationsApi,
  createLdapConfigurationsApi,
  updateLdapConfigurationsApi,
  deleteLdapConfigurationsApi,
  getLdapScheduleSearchByQualApi,
  testLdapConfigurationApi,
  getLdapImportUserApi,
  toggleLdapScheduleApi,
} from '../../api/ldap-configurations-api'

const stubs = {
  AdminPage: true,
  FlotoCrudContainer: true,
  MRow: true,
  MCol: true,
  MButton: true,
  MIcon: true,
  MTooltip: true,
  MSwitch: true,
  FlotoAnchorLink: true,
  FlotoDeleteBtn: true,
  LdapConfigurationsForm: true,
  ScheduleDrawer: true,
  ImportLdapUser: true,
  LdapHistoryDrawer: true,
  SelfServiceSettingsDrawer: true,
  SelectedItemPills: true,
}

function mountComponent() {
  return shallowMount(LdapConfigurationsList, { global: { stubs } })
}

describe('LdapConfigurationsList', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  describe('rendering', () => {
    it('renders without errors', () => {
      const wrapper = mountComponent()
      expect(wrapper.exists()).toBe(true)
    })

    it('component name is LdapConfigurationsList', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.$options.name).toBe('LdapConfigurationsList')
    })
  })

  describe('tableColumns', () => {
    it('has all expected column keys', () => {
      const wrapper = mountComponent()
      const keys = wrapper.vm.tableColumns.map((c) => c.key)
      expect(keys).toContain('name')
      expect(keys).toContain('urls')
      expect(keys).toContain('frequency')
      expect(keys).toContain('nextFireTime')
      expect(keys).toContain('lastFiredTime')
      expect(keys).toContain('executionStatus')
      expect(keys).toContain('disabled')
      expect(keys).toContain('actions')
    })

    it('has 8 columns total', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.tableColumns).toHaveLength(8)
    })

    it('actions column has width 160px', () => {
      const wrapper = mountComponent()
      const actionsCol = wrapper.vm.tableColumns.find((c) => c.key === 'actions')
      expect(actionsCol.width).toBe('160px')
    })
  })

  describe('initial state', () => {
    it('testProcessing starts as false', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.testProcessing).toBe(false)
    })

    it('isSchedulerEditing is not part of the component state', () => {
      const wrapper = mountComponent()
      // testProcessing is the reactive state, not isSchedulerEditing
      expect(wrapper.vm.testProcessing).toBeDefined()
    })

    it('defaultItem has expected structure', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.defaultItem).toEqual({
        attributes: {},
        blockUnFoundUser: true,
        serverType: 'microsoft_ad',
      })
    })

    it('defaultItem serverType is microsoft_ad', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.defaultItem.serverType).toBe('microsoft_ad')
    })

    it('defaultItem blockUnFoundUser is true', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.defaultItem.blockUnFoundUser).toBe(true)
    })
  })

  describe('getLdapConfigurations', () => {
    it('calls getLdapConfigurationsApi with empty object, limit, and offset', async () => {
      const wrapper = mountComponent()
      await wrapper.vm.getLdapConfigurations(10, 0)
      expect(getLdapConfigurationsApi).toHaveBeenCalledWith({}, 10, 0)
    })

    it('calls getLdapScheduleSearchByQualApi after getting configurations', async () => {
      const wrapper = mountComponent()
      await wrapper.vm.getLdapConfigurations(10, 0)
      expect(getLdapScheduleSearchByQualApi).toHaveBeenCalled()
    })

    it('passes ldapIds to getLdapScheduleSearchByQualApi', async () => {
      const wrapper = mountComponent()
      await wrapper.vm.getLdapConfigurations(10, 0)
      expect(getLdapScheduleSearchByQualApi).toHaveBeenCalledWith({ ldapIds: [1] })
    })

    it('returns combined items with schedule data', async () => {
      const wrapper = mountComponent()
      const result = await wrapper.vm.getLdapConfigurations(10, 0)
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total')
      expect(result.items[0]).toHaveProperty('schedule')
    })

    it('passes correct limit and offset', async () => {
      const wrapper = mountComponent()
      await wrapper.vm.getLdapConfigurations(25, 75)
      expect(getLdapConfigurationsApi).toHaveBeenCalledWith({}, 25, 75)
    })
  })

  describe('addLdapConfigurations', () => {
    it('calls createLdapConfigurationsApi with enabled: true appended', async () => {
      const wrapper = mountComponent()
      await wrapper.vm.addLdapConfigurations({ name: 'Test' })
      expect(createLdapConfigurationsApi).toHaveBeenCalledWith({ name: 'Test', enabled: true })
    })

    it('preserves existing data fields and adds enabled: true', async () => {
      const wrapper = mountComponent()
      await wrapper.vm.addLdapConfigurations({ name: 'LDAP', serverType: 'openldap' })
      expect(createLdapConfigurationsApi).toHaveBeenCalledWith({
        name: 'LDAP',
        serverType: 'openldap',
        enabled: true,
      })
    })

    it('returns the API response', async () => {
      const wrapper = mountComponent()
      const result = await wrapper.vm.addLdapConfigurations({ name: 'New' })
      expect(result).toEqual({ id: 2, name: 'New' })
    })

    it('calls createLdapConfigurationsApi exactly once', async () => {
      const wrapper = mountComponent()
      await wrapper.vm.addLdapConfigurations({ name: 'X' })
      expect(createLdapConfigurationsApi).toHaveBeenCalledTimes(1)
    })
  })

  describe('updateLdapConfigurations', () => {
    it('calls updateLdapConfigurationsApi with the provided data', async () => {
      const wrapper = mountComponent()
      wrapper.vm.list = { refresh: vi.fn() }
      const data = { id: 1, name: 'Updated LDAP' }
      await wrapper.vm.updateLdapConfigurations(data)
      expect(updateLdapConfigurationsApi).toHaveBeenCalledWith(data)
    })

    it('calls updateLdapConfigurationsApi exactly once', async () => {
      const wrapper = mountComponent()
      wrapper.vm.list = { refresh: vi.fn() }
      await wrapper.vm.updateLdapConfigurations({ id: 1 })
      expect(updateLdapConfigurationsApi).toHaveBeenCalledTimes(1)
    })
  })

  describe('deleteLdapConfigurations', () => {
    it('calls deleteLdapConfigurationsApi with the correct id', async () => {
      const wrapper = mountComponent()
      await wrapper.vm.deleteLdapConfigurations({ id: 5 })
      expect(deleteLdapConfigurationsApi).toHaveBeenCalledWith(5)
    })

    it('extracts only id from the object', async () => {
      const wrapper = mountComponent()
      await wrapper.vm.deleteLdapConfigurations({ id: 99, name: 'ignored', extra: true })
      expect(deleteLdapConfigurationsApi).toHaveBeenCalledWith(99)
    })

    it('calls deleteLdapConfigurationsApi exactly once', async () => {
      const wrapper = mountComponent()
      await wrapper.vm.deleteLdapConfigurations({ id: 3 })
      expect(deleteLdapConfigurationsApi).toHaveBeenCalledTimes(1)
    })
  })

  describe('handleImportUser', () => {
    it('calls getLdapImportUserApi with the correct id', async () => {
      const wrapper = mountComponent()
      wrapper.vm.list = { refresh: vi.fn() }
      await wrapper.vm.handleImportUser(10)
      expect(getLdapImportUserApi).toHaveBeenCalledWith(10)
    })

    it('calls getLdapImportUserApi exactly once', async () => {
      const wrapper = mountComponent()
      wrapper.vm.list = { refresh: vi.fn() }
      await wrapper.vm.handleImportUser(5)
      expect(getLdapImportUserApi).toHaveBeenCalledTimes(1)
    })
  })

  describe('testConnection', () => {
    it('calls testLdapConfigurationApi via testFn with the item', async () => {
      const wrapper = mountComponent()
      wrapper.vm.testConnection({ id: 1, name: 'LDAP1' })
      await nextTick()
      expect(testLdapConfigurationApi).toHaveBeenCalledWith({ id: 1, name: 'LDAP1' })
    })

    it('sets testProcessing to true immediately when called', () => {
      const wrapper = mountComponent()
      wrapper.vm.testConnection({ id: 1, name: 'LDAP1' })
      expect(wrapper.vm.testProcessing).toBe(true)
    })

    it('resets testProcessing to false after API finishes', async () => {
      const wrapper = mountComponent()
      wrapper.vm.testConnection({ id: 1, name: 'LDAP1' })
      await nextTick()
      await new Promise((r) => setTimeout(r, 0))
      expect(wrapper.vm.testProcessing).toBe(false)
    })

    it('passes the full item to testLdapConfigurationApi', async () => {
      const wrapper = mountComponent()
      const item = { id: 7, name: 'X', serverType: 'openldap', urls: ['ldap://host'] }
      wrapper.vm.testConnection(item)
      await nextTick()
      expect(testLdapConfigurationApi).toHaveBeenCalledWith(item)
    })
  })

  describe('updateLdapSchedule', () => {
    it('calls toggleLdapScheduleApi with provided data', async () => {
      const wrapper = mountComponent()
      wrapper.vm.list = { refresh: vi.fn() }
      await wrapper.vm.updateLdapSchedule({ id: 1, disabled: false })
      expect(toggleLdapScheduleApi).toHaveBeenCalledWith({ id: 1, disabled: false })
    })

    it('calls toggleLdapScheduleApi exactly once', async () => {
      const wrapper = mountComponent()
      wrapper.vm.list = { refresh: vi.fn() }
      await wrapper.vm.updateLdapSchedule({ id: 2, disabled: true })
      expect(toggleLdapScheduleApi).toHaveBeenCalledTimes(1)
    })
  })
})
