import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest'

const {
  mockGetUsersSeatchByQualApi,
  mockDeleteUserApi,
  mockUpdateUserApi,
  mockSendVerificationEmailApi,
  mockRestoreUsersApi,
  mockConvertUserApi,
  mockExportUsersApi,
  mockUnLockUserApi,
  mockGetActiveTechniciansApi,
  mockBulkUpdateApi,
  mockDownloadUsersApi,
  mockListFilters,
} = vi.hoisted(() => ({
  mockListFilters: {},
  mockGetUsersSeatchByQualApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  mockDeleteUserApi: vi.fn(() => Promise.resolve()),
  mockUpdateUserApi: vi.fn(() => Promise.resolve({ id: 1 })),
  mockSendVerificationEmailApi: vi.fn(() => Promise.resolve()),
  mockRestoreUsersApi: vi.fn(() => Promise.resolve({ failed: [] })),
  mockConvertUserApi: vi.fn(() => Promise.resolve()),
  mockExportUsersApi: vi.fn(() => Promise.resolve()),
  mockUnLockUserApi: vi.fn(() => Promise.resolve()),
  mockGetActiveTechniciansApi: vi.fn(() => Promise.resolve({})),
  mockBulkUpdateApi: vi.fn(() => Promise.resolve({ failed: [] })),
  mockDownloadUsersApi: vi.fn(() => Promise.resolve()),
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({
    params: { userType: 'technician', filterType: undefined },
    query: {},
  }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, p) => k, tc: (k) => k, __t: (k) => k }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: vi.fn(() => ({ name: 'admin.users', params: {} })),
  }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    user: { value: { id: 1, superAdminRole: false, userType: 'technician' } },
  }),
}))

vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({
    userForm: { value: { fields: [] } },
  }),
}))

vi.mock('@/composables/usePersistedSearch', () => ({ usePersistedSearch: vi.fn() }))

vi.mock('@/state/page/helpers', () => ({
  usePageComputed: () => ({
    technicianSelectedSearch: () => ({}),
    requesterSelectedSearch: () => ({}),
    technicianSearchCriterias: () => [],
    requesterSearchCriterias: () => [],
    technicianPageData: () => ({}),
    requesterPageData: () => ({}),
    technicianListFilters: () => mockListFilters.technician,
    requesterListFilters: () => mockListFilters.requester,
  }),
  usePageMethods: () => ({
    technicianSetListIds: vi.fn(),
    requesterSetListIds: vi.fn(),
    technicianSetPageData: vi.fn(),
    requesterSetPageData: vi.fn(),
    technicianPageReset: vi.fn(),
    requesterPageReset: vi.fn(),
    technicianSetListFilters: (filters) => (mockListFilters.technician = filters),
    requesterSetListFilters: (filters) => (mockListFilters.requester = filters),
  }),
}))

vi.mock('@/state/preference/helpers', async () => {
  const { ref } = await import('vue')
  return {
    usePreferenceComputed: () => ({
      defaultListingColumns: ref(() => []),
      userPreferences: ref({}),
      attachmentPassword: ref(''),
      myAllowedModules: ref([
        'admin.user.create',
        'admin.user.update',
        'admin.user.view',
        'admin.user.archive_user',
        'admin.user.restore_user',
        'admin.user.block_unblock_user',
        'admin.user.clear_user',
        'admin.user.convert_user',
        'admin.user.set_password',
        'admin.user.unlock_user',
        'admin.user.verify_user',
        'admin.user.anonymize_user',
      ]),
      enabledGdprCompliance: ref(false),
    }),
    usePreferenceMethods: () => ({
      updateModulePreference: vi.fn(() => Promise.resolve()),
    }),
  }
})

vi.mock('@/state/msp-config/helpers', () => ({
  useMspConfigComputed: () => ({
    enableMsp: { value: false },
  }),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: { value: [] },
    hasProjectRequesterLicense: { value: false },
  }),
}))

vi.mock('@utils/emitter', () => ({
  default: { on: vi.fn(), off: vi.fn() },
}))

vi.mock('@data/search', () => ({
  transformSearchCriteriasForServer: vi.fn(() => ({})),
}))

vi.mock('@data/form', () => ({
  flattenFields: vi.fn(() => []),
}))

vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(() => ({})),
}))

vi.mock('@state/location/api', () => ({
  searchLocationsApi: vi.fn(() => Promise.resolve({ items: [] })),
}))

vi.mock('@modules/organization/company-api', () => ({
  getCompaniesApi: vi.fn(() => Promise.resolve({ items: [] })),
}))

vi.mock('@modules/roles/roles-api', () => ({
  getRolesApi: vi.fn(() => Promise.resolve({ items: [] })),
}))

vi.mock('@utils/password', () => ({
  getEncryptedPassword: vi.fn((p) => p),
}))

vi.mock('@utils/keyevents', () => ({
  keyEvents: { SPACE: ' ' },
}))

vi.mock('@modules/asset-management/helpers/asset-ci-label', () => ({
  assetCiTitle: vi.fn(() => 'Asset'),
}))

const { mockResolveAccessScopes } = vi.hoisted(() => ({
  mockResolveAccessScopes: vi.fn(() => Promise.resolve([])),
}))
vi.mock('@/state/access-scope/helpers', () => ({
  useAccessScopeMethods: () => ({ resolveAccessScopesNow: mockResolveAccessScopes }),
}))

vi.mock('../../users-api', () => ({
  getUsersSeatchByQualApi: mockGetUsersSeatchByQualApi,
  deleteUserApi: mockDeleteUserApi,
  updateUserApi: mockUpdateUserApi,
  sendVerificationEmailApi: mockSendVerificationEmailApi,
  restoreUsersApi: mockRestoreUsersApi,
  convertUserApi: mockConvertUserApi,
  exportUsersApi: mockExportUsersApi,
  unLockUserApi: mockUnLockUserApi,
  getActiveTechniciansApi: mockGetActiveTechniciansApi,
  bulkUpdateApi: mockBulkUpdateApi,
  downloadUsersApi: mockDownloadUsersApi,
}))

vi.mock('../../helpers/table-columns', () => ({
  getAvailableColumnsForTable: vi.fn(() => []),
}))

vi.mock('@constants', () => ({
  default: {
    TECHNICIAN: 'technician',
    REQUESTER: 'requester',
    ASSET: 'asset',
    CMDB: 'cmdb',
    USER: 'user',
  },
}))

import { config, mount } from '@vue/test-utils'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'
import { usePersistedSearch } from '@/composables/usePersistedSearch'
import List from '../list.vue'
import { flattenFields } from '@data/form'
import { getAvailableColumnsForTable } from '../../helpers/table-columns'

describe('List view', () => {
  let wrapper

  const createWrapper = () => {
    return shallowMount(List, {
      global: {
        stubs: {
          AdminPage: { template: '<div><slot name="title" /><slot /></div>' },
          FlotoCrudContainer: {
            template:
              '<div><slot name="add-controls" :refreshList="() => {}" :items="[]" /><slot name="before-list" /><slot name="bulk-actions" :selectedItemIds="[]" :selectedItemFullDetails="[]" :toggleSelectAll="() => {}" :refreshList="() => {}" /><slot name="list-items" :items="[]" :update="() => {}" :reset="() => {}" :activateItem="() => {}" /></div>',
            methods: { refresh: vi.fn(), setActiveItem: vi.fn(), activateItem: vi.fn() },
          },
          FlotoSearchSelector: { template: '<div />' },
          FlotoSearchBar: {
            name: 'FlotoSearchBar',
            props: ['allowKeywords', 'moduleName'],
            template: '<div />',
          },
          FlotoDropdownPicker: { template: '<div><slot name="trigger" /></div>' },
          FlotoLink: { template: '<a><slot /></a>' },
          ExportDrawer: { template: '<div><slot name="trigger" :open="() => {}" /></div>' },
          ExportButton: { template: '<div><slot name="trigger" /></div>' },
          ColumnSelector: { template: '<div />' },
          MRow: { template: '<div><slot /></div>' },
          MCol: { template: '<div><slot /></div>' },
          MButton: {
            template: '<button @click="$emit(\'click\')"><slot /></button>',
            emits: ['click'],
          },
          MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
          MIcon: { props: ['name'], template: '<span :class="`icon-${name}`" />' },
          MAlert: { template: '<div><slot /><slot name="close-btn" /></div>' },
          BulkUpdateErrorDrawer: { template: '<div><slot /></div>' },
          BulkActions: { template: '<div />' },
          ListTable: { template: '<div><slot name="row" /></div>' },
          TableRow: {
            template:
              '<div><slot name="actions" :item="{}" /><slot name="status" :item="{}" /></div>',
          },
          ActiveTechniciansProvider: { template: '<div><slot /></div>' },
          FlotoFixedView: { template: '<div><slot /></div>' },
          FlotoScrollView: { template: '<div><slot /></div>' },
          FlotoUserDrawer: { template: '<div><slot :open="() => {}" /></div>' },
          FlotoAnchorLink: { template: '<div><slot /></div>' },
          FlotoDeleteBtn: { template: '<div />' },
          RequesterSetPasswordPopover: { template: '<div />' },
          RestoreBtn: { template: '<div />' },
          ClearDetails: { template: '<div><slot name="trigger" /></div>' },
          AnonymizeBtn: { template: '<div />' },
          ChangeAdminDrawer: { template: '<div><slot name="trigger" /></div>' },
        },
      },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    delete mockListFilters.technician
    delete mockListFilters.requester
    wrapper = createWrapper()
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes moduleName from route params', () => {
    expect(wrapper.vm.moduleName).toBe('technician')
  })

  describe('search persistence', () => {
    it('keeps the search bar through usePersistedSearch, loading saved searches once', () => {
      expect(usePersistedSearch).toHaveBeenCalledWith('technician', { savedSearches: true })
    })

    it('restores the status filter saved for this user type', () => {
      mockListFilters.technician = { filterType: 'blocked' }
      expect(createWrapper().vm.$.setupState.filterType).toBe('blocked')
    })

    it('starts from no status filter when none was saved', () => {
      expect(wrapper.vm.$.setupState.filterType).toBeUndefined()
    })

    it('drops a saved status filter that is no longer offered', () => {
      // GDPR is off in these mocks, so `anonymized` is not a filter option.
      mockListFilters.technician = { filterType: 'anonymized' }
      expect(createWrapper().vm.$.setupState.filterType).toBeUndefined()
    })

    it('saves a status filter change for this user type', async () => {
      wrapper.vm.$.setupState.filterType = 'verified'
      await nextTick()
      expect(mockListFilters.technician).toEqual({ filterType: 'verified' })
      expect(mockListFilters.requester).toBeUndefined()
    })
  })

  describe('permission computed properties', () => {
    it('canCreate is true when permission exists', () => {
      expect(wrapper.vm.canCreate).toBe(true)
    })

    it('canEdit is true when permission exists', () => {
      expect(wrapper.vm.canEdit).toBe(true)
    })

    it('canArchiveUser is true when permission exists', () => {
      expect(wrapper.vm.canArchiveUser).toBe(true)
    })

    it('canRestoreUser is true when permission exists', () => {
      expect(wrapper.vm.canRestoreUser).toBe(true)
    })

    it('canBlockUnblockUser is true when permission exists', () => {
      expect(wrapper.vm.canBlockUnblockUser).toBe(true)
    })

    it('canConvertUser is true when permission exists', () => {
      expect(wrapper.vm.canConvertUser).toBe(true)
    })

    it('canAnonymizeUser is false when gdpr is not enabled', () => {
      expect(wrapper.vm.canAnonymizeUser).toBe(false)
    })

    it('isAnonymized is false by default', () => {
      expect(wrapper.vm.isAnonymized).toBe(false)
    })
  })

  describe('filterOptions computed', () => {
    it('returns array with all/verified/unverified/archived/blocked/unblocked', () => {
      const opts = wrapper.vm.filterOptions
      expect(opts.map((o) => o.key)).toEqual(
        expect.arrayContaining([
          'all',
          'verified',
          'unverified',
          'archived',
          'blocked',
          'unblocked',
        ])
      )
    })

    it('does not include anonymized when gdpr not enabled', () => {
      const opts = wrapper.vm.filterOptions
      expect(opts.find((o) => o.key === 'anonymized')).toBeUndefined()
    })
  })

  describe('isConvertUserEnable', () => {
    it('returns false for archived requester', () => {
      const result = wrapper.vm.isConvertUserEnable({
        userType: 'requester',
        archived: true,
        email: 'test@test.com',
      })
      expect(result).toBe(false)
    })

    it('returns true for active requester with email', () => {
      wrapper.vm.moduleName = 'requester'
      const result = wrapper.vm.isConvertUserEnable({
        userType: 'requester',
        archived: false,
        email: 'test@test.com',
      })
      expect(result).toBe(true)
    })

    it('returns false for requester without email or logon name', () => {
      wrapper.vm.moduleName = 'requester'
      const result = wrapper.vm.isConvertUserEnable({
        userType: 'requester',
        archived: false,
        email: '',
        userLogOnName: '',
      })
      expect(result).toBe(false)
    })

    it('returns true for active technician', () => {
      const result = wrapper.vm.isConvertUserEnable({
        userType: 'technician',
        archived: false,
      })
      expect(result).toBe(true)
    })
  })

  describe('handleFilterChange', () => {
    it('sets filterType to undefined for all', () => {
      wrapper.vm.handleFilterChange('all', vi.fn())
      expect(wrapper.vm.filterType).toBeUndefined()
    })

    it('sets filterType to selected key', () => {
      wrapper.vm.handleFilterChange('archived', vi.fn())
      expect(wrapper.vm.filterType).toBe('archived')
    })
  })

  describe('handleBulkUpdateErrors', () => {
    it('sets bulkUpdateErrors', () => {
      const errors = [{ id: 1, message: 'error' }]
      wrapper.vm.handleBulkUpdateErrors(errors)
      expect(wrapper.vm.bulkUpdateErrors).toEqual(errors)
    })

    it('renders no bulk-update alert while there are no errors', () => {
      expect(wrapper.find('.bulk-update-alert').exists()).toBe(false)
    })

    it('renders the alert with a labelled details trigger, not a bare count', async () => {
      wrapper.vm.handleBulkUpdateErrors([{ id: 1 }, { id: 2 }])
      await wrapper.vm.$nextTick()
      const alert = wrapper.find('.bulk-update-alert')
      expect(alert.exists()).toBe(true)
      expect(alert.text()).toContain('bulk_update_error')
      expect(alert.text()).toContain('view_error_details')
      // The old markup surfaced the raw error count as the drawer trigger.
      expect(alert.text()).not.toContain('2')
    })

    it('close-btn clears bulkUpdateErrors and hides the alert', async () => {
      wrapper.vm.handleBulkUpdateErrors([{ id: 1 }])
      await wrapper.vm.$nextTick()
      await wrapper.find('.bulk-update-alert .icon-times').trigger('click')
      expect(wrapper.vm.bulkUpdateErrors).toBe(null)
      await wrapper.vm.$nextTick()
      expect(wrapper.find('.bulk-update-alert').exists()).toBe(false)
    })
  })

  describe('deleteUser', () => {
    it('calls deleteUserApi with correct params', () => {
      wrapper.vm.deleteUser({ id: 5 })
      expect(mockDeleteUserApi).toHaveBeenCalledWith('technician', 5)
    })
  })

  describe('verifyUser', () => {
    it('calls sendVerificationEmailApi', () => {
      wrapper.vm.verifyUser({ id: 3 })
      expect(mockSendVerificationEmailApi).toHaveBeenCalledWith(3)
    })
  })

  describe('convertUser', () => {
    it('calls convertUserApi for requester to technician', async () => {
      const refreshList = vi.fn()
      await wrapper.vm.convertUser({ id: 1, userType: 'requester' }, refreshList)
      expect(mockConvertUserApi).toHaveBeenCalledWith(
        'technician',
        expect.objectContaining({ userType: 'technician' })
      )
    })
  })

  describe('lockUser', () => {
    it('calls unLockUserApi', async () => {
      const refreshList = vi.fn()
      await wrapper.vm.lockUser({ id: 7 }, refreshList)
      expect(mockUnLockUserApi).toHaveBeenCalledWith(7)
    })
  })

  describe('updateUser', () => {
    it('calls updateUserApi and then refreshFn', async () => {
      const refreshFn = vi.fn(() => Promise.resolve())
      await wrapper.vm.updateUser({ id: 1 }, refreshFn)
      expect(mockUpdateUserApi).toHaveBeenCalledWith('technician', { id: 1 }, undefined)
      expect(refreshFn).toHaveBeenCalled()
    })
  })

  describe('updateAction', () => {
    it('calls updateUserApi with correct message', async () => {
      const refreshFn = vi.fn(() => Promise.resolve())
      await wrapper.vm.updateAction({ id: 1, blocked: true }, refreshFn, 'blockUser')
      expect(mockUpdateUserApi).toHaveBeenCalled()
    })

    it('clears message when action is setPassword', async () => {
      const refreshFn = vi.fn(() => Promise.resolve())
      await wrapper.vm.updateAction({ id: 1 }, refreshFn, 'setPassword')
      expect(mockUpdateUserApi).toHaveBeenCalledWith('technician', { id: 1 }, '')
    })
  })

  describe('getUsers', () => {
    it('calls getUsersSeatchByQualApi with filter', async () => {
      mockGetUsersSeatchByQualApi.mockResolvedValueOnce({ items: [] })
      await wrapper.vm.getUsers(10, 0)
      expect(mockGetUsersSeatchByQualApi).toHaveBeenCalled()
    })

    it('applies filterType to the filter object', async () => {
      mockGetUsersSeatchByQualApi.mockResolvedValueOnce({ items: [] })
      wrapper.vm.filterType = 'archived'
      await wrapper.vm.getUsers(10, 0)
      const args = mockGetUsersSeatchByQualApi.mock.calls.pop()
      expect(args[1]).toMatchObject({ cxoUser: true, archived: true })
    })

    // The row pickers name every pill from these options, so a page asks for exactly its own.
    it('reads only the scopes the page holds, direct and through a group', async () => {
      wrapper.vm.columns = [{ key: 'accessScopes' }]
      mockGetUsersSeatchByQualApi.mockResolvedValueOnce({
        items: [
          { accessScopes: [3, 7], groupAccessScopes: [{ groupId: 1, scopes: [{ id: 150 }] }] },
          { accessScopes: [7] },
        ],
      })
      await wrapper.vm.getUsers(25, 0)

      expect(mockResolveAccessScopes).toHaveBeenCalledTimes(1)
      expect(mockResolveAccessScopes).toHaveBeenCalledWith([3, 7, 150])
    })

    // An `id in []` read would answer with every scope.
    it('reads no scopes for a page whose technicians hold none', async () => {
      wrapper.vm.columns = [{ key: 'accessScopes' }]
      mockGetUsersSeatchByQualApi.mockResolvedValueOnce({ items: [{ accessScopes: [] }, {}] })
      await wrapper.vm.getUsers(25, 0)

      expect(mockResolveAccessScopes).not.toHaveBeenCalled()
    })

    it('reads the group scopes of a technician who holds none directly', async () => {
      wrapper.vm.columns = [{ key: 'accessScopes' }]
      mockGetUsersSeatchByQualApi.mockResolvedValueOnce({
        items: [{ groupAccessScopes: [{ groupId: 2, scopes: [{ id: 9 }] }, { groupId: 3 }] }],
      })
      await wrapper.vm.getUsers(25, 0)

      expect(mockResolveAccessScopes).toHaveBeenCalledWith([9])
    })

    it('hands the row pickers the page scopes as options', async () => {
      wrapper.vm.columns = [{ key: 'accessScopes' }]
      mockResolveAccessScopes.mockResolvedValueOnce([{ id: 3, name: 'Ops' }])
      mockGetUsersSeatchByQualApi.mockResolvedValueOnce({ items: [{ accessScopes: [3] }] })
      await wrapper.vm.getUsers(25, 0)
      await flushPromises()

      expect(wrapper.vm.customScopeOptions).toEqual([{ id: 3, name: 'Ops', text: 'Ops', key: 3 }])
    })

    // The store resolves disabled scopes too, for the Assign tab; the list shows enabled ones.
    it('leaves disabled scopes out of the row options', async () => {
      wrapper.vm.columns = [{ key: 'accessScopes' }]
      mockResolveAccessScopes.mockResolvedValueOnce([
        { id: 3, name: 'Ops', enabled: true },
        { id: 4, name: 'Old', enabled: false },
      ])
      mockGetUsersSeatchByQualApi.mockResolvedValueOnce({ items: [{ accessScopes: [3, 4] }] })
      await wrapper.vm.getUsers(25, 0)
      await flushPromises()

      expect(wrapper.vm.customScopeOptions.map((o) => o.key)).toEqual([3])
    })

    it('swaps the row options for the next page scopes', async () => {
      wrapper.vm.columns = [{ key: 'accessScopes' }]
      mockResolveAccessScopes
        .mockResolvedValueOnce([{ id: 1, name: 'Ops' }])
        .mockResolvedValueOnce([{ id: 2, name: 'IT' }])
      mockGetUsersSeatchByQualApi
        .mockResolvedValueOnce({ items: [{ accessScopes: [1] }] })
        .mockResolvedValueOnce({ items: [{ accessScopes: [2] }] })
      await wrapper.vm.getUsers(1, 0)
      await flushPromises()
      await wrapper.vm.getUsers(1, 1)
      await flushPromises()

      expect(mockResolveAccessScopes).toHaveBeenLastCalledWith([2])
      expect(wrapper.vm.customScopeOptions).toEqual([{ id: 2, name: 'IT', text: 'IT', key: 2 }])
    })

    // Paging (or searching) faster than the scope read answers: page 1's late answer must not
    // replace the names page 2 is showing.
    it('keeps the latest page scopes when an earlier read answers last', async () => {
      wrapper.vm.columns = [{ key: 'accessScopes' }]
      let answerPage1
      let answerPage2
      mockResolveAccessScopes
        .mockReturnValueOnce(new Promise((resolve) => (answerPage1 = resolve)))
        .mockReturnValueOnce(new Promise((resolve) => (answerPage2 = resolve)))
      mockGetUsersSeatchByQualApi
        .mockResolvedValueOnce({ items: [{ accessScopes: [1] }] })
        .mockResolvedValueOnce({ items: [{ accessScopes: [2] }] })
      await wrapper.vm.getUsers(1, 0)
      await wrapper.vm.getUsers(1, 1)

      answerPage2([{ id: 2, name: 'IT' }])
      await flushPromises()
      answerPage1([{ id: 1, name: 'Ops' }])
      await flushPromises()

      expect(wrapper.vm.customScopeOptions).toEqual([{ id: 2, name: 'IT', text: 'IT', key: 2 }])
    })

    it('reads no scopes when the access scope column is hidden', async () => {
      wrapper.vm.columns = [{ key: 'name' }]
      mockGetUsersSeatchByQualApi.mockResolvedValueOnce({ items: [{ accessScopes: [3] }] })
      await wrapper.vm.getUsers(25, 0)

      expect(mockResolveAccessScopes).not.toHaveBeenCalled()
    })

    it('reads no scopes for requesters, who hold none', async () => {
      wrapper.vm.moduleName = 'requester'
      wrapper.vm.columns = [{ key: 'accessScopes' }]
      mockGetUsersSeatchByQualApi.mockResolvedValueOnce({ items: [{ accessScopes: [3] }] })
      await wrapper.vm.getUsers(25, 0)

      expect(mockResolveAccessScopes).not.toHaveBeenCalled()
    })
  })

  describe('refresh', () => {
    it('does not throw when listRef has refresh method', () => {
      wrapper.vm.userListRef = { refresh: vi.fn() }
      expect(() => wrapper.vm.refresh()).not.toThrow()
    })
  })

  describe('handleNewItemsReceived', () => {
    it('passes items ids to setListIds when method exists', () => {
      const items = [{ id: 1 }, { id: 2 }, { id: 3 }]
      expect(() => wrapper.vm.handleNewItemsReceived(items)).not.toThrow()
    })
  })

  describe('handleKeyDown', () => {
    it('does not throw on non-keyboard event', () => {
      expect(() => wrapper.vm.handleKeyDown({ key: 'a' })).not.toThrow()
    })

    it('handles SPACE key on KeyboardEvent', () => {
      const event = new KeyboardEvent('keydown', { key: ' ' })
      Object.defineProperty(event, 'preventDefault', { value: vi.fn() })
      wrapper.vm.handleKeyDown(event)
    })
  })

  describe('updateColumnPreferences', () => {
    it('calls updateModulePreference and refresh', async () => {
      const refreshFn = vi.fn()
      await wrapper.vm.updateColumnPreferences([{ key: 'name' }, { key: 'email' }], refreshFn)
      expect(refreshFn).toHaveBeenCalled()
    })
  })

  describe('getAvailableAttachmentPassword', () => {
    it('returns empty string when not enabled', () => {
      const result = wrapper.vm.getAvailableAttachmentPassword({ enabled: false })
      expect(result).toBe('')
    })

    it('returns encrypted password when enabled and protectedPassword present', () => {
      const result = wrapper.vm.getAvailableAttachmentPassword({
        enabled: true,
        protectedPassword: 'p',
      })
      expect(result).toBe('p')
    })

    it('returns encrypted attachmentPassword when no protectedPassword', () => {
      const result = wrapper.vm.getAvailableAttachmentPassword({ enabled: true })
      expect(result).toBe('')
    })
  })

  describe('handleExportSubmit', () => {
    it('calls exportUsersApi', async () => {
      await wrapper.vm.handleExportSubmit({
        exportFormat: 'excel',
        enabled: false,
        columns: ['name', 'email'],
      })
      expect(mockExportUsersApi).toHaveBeenCalled()
    })

    it('passes filter when filterType set', async () => {
      wrapper.vm.filterType = 'archived'
      await wrapper.vm.handleExportSubmit({
        exportFormat: 'csv',
        enabled: false,
        columns: [],
      })
      const args = mockExportUsersApi.mock.calls.pop()
      expect(args[0]).toEqual({ archived: true })
    })
  })

  describe('handleDownloadUserd', () => {
    it('calls downloadUsersApi', async () => {
      await wrapper.vm.handleDownloadUserd({ exportFormat: 'excel', enabled: false })
      expect(mockDownloadUsersApi).toHaveBeenCalled()
    })

    it('applies filterType when set', async () => {
      wrapper.vm.filterType = 'blocked'
      await wrapper.vm.handleDownloadUserd({ exportFormat: 'csv', enabled: false })
      const args = mockDownloadUsersApi.mock.calls.pop()
      expect(args[1]).toEqual({ blocked: true })
    })
  })

  describe('handleClearDetails', () => {
    it('returns Promise.resolve when fields or id missing', async () => {
      const result = await wrapper.vm.handleClearDetails([], null)
      expect(result).toBeUndefined()
    })

    it('calls bulkUpdateApi when fields and id present', async () => {
      await wrapper.vm.handleClearDetails(['name'], 5)
      expect(mockBulkUpdateApi).toHaveBeenCalled()
    })

    it('handles failed responses', async () => {
      mockBulkUpdateApi.mockResolvedValueOnce({ failed: [{ id: 1, message: 'err' }] })
      await wrapper.vm.handleClearDetails(['email'], 1)
      expect(mockBulkUpdateApi).toHaveBeenCalled()
    })
  })

  describe('filter and search computed', () => {
    it('currentSelectedSearch returns object', () => {
      expect(wrapper.vm.currentSelectedSearch).toEqual({})
    })

    // Bug 47412: keywords must stay enabled so the search is resolved through Elasticsearch
    it('search bar allows keyword search (not forced off)', () => {
      const searchBar = wrapper.findComponent({ name: 'FlotoSearchBar' })
      expect(searchBar.exists()).toBe(true)
      expect(searchBar.props('allowKeywords')).not.toBe(false)
    })

    it('searchCriterias returns array', () => {
      expect(wrapper.vm.searchCriterias).toEqual([])
    })

    it('defaultSelectedColumns returns array', () => {
      expect(Array.isArray(wrapper.vm.defaultSelectedColumns)).toBe(true)
    })

    it('excludedSearchParams contains companyIds when MSP not enabled', () => {
      expect(wrapper.vm.excludedSearchParams).toContain('companyIds')
    })

    it('getAccessViolatedColumns hides nothing now a scope covers every module', () => {
      expect(wrapper.vm.getAccessViolatedColumns).toEqual([])
    })
  })

  describe('canSetPassword', () => {
    it('returns true when permission exists', () => {
      expect(wrapper.vm.canSetPassword).toBe(true)
    })
  })

  describe('canUnlockUser', () => {
    it('returns true when permission exists', () => {
      expect(wrapper.vm.canUnlockUser).toBe(true)
    })
  })

  describe('canClearUser', () => {
    it('returns true when permission exists', () => {
      expect(wrapper.vm.canClearUser).toBe(true)
    })
  })

  describe('canVerifyUser', () => {
    it('returns true when permission exists', () => {
      expect(wrapper.vm.canVerifyUser).toBe(true)
    })
  })

  describe('custom field columns', () => {
    // Both types are offered by this module's form, so both have to clear the field-type
    // filter or the column selector never lists them.
    it('offers url and currency custom fields as columns', () => {
      flattenFields.mockReturnValueOnce([
        { type: 'url', key: 'homepage' },
        { type: 'currency', key: 'salary' },
        { type: 'richtextarea', key: 'bio' },
      ])
      createWrapper()
      expect(getAvailableColumnsForTable).toHaveBeenCalledWith(
        expect.anything(),
        [
          { type: 'url', key: 'homepage' },
          { type: 'currency', key: 'salary' },
        ],
        expect.anything()
      )
    })
  })
})
