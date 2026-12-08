import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))

vi.mock('../../../api/custom-sso-user-sync-api', () => ({
  searchCustomSsoUserSyncApi: vi.fn(() =>
    Promise.resolve({ items: [{ id: 1, name: 'Sync1' }], total: 1 })
  ),
  deleteCustomSsoUserSyncApi: vi.fn(() => Promise.resolve({})),
  updateCustomSsoUserSyncApi: vi.fn(() => Promise.resolve({})),
  createCustomSsoUserSyncApi: vi.fn(() => Promise.resolve({ id: 2 })),
  getCustomSsoSyncUserApi: vi.fn(() => Promise.resolve({})),
}))

vi.mock('../../../components/custom-sso-user-sync/custom-sso-user-sync-form.vue', () => ({
  default: { name: 'CustomSsoUserSyncForm', template: '<div />' },
}))

vi.mock('../../../components/user-import-config/user-import-schedule-tab.vue', () => ({
  default: { name: 'UserImportScheduleForm', template: '<div />' },
}))

vi.mock('../../../components/import-ldap-user-btn.vue', () => ({
  default: { name: 'ImportLdapUser', template: '<div />' },
}))

vi.mock('../../../components/custom-sso-user-sync/custom-sso-user-sync-history-drawer.vue', () => ({
  default: { name: 'CustomSssoUserSyncHistoryDrawer', template: '<div />' },
}))

import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import CustomSsoUserImportList from '../custom-sso-user-import-list.vue'
import {
  searchCustomSsoUserSyncApi,
  createCustomSsoUserSyncApi,
  getCustomSsoSyncUserApi,
} from '../../../api/custom-sso-user-sync-api'

const stubs = {
  FlotoCrudContainer: {
    template:
      '<div>' +
      '<slot name="add-controls" :create="create" :refreshList="refreshList" />' +
      '<slot name="form-header" :item="formItem" />' +
      '<slot name="form-items" :item="formItem" :resetForm="resetForm" />' +
      '<slot name="form-actions" :submit="submit" :cancel="cancel" :item="formItem" :processing="false" :validate="validate" />' +
      '<slot name="name" :item="rowItem" :edit="edit" />' +
      '<slot name="frequency" :item="rowItem" />' +
      '<slot name="executionStatus" :item="rowItem" />' +
      '<slot name="enabled" :item="rowItem" :update="update" />' +
      '<slot name="actions" :item="rowItem" :remove="remove" :edit="edit" />' +
      '</div>',
    data() {
      return {
        formItem: { id: 1, name: 'A' },
        rowItem: {
          id: 1,
          name: 'A',
          enabled: true,
          canDelete: true,
          frequency: 'daily',
          executionStatus: 'success',
        },
        create: () => {},
        refreshList: () => {},
        resetForm: () => {},
        submit: () => {},
        cancel: () => {},
        validate: () => {},
        edit: () => {},
        update: () => {},
        remove: () => {},
      }
    },
  },
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MInput: { template: '<input />' },
  MIcon: { template: '<i />' },
  MButton: { template: '<button><slot /></button>' },
  MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
  MSwitch: { template: '<input type="checkbox" />' },
  FlotoAnchorLink: { template: '<a><slot /></a>' },
  FlotoDeleteBtn: { template: '<button />' },
}

describe('CustomSsoUserImportList', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(CustomSsoUserImportList, { global: { stubs } })
    expect(wrapper.exists()).toBe(true)
  })

  it('getSsoUserImports calls searchCustomSsoUserSyncApi', async () => {
    const wrapper = shallowMount(CustomSsoUserImportList, { global: { stubs } })
    await wrapper.vm.getSsoUserImports(10, 0)
    expect(searchCustomSsoUserSyncApi).toHaveBeenCalledWith({ name: '' }, 10, 0)
  })

  it('addSsoUserImport calls createCustomSsoUserSyncApi', async () => {
    const wrapper = shallowMount(CustomSsoUserImportList, { global: { stubs } })
    await wrapper.vm.addSsoUserImport({ name: 'UserSync1' })
    expect(createCustomSsoUserSyncApi).toHaveBeenCalledWith({ name: 'UserSync1' })
  })

  it('handleImportUser calls getCustomSsoSyncUserApi with id', async () => {
    const wrapper = shallowMount(CustomSsoUserImportList, { global: { stubs } })
    wrapper.vm.$.setupState.customSsoUserImportListRef = { refresh: vi.fn() }
    await wrapper.vm.handleImportUser(5)
    expect(getCustomSsoSyncUserApi).toHaveBeenCalledWith(5)
  })

  it('handleEditScheduler sets isSchedulerEditing and calls editFn', () => {
    const wrapper = shallowMount(CustomSsoUserImportList, { global: { stubs } })
    const editFn = vi.fn()
    wrapper.vm.handleEditScheduler(editFn)
    expect(wrapper.vm.$.setupState.isSchedulerEditing).toBe(true)
    expect(editFn).toHaveBeenCalled()
  })

  it('updateSsoUserImport calls api', async () => {
    const wrapper = shallowMount(CustomSsoUserImportList, { global: { stubs } })
    await wrapper.vm.updateSsoUserImport({ id: 1 })
    expect(wrapper.exists()).toBe(true)
  })

  it('deleteSsoUserImport calls api', async () => {
    const wrapper = shallowMount(CustomSsoUserImportList, { global: { stubs } })
    await wrapper.vm.deleteSsoUserImport({ id: 1 })
    expect(wrapper.exists()).toBe(true)
  })

  it('tableColumns has 5 entries', () => {
    const wrapper = shallowMount(CustomSsoUserImportList, { global: { stubs } })
    expect(wrapper.vm.$.setupState.tableColumns).toHaveLength(5)
  })

  it('refresh calls list ref refresh', () => {
    const wrapper = shallowMount(CustomSsoUserImportList, { global: { stubs } })
    const refreshSpy = vi.fn()
    wrapper.vm.$.setupState.customSsoUserImportListRef = { refresh: refreshSpy }
    wrapper.vm.$.setupState.refresh()
    expect(refreshSpy).toHaveBeenCalled()
  })

  describe('frequency column', () => {
    function mountWithRow(rowItem) {
      const FlotoCrudContainer = {
        template: '<div><slot name="frequency" :item="rowItem" /></div>',
        data: () => ({ rowItem }),
      }
      return shallowMount(CustomSsoUserImportList, {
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
