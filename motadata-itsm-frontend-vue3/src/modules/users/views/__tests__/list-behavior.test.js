import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const h = vi.hoisted(() => {
  const state = {}
  return {
    state,
    api: {
      getUsers: vi.fn(),
      deleteUser: vi.fn(),
      updateUser: vi.fn(),
      sendVerification: vi.fn(),
      convert: vi.fn(),
      exportUsers: vi.fn(),
      unlock: vi.fn(),
      activeTechs: vi.fn(),
      bulkUpdate: vi.fn(),
      download: vi.fn(),
      locations: vi.fn(),
      companies: vi.fn(),
      roles: vi.fn(),
      customScope: vi.fn(),
      updatePref: vi.fn(),
      setPageData: vi.fn(),
      setListIds: vi.fn(),
      setListFilters: vi.fn(),
      persistedSearch: vi.fn(),
      getAvailableColumns: vi.fn(),
    },
    bus: { handlers: {} },
  }
})

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: h.state.params }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: (module, name, opts = {}) => ({ module, name, ...opts }),
  }),
}))
vi.mock('@/state/auth/helpers', async () => {
  const { ref } = await import('vue')
  return { useAuthComputed: () => ({ user: ref(h.state.user) }) }
})
vi.mock('@/state/form/helpers', async () => {
  const { ref } = await import('vue')
  return { useFormComputed: () => ({ userForm: ref({ fields: [] }) }) }
})
vi.mock('@/state/page/helpers', () => ({
  usePageComputed: () => ({
    technicianSelectedSearch: () => ({}),
    requesterSelectedSearch: () => ({}),
    technicianSearchCriterias: () => [{ id: 'crit' }],
    requesterSearchCriterias: () => [],
    technicianPageData: () => h.state.pageData,
    requesterPageData: () => h.state.pageData,
    // filterType lives in the page store; tests still describe it through params
    technicianListFilters: () => ({ filterType: h.state.params.filterType }),
    requesterListFilters: () => ({ filterType: h.state.params.filterType }),
  }),
  usePageMethods: () => ({
    technicianSetPageData: h.api.setPageData,
    requesterSetPageData: h.api.setPageData,
    technicianSetListIds: h.api.setListIds,
    technicianSetListFilters: h.api.setListFilters,
    requesterSetListFilters: h.api.setListFilters,
  }),
}))
vi.mock('@/state/preference/helpers', async () => {
  const { ref } = await import('vue')
  return {
    usePreferenceComputed: () => ({
      defaultListingColumns: ref(() => h.state.columnKeys),
      userPreferences: ref({}),
      attachmentPassword: ref('stored-pass'),
      myAllowedModules: ref(h.state.allowed),
      enabledGdprCompliance: ref(h.state.gdpr),
    }),
    usePreferenceMethods: () => ({ updateModulePreference: h.api.updatePref }),
  }
})
vi.mock('@/state/msp-config/helpers', () => ({
  useMspConfigComputed: () => ({ enableMsp: { value: h.state.msp } }),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: { value: h.state.modules },
    hasProjectRequesterLicense: { value: h.state.projectLicense },
  }),
}))
vi.mock('@utils/emitter', () => ({
  default: {
    on: (evt, fn) => {
      h.bus.handlers[evt] = fn
    },
    off: vi.fn((evt) => {
      delete h.bus.handlers[evt]
    }),
  },
}))
vi.mock('@data/search', () => ({
  transformSearchCriteriasForServer: vi.fn((m, c) => ({ transformed: c })),
}))
vi.mock('@data/form', () => ({ flattenFields: vi.fn(() => []) }))
vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: (...a) => a,
}))
vi.mock('@state/location/api', () => ({ searchLocationsApi: (...a) => h.api.locations(...a) }))
vi.mock('@modules/organization/company-api', () => ({
  getCompaniesApi: (...a) => h.api.companies(...a),
}))
vi.mock('@modules/roles/roles-api', () => ({ getRolesApi: (...a) => h.api.roles(...a) }))
vi.mock('@utils/password', () => ({ getEncryptedPassword: (p) => `enc(${p})` }))
vi.mock('@modules/asset-management/helpers/asset-ci-label', () => ({
  assetCiTitle: (a, c) => `ci:${a}:${c}`,
}))
vi.mock('@/state/access-scope/helpers', () => ({
  useAccessScopeMethods: () => ({ resolveAccessScopesNow: (...a) => h.api.customScope(...a) }),
}))
vi.mock('@/composables/usePersistedSearch', () => ({
  usePersistedSearch: (...a) => h.api.persistedSearch(...a),
}))
vi.mock('../../users-api', () => ({
  getUsersSeatchByQualApi: (...a) => h.api.getUsers(...a),
  deleteUserApi: (...a) => h.api.deleteUser(...a),
  updateUserApi: (...a) => h.api.updateUser(...a),
  sendVerificationEmailApi: (...a) => h.api.sendVerification(...a),
  restoreUsersApi: vi.fn(),
  convertUserApi: (...a) => h.api.convert(...a),
  exportUsersApi: (...a) => h.api.exportUsers(...a),
  unLockUserApi: (...a) => h.api.unlock(...a),
  getActiveTechniciansApi: (...a) => h.api.activeTechs(...a),
  bulkUpdateApi: (...a) => h.api.bulkUpdate(...a),
  downloadUsersApi: (...a) => h.api.download(...a),
}))
vi.mock('../../helpers/table-columns', () => ({
  getAvailableColumnsForTable: (...a) => h.api.getAvailableColumns(...a),
}))

import constants from '@/constants'
import List from '../list.vue'

const ALL_PERMS = [
  'create',
  'update',
  'verify_user',
  'block_unblock_user',
  'unlock_user',
  'convert_user',
  'set_password',
  'archive_user',
  'clear_user',
  'restore_user',
  'anonymize_user',
].map((p) => `admin.user.${p}`)

const col = (key, extra = {}) => ({ key, name: key, ...extra })

const resetState = () => {
  Object.assign(h.state, {
    params: { userType: 'technician', filterType: undefined },
    user: { superAdminRole: false },
    allowed: [...ALL_PERMS],
    gdpr: false,
    msp: true,
    modules: [],
    projectLicense: false,
    pageData: {},
    columnKeys: ['name'],
    available: [col('name'), col('email')],
    items: [],
  })
}

const baseItem = {
  id: 7,
  name: 'bob',
  userType: 'technician',
  canDelete: true,
  archived: false,
  blocked: false,
  verified: true,
  email: 'bob@x.com',
}

const rawStubs = {
  AdminPage: { template: '<div><slot /></div>' },
  FlotoCrudContainer: {
    props: ['fetchFn', 'deleteFn', 'updateFn'],
    data: () => ({ items: h.state.items }),
    methods: { refresh: vi.fn() },
    template: `<div>
      <slot name="add-controls" :refreshList="$attrs.onRefreshProbe || refreshSpy" :items="items" />
      <slot name="before-list" />
      <slot name="bulk-actions" :selectedItemIds="[1]" />
      <slot name="list-items" :items="items" :update="() => {}" :reset="resetSpy"
        :activateItem="() => {}" :remove="removeSpy" :toggleSelectAll="toggleSpy" />
    </div>`,
    computed: {
      refreshSpy: () => h.refreshSpy,
      resetSpy: () => h.resetSpy,
      removeSpy: () => h.removeSpy,
      toggleSpy: () => h.toggleSpy,
    },
  },
  FlotoSearchSelector: { template: '<div />' },
  FlotoSearchBar: {
    name: 'FlotoSearchBar',
    props: ['excludeSearchParams', 'isRequester', 'moduleName'],
    template: '<div />',
  },
  FlotoDropdownPicker: {
    props: ['options', 'modelValue'],
    emits: ['update:modelValue'],
    template: '<div><slot name="trigger" /></div>',
  },
  FlotoLink: { props: ['to'], template: '<a><slot /></a>' },
  ExportDrawer: { props: ['createFn', 'defaultSelectedColumns'], template: '<div />' },
  ExportButton: { props: ['downloadFn', 'fileName'], template: '<div />' },
  ColumnSelector: {
    props: ['availableColumns', 'modelValue'],
    emits: ['change'],
    template: '<div />',
  },
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MButton: { template: '<button @click="$emit(\'click\')"><slot /></button>', emits: ['click'] },
  MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
  MIcon: { template: '<i />' },
  MAlert: { template: '<div class="alert"><slot /><slot name="close-btn" /></div>' },
  BulkUpdateErrorDrawer: { template: '<div><slot /></div>' },
  BulkActions: {
    props: [
      'type',
      'filter',
      'canArchiveUser',
      'canRestoreUser',
      'canBlockUnblockUser',
      'canUnlockUser',
      'canClearUser',
      'canConvertUser',
      'canEditUser',
    ],
    emits: ['bulk-update-error'],
    template: '<div />',
  },
  ListTable: {
    props: ['columns', 'selectable', 'hasStatus', 'resourceName'],
    template: '<div><slot name="row" v-for="i in $attrs.items" :key="i.id" :item="i" /></div>',
  },
  TableRow: {
    props: ['item', 'moduleName', 'locationList', 'managerList', 'companyList'],
    template:
      '<div class="row"><slot name="actions" :item="item" /><slot name="status" :item="item" /></div>',
  },
  ActiveTechniciansProvider: { props: ['disabled'], template: '<div><slot /></div>' },
  FlotoFixedView: { template: '<div><slot /></div>' },
  FlotoScrollView: { template: '<div><slot /></div>' },
  FlotoUserDrawer: { template: '<div><slot :open="() => {}" /></div>' },
  FlotoAnchorLink: { template: '<div><slot /></div>' },
  FlotoDeleteBtn: {
    props: ['message'],
    emits: ['confirm'],
    template: '<button class="del" :data-msg="message" @click="$emit(\'confirm\')" />',
  },
  RequesterSetPasswordPopover: { props: ['updateFn'], template: '<div class="setpw" />' },
  RestoreBtn: { props: ['user', 'type'], emits: ['refresh'], template: '<div class="restore" />' },
  ClearDetails: {
    props: ['type', 'bulkClearDetailsItems'],
    template: '<div class="clear"><slot name="trigger" /></div>',
  },
  AnonymizeBtn: { props: ['user', 'type'], template: '<div class="anon" />' },
  ChangeAdminDrawer: { props: ['id'], template: '<div class="change-admin" />' },
}

const stubs = Object.fromEntries(
  Object.entries(rawStubs).map(([name, def]) => [name, { name, ...def }])
)

describe('users list view behavior', () => {
  let wrapper

  const mount = async (over = {}) => {
    Object.assign(h.state, over)
    wrapper = shallowMount(List, { global: { stubs } })
    await flushPromises()
    return wrapper
  }
  const find = (name) => wrapper.findComponent({ name })

  beforeEach(() => {
    vi.clearAllMocks()
    resetState()
    h.bus.handlers = {}
    h.refreshSpy = vi.fn()
    h.resetSpy = vi.fn()
    h.removeSpy = vi.fn()
    h.toggleSpy = vi.fn()
    h.api.getUsers.mockResolvedValue({ items: [], total: 0 })
    h.api.activeTechs.mockResolvedValue({ 1: true })
    h.api.updateUser.mockResolvedValue({})
    h.api.convert.mockResolvedValue({})
    h.api.unlock.mockResolvedValue({})
    h.api.bulkUpdate.mockResolvedValue({ failed: [] })
    h.api.updatePref.mockResolvedValue({})
    h.api.locations.mockResolvedValue({ items: [{ id: 'loc' }] })
    h.api.companies.mockResolvedValue({ items: [{ id: 'co' }] })
    h.api.roles.mockResolvedValue({ items: [{ id: 'role' }] })
    h.api.customScope.mockResolvedValue([
      { id: 3, name: 'scope' },
      { id: 4, name: 'off', enabled: false },
    ])
    h.api.getAvailableColumns.mockImplementation(() => h.state.available)
  })

  afterEach(() => {
    wrapper?.unmount()
    wrapper = null
  })

  describe('toolbar permissions and routes', () => {
    it.each([
      ['technician', ALL_PERMS, true, true],
      ['requester', ALL_PERMS, true, true],
      ['technician', ['admin.user.create'], true, false],
      ['technician', ['admin.user.update'], false, false],
      ['requester', [], false, false],
    ])('%s with %j: add=%s import=%s', async (userType, allowed, add, imp) => {
      await mount({ params: { userType }, allowed })
      const links = wrapper.findAllComponents({ name: 'FlotoLink' })
      const add_ = links.find((l) => l.attributes('id') === 'add-user-btn')
      const import_ = links.find((l) => l.attributes('id') === 'import-btn')
      expect(!!add_).toBe(add)
      expect(!!import_).toBe(imp)
      if (add) {
        expect(add_.props('to')).toMatchObject({
          module: 'users',
          name: 'create',
          params: { userType },
        })
      }
      if (imp) {
        expect(import_.props('to')).toMatchObject({
          module: 'import-csv-batch',
          params: { moduleName: userType },
        })
      }
    })

    it.each([
      [[], false, true],
      [[{ id: 1 }], true, true],
      [[{ id: 1 }], false, false],
    ])('export/download shown only with items and not anonymized', async (items, show) => {
      await mount({
        items,
        params: { userType: 'technician', filterType: show ? undefined : 'anonymized' },
        gdpr: true,
      })
      expect(wrapper.findComponent({ name: 'ExportDrawer' }).exists()).toBe(
        items.length > 0 && show
      )
      expect(wrapper.findComponent({ name: 'ExportButton' }).exists()).toBe(
        items.length > 0 && show
      )
    })

    it('refresh button refreshes the list', async () => {
      await mount()
      await wrapper.find('#refresh-btn').trigger('click')
      expect(h.refreshSpy).toHaveBeenCalled()
    })

    it('search bar change refreshes the list', async () => {
      await mount()
      find('FlotoSearchBar').vm.$emit('change')
      expect(h.refreshSpy).toHaveBeenCalled()
    })
  })

  describe('excluded search params', () => {
    it.each([
      ['technician', {}, ['vip', 'ldapUser']],
      ['technician', { msp: false }, ['companyIds', 'vip']],
      ['requester', { projectLicense: false }, ['roles', 'doNotDisturb', 'accessScopes']],
      ['requester', { projectLicense: true }, ['doNotDisturb', 'accessScopes']],
    ])('%s %j', async (userType, over, expected) => {
      await mount({ params: { userType }, ...over })
      const excluded = find('FlotoSearchBar').props('excludeSearchParams')
      expect(excluded).toEqual(expect.arrayContaining(expected))
      if (userType === 'requester' && over.projectLicense) {
        expect(excluded).not.toContain('roles')
      }
      if (userType === 'technician') expect(excluded).not.toContain('accessScopes')
      expect(find('FlotoSearchBar').props('isRequester')).toBe(userType === 'requester')
    })
  })

  describe('filter dropdown', () => {
    it.each([
      [false, false],
      [true, true],
    ])('gdpr=%s offers anonymized=%s', async (gdpr, has) => {
      await mount({ gdpr })
      const keys = find('FlotoDropdownPicker')
        .props('options')
        .map((o) => o.key)
      expect(keys.includes('anonymized')).toBe(has)
    })

    it('selecting a filter refreshes and sends it to the API; "all" clears it', async () => {
      await mount()
      const picker = find('FlotoDropdownPicker')
      picker.vm.$emit('update:modelValue', 'archived')
      await flushPromises()
      expect(h.refreshSpy).toHaveBeenCalledTimes(1)
      await wrapper.vm.getUsers(10, 0)
      expect(h.api.getUsers.mock.calls.at(-1)[1]).toEqual({ cxoUser: true, archived: true })
      picker.vm.$emit('update:modelValue', 'all')
      await wrapper.vm.getUsers(10, 0)
      expect(h.api.getUsers.mock.calls.at(-1)[1]).toEqual({ cxoUser: true })
    })

    it('opens on the page and filter restored from the store', async () => {
      await mount({
        params: { userType: 'technician', filterType: 'blocked' },
        pageData: { current: 4 },
      })
      expect(wrapper.findComponent({ name: 'FlotoCrudContainer' }).props()).toBeDefined()
      expect(wrapper.vm.currentPage).toBe(4)
      expect(find('FlotoDropdownPicker').props('modelValue')).toBe('blocked')
    })

    it('drops a stored filter that is no longer offered', async () => {
      await mount({ params: { userType: 'technician', filterType: 'anonymized' }, gdpr: false })
      expect(find('FlotoDropdownPicker').props('modelValue')).toBeUndefined()
    })

    it('persists the search and stores the chosen filter', async () => {
      await mount()
      expect(h.api.persistedSearch).toHaveBeenCalledWith('technician', { savedSearches: true })
      find('FlotoDropdownPicker').vm.$emit('update:modelValue', 'blocked')
      await flushPromises()
      expect(h.api.setListFilters).toHaveBeenCalledWith({ filterType: 'blocked' })
    })

    it('space on the filter trigger opens the dropdown instead of scrolling', async () => {
      await mount()
      const btn = wrapper.find('#all-btn')
      const click = vi.spyOn(btn.element, 'click')
      const ev = new KeyboardEvent('keydown', { key: ' ', cancelable: true })
      btn.element.dispatchEvent(ev)
      expect(ev.defaultPrevented).toBe(true)
      expect(click).toHaveBeenCalled()
      const other = new KeyboardEvent('keydown', { key: 'a', cancelable: true })
      btn.element.dispatchEvent(other)
      expect(other.defaultPrevented).toBe(false)
    })
  })

  describe('getUsers side loads', () => {
    it('sends qualification, paging and fullObject; stores the page', async () => {
      await mount()
      await wrapper.vm.getUsers(25, 50)
      expect(h.api.getUsers).toHaveBeenCalledWith(
        'technician',
        { cxoUser: true },
        { transformed: [{ id: 'crit' }] },
        25,
        50,
        { fullObject: true }
      )
      expect(h.api.setPageData).toHaveBeenCalledWith({ current: 3 })
    })

    it.each([
      ['technician', 1],
      ['requester', 0],
    ])('%s list fetches active technicians %i time(s) after loading', async (userType, calls) => {
      await mount({ params: { userType } })
      await wrapper.vm.getUsers(10, 0)
      await flushPromises()
      expect(h.api.activeTechs).toHaveBeenCalledTimes(calls)
    })

    it('loads locations, managers and companies for visible columns', async () => {
      h.state.columnKeys = ['locationId', 'managerId', 'companyId']
      h.state.available = h.state.columnKeys.map((k) => col(k))
      await mount()
      h.api.getUsers.mockResolvedValue({
        items: [
          { location: 10, managerId: 20, companyId: [30, 31] },
          { location: 11, managerId: 21, companyId: [32] },
        ],
      })
      await wrapper.vm.getUsers(10, 0)
      await flushPromises()
      expect(h.api.locations.mock.calls[0][0].quals[0]).toEqual([
        'id',
        'in',
        [10, 11],
        'long',
        'db',
      ])
      expect(h.api.getUsers).toHaveBeenCalledWith('requester', { ids: [20, 21] }, {}, 50, 0, {
        archived: true,
      })
      expect(h.api.companies).toHaveBeenCalledWith({ ids: [30, 31, 32] }, 50, 0, { archived: true })
      expect(wrapper.vm.locationList).toEqual([{ id: 'loc' }])
      expect(wrapper.vm.companyList).toEqual([{ id: 'co' }])
    })

    it('skips location/manager/company lookups on an empty page', async () => {
      h.state.columnKeys = ['locationId', 'managerId', 'companyId']
      h.state.available = h.state.columnKeys.map((k) => col(k))
      await mount()
      await wrapper.vm.getUsers(10, 0)
      expect(h.api.locations).not.toHaveBeenCalled()
      expect(h.api.companies).not.toHaveBeenCalled()
    })

    it.each([
      ['technician', undefined],
      ['requester', { userType: 'requester' }],
    ])('roles column for %s requests roles scoped to type', async (userType, extra) => {
      h.state.columnKeys = ['roles']
      h.state.available = [col('roles')]
      await mount({ params: { userType }, projectLicense: true })
      await wrapper.vm.getUsers(10, 0)
      expect(h.api.roles).toHaveBeenCalledWith(null, 1000, 0, { fullobject: false, ...extra })
    })

    it.each([
      ['technician', 1],
      ['requester', 0],
    ])('access scope column loads options only for technician (%s)', async (userType, calls) => {
      h.state.columnKeys = ['accessScopes']
      h.state.available = [col('accessScopes')]
      await mount({ params: { userType } })
      h.api.getUsers.mockResolvedValue({
        items: [
          { accessScopes: [3], groupAccessScopes: [{ scopes: [{ id: 4 }, { id: 3 }] }] },
          { accessScopes: [] },
        ],
      })
      await wrapper.vm.getUsers(10, 0)
      await flushPromises()
      expect(h.api.customScope).toHaveBeenCalledTimes(calls)
      if (calls) {
        expect(h.api.customScope).toHaveBeenCalledWith([3, 4])
        expect(wrapper.vm.customScopeOptions).toEqual([
          { id: 3, name: 'scope', text: 'scope', key: 3 },
        ])
      }
    })

    it('skips the access scope read when the page names no scope', async () => {
      h.state.columnKeys = ['accessScopes']
      h.state.available = [col('accessScopes')]
      await mount()
      h.api.getUsers.mockResolvedValue({ items: [{ accessScopes: [] }] })
      await wrapper.vm.getUsers(10, 0)
      expect(h.api.customScope).not.toHaveBeenCalled()
    })

    it('propagates a failed fetch to the caller', async () => {
      await mount()
      h.api.getUsers.mockRejectedValueOnce(new Error('boom'))
      await expect(wrapper.vm.getUsers(10, 0)).rejects.toThrow('boom')
      expect(h.api.setPageData).not.toHaveBeenCalled()
    })
  })

  describe('columns', () => {
    it('shows only the preferred columns that exist', async () => {
      h.state.columnKeys = ['email', 'ghost', 'name']
      await mount()
      expect(
        find('ListTable')
          .props('columns')
          .map((c) => c.key)
      ).toEqual(['email', 'name'])
    })

    it.each([
      [true, true],
      [false, false],
    ])('msp=%s keeps company column=%s', async (msp, kept) => {
      h.state.available = [col('name'), col('companyId')]
      await mount({ msp })
      const keys = find('ColumnSelector')
        .props('availableColumns')
        .map((c) => c.key)
      expect(keys.includes('companyId')).toBe(kept)
    })

    it('hides the roles column for requesters without project licence', async () => {
      h.state.available = [col('name'), col('roles')]
      await mount({ params: { userType: 'requester' }, projectLicense: false })
      expect(
        find('ColumnSelector')
          .props('availableColumns')
          .map((c) => c.key)
      ).toEqual(['name'])
    })

    it.each([[[]], [[constants.CMDB]]])('modules %j hide no access columns', async (modules) => {
      await mount({ modules })
      expect(h.api.getAvailableColumns.mock.calls[0][2]).toEqual([])
    })

    it('saving column preferences persists them then refreshes', async () => {
      await mount()
      find('ColumnSelector').vm.$emit('change', [{ key: 'name' }, { key: 'email' }])
      await flushPromises()
      expect(h.api.updatePref).toHaveBeenCalledWith({
        moduleName: 'technician',
        columns: ['name', 'email'],
      })
      expect(h.refreshSpy).toHaveBeenCalled()
    })
  })

  describe('row actions', () => {
    const rows = async (item, over = {}) => {
      h.state.items = [{ ...baseItem, ...item }]
      await mount(over)
    }
    const dels = () => wrapper.findAll('.del').map((d) => d.attributes('data-msg'))

    it.each([
      [
        'active technician',
        {},
        ['confirm_archive_technician', 'confirm_block_item', 'confirm_archive_technician'],
      ],
      [
        'active requester',
        { userType: 'requester' },
        ['confirm_convert_requester', 'confirm_block_item', 'confirm_archive_item'],
      ],
      [
        'blocked',
        { blocked: true },
        ['confirm_archive_technician', 'confirm_unblock_item', 'confirm_archive_technician'],
      ],
      [
        'locked',
        { locked: true },
        [
          'confirm_archive_technician',
          'confirm_unlock',
          'confirm_block_item',
          'confirm_archive_technician',
        ],
      ],
      ['not deletable', { canDelete: false }, []],
      ['archived', { archived: true }, []],
    ])('%s technician confirm buttons', async (_n, item, expected) => {
      await rows(item, item.userType === 'requester' ? { params: { userType: 'requester' } } : {})
      expect(dels()).toEqual(expected)
    })

    it('without any permission only the view drawer remains', async () => {
      await rows({ locked: true, archived: false }, { allowed: [] })
      expect(dels()).toEqual([])
      expect(
        wrapper
          .findAllComponents({ name: 'FlotoLink' })
          .filter((l) => l.props('to')?.name === 'edit')
      ).toHaveLength(0)
    })

    it('edit link carries id and user type only; the filter stays in the page store', async () => {
      await rows({}, { params: { userType: 'technician', filterType: 'verified' } })
      const edit = wrapper
        .findAllComponents({ name: 'FlotoLink' })
        .find((l) => l.props('to')?.name === 'edit')
      expect(edit.props('to')).toMatchObject({
        params: { id: 7, userType: 'technician' },
      })
      expect(edit.props('to').params).not.toHaveProperty('filterType')
    })

    it('verify email shown only for unverified, loginable, non-archived users with permission', async () => {
      await rows({ verified: false, allowToLogin: true })
      await wrapper.find('#verify-technician-bob').trigger('click')
      expect(h.api.sendVerification).toHaveBeenCalledWith(7)
      wrapper.unmount()
      await rows({ verified: false, allowToLogin: false })
      expect(wrapper.find('#verify-technician-bob').exists()).toBe(false)
      wrapper.unmount()
      await rows({ verified: false, allowToLogin: true }, { allowed: [] })
      expect(wrapper.find('#verify-technician-bob').exists()).toBe(false)
    })

    it('archive confirm removes the row through the container', async () => {
      await rows({})
      await wrapper.find('#delete-technician-bob').trigger('click')
      expect(h.removeSpy).toHaveBeenCalledWith(expect.objectContaining({ id: 7 }))
    })

    it('block confirm sends the toggled flag with a block message and resets the list', async () => {
      await rows({ blocked: false })
      await wrapper.findAll('.del')[1].trigger('click')
      await flushPromises()
      expect(h.api.updateUser).toHaveBeenCalledWith(
        'technician',
        { blocked: true, id: 7 },
        'blocked_successfully'
      )
      expect(h.resetSpy).toHaveBeenCalled()
    })

    it('unblock confirm uses the unblock message', async () => {
      await rows({ blocked: true })
      await wrapper.findAll('.del')[1].trigger('click')
      await flushPromises()
      expect(h.api.updateUser).toHaveBeenCalledWith(
        'technician',
        { blocked: false, id: 7 },
        'unblocked_successfully'
      )
    })

    it('unlock confirm calls the unlock API then resets', async () => {
      await rows({ locked: true })
      await wrapper.findAll('.del')[1].trigger('click')
      await flushPromises()
      expect(h.api.unlock).toHaveBeenCalledWith(7)
      expect(h.resetSpy).toHaveBeenCalled()
    })

    it('convert confirm flips technician to requester', async () => {
      await rows({})
      await wrapper.findAll('.del')[0].trigger('click')
      await flushPromises()
      expect(h.api.convert).toHaveBeenCalledWith(
        'technician',
        expect.objectContaining({ id: 7, userType: 'requester' })
      )
      expect(h.resetSpy).toHaveBeenCalled()
    })

    it('set-password change is sent without a toast message', async () => {
      await rows({ canSetPassword: true })
      await wrapper.findComponent({ name: 'RequesterSetPasswordPopover' }).props('updateFn')({
        password: 'p',
      })
      expect(h.api.updateUser).toHaveBeenCalledWith('technician', { id: 7, password: 'p' }, '')
    })

    it('archived rows offer restore and clear; clear sends blanked fields', async () => {
      await rows({ archived: true })
      expect(wrapper.find('.restore').exists()).toBe(true)
      await wrapper.findComponent({ name: 'ClearDetails' }).props('bulkClearDetailsItems')([
        'phone',
        'mobile',
      ])
      expect(h.api.bulkUpdate).toHaveBeenCalledWith(
        'technician',
        [7],
        { phone: '', mobile: '' },
        true
      )
    })

    it('archived rows hide restore/clear without permission', async () => {
      await rows({ archived: true }, { allowed: [] })
      expect(wrapper.find('.restore').exists()).toBe(false)
      expect(wrapper.find('.clear').exists()).toBe(false)
    })

    it('super admin sees change-admin only for the super admin row', async () => {
      await rows({ isSuperAdmin: true }, { user: { superAdminRole: true } })
      expect(wrapper.find('.change-admin').exists()).toBe(true)
      wrapper.unmount()
      await rows({ isSuperAdmin: true }, { user: { superAdminRole: false } })
      expect(wrapper.find('.change-admin').exists()).toBe(false)
    })

    it('row click area toggles selection', async () => {
      await rows({})
      await wrapper.find('td').trigger('click')
      expect(h.toggleSpy).toHaveBeenCalled()
    })
  })

  describe('anonymized filter', () => {
    const anon = { params: { userType: 'technician', filterType: 'anonymized' }, gdpr: true }

    it.each([
      [{ archived: true }, true],
      [{ archived: true, anonymizeStatus: 'failed' }, true],
      [{ archived: true, anonymizeStatus: 'done' }, false],
      [{ archived: false }, false],
    ])('anonymize button for %j shown=%s', async (item, shown) => {
      h.state.items = [{ ...baseItem, ...item }]
      await mount(anon)
      expect(wrapper.find('.anon').exists()).toBe(shown)
      expect(wrapper.find('.del').exists()).toBe(false)
    })

    it('hides selection, enables the status column and shows the status', async () => {
      h.state.items = [{ ...baseItem, archived: true, anonymizeStatus: 'done' }]
      await mount(anon)
      const table = find('ListTable')
      expect(table.props('selectable')).toBe(false)
      expect(table.props('hasStatus')).toBe(true)
      expect(wrapper.text()).toContain('done')
    })

    it('no anonymize button without gdpr permission', async () => {
      h.state.items = [{ ...baseItem, archived: true }]
      await mount({ ...anon, allowed: [] })
      expect(wrapper.find('.anon').exists()).toBe(false)
    })
  })

  describe('bulk actions', () => {
    it('passes permissions and filter to bulk actions', async () => {
      await mount({
        allowed: ['admin.user.archive_user', 'admin.user.update'],
        params: { userType: 'requester', filterType: 'archived' },
      })
      expect(find('BulkActions').props()).toMatchObject({
        type: 'requester',
        filter: 'archived',
        canArchiveUser: true,
        canEditUser: true,
        canRestoreUser: false,
        canBlockUnblockUser: false,
        canUnlockUser: false,
        canClearUser: false,
        canConvertUser: false,
      })
    })

    it('bulk errors show an alert that the close icon dismisses', async () => {
      await mount()
      find('BulkActions').vm.$emit('bulk-update-error', [{ id: 1 }, { id: 2 }])
      await flushPromises()
      expect(wrapper.find('.bulk-update-alert').text()).toContain('bulk_update_error')
      await wrapper.findAll('.alert i').at(-1).trigger('click')
      expect(wrapper.find('.bulk-update-alert').exists()).toBe(false)
    })

    it('failed clear-details responses are mapped to listed rows and shown', async () => {
      h.state.items = [{ ...baseItem, archived: true, displayName: 'Bob D' }]
      await mount()
      h.api.bulkUpdate.mockResolvedValueOnce({ failed: [{ id: 7, reason: 'x' }, { id: 99 }] })
      await wrapper.vm.handleClearDetails(['phone'], 7)
      expect(wrapper.vm.bulkUpdateErrors).toEqual([
        { id: 7, reason: 'x', subject: 'Bob D', name: 'bob' },
      ])
    })

    it.each([
      [[], 7],
      [['phone'], null],
    ])('clear details without fields/id does nothing', async (fields, id) => {
      await mount()
      await wrapper.vm.handleClearDetails(fields, id)
      expect(h.api.bulkUpdate).not.toHaveBeenCalled()
    })
  })

  describe('export and download payloads', () => {
    it('export numbers the chosen columns and applies the active filter', async () => {
      await mount({ params: { userType: 'technician', filterType: 'archived' } })
      await wrapper.vm.handleExportSubmit({
        exportFormat: 'csv',
        enabled: true,
        protectedPassword: 'abc',
        columns: ['name', 'email'],
      })
      expect(h.api.exportUsers).toHaveBeenCalledWith(
        { archived: true },
        { transformed: [{ id: 'crit' }] },
        {
          model: 'technician',
          exportFormat: 'csv',
          enabled: true,
          attachmentPassword: 'enc(abc)',
          columns: [
            { propKey: 'name', orderNumber: 1 },
            { propKey: 'email', orderNumber: 2 },
          ],
        }
      )
    })

    it.each([
      [{ enabled: true }, 'enc(stored-pass)'],
      [{ enabled: false, protectedPassword: 'abc' }, ''],
    ])('attachment password for %j is %s', async (data, expected) => {
      await mount()
      await wrapper.vm.handleExportSubmit({ exportFormat: 'excel', columns: [], ...data })
      expect(h.api.exportUsers.mock.calls[0][2].attachmentPassword).toBe(expected)
      expect(h.api.exportUsers.mock.calls[0][0]).toEqual({})
    })

    it('download sends visible columns, filter and qualification', async () => {
      h.state.columnKeys = ['name', 'email']
      await mount({ params: { userType: 'technician', filterType: 'blocked' } })
      await wrapper.vm.handleDownloadUserd({ exportFormat: 'excel', enabled: false })
      expect(h.api.download).toHaveBeenCalledWith(
        'technician',
        { blocked: true },
        {
          model: 'technician',
          exportFormat: 'excel',
          enabled: false,
          attachmentPassword: '',
          columns: [
            { propKey: 'name', orderNumber: 1 },
            { propKey: 'email', orderNumber: 2 },
          ],
          qualification: { transformed: [{ id: 'crit' }] },
        }
      )
    })
  })

  describe('convert eligibility', () => {
    it.each([
      ['requester', { userType: 'requester', email: 'a@b.c' }, true],
      ['requester', { userType: 'requester', userLogOnName: 'bob' }, true],
      ['requester', { userType: 'requester' }, false],
      ['requester', { userType: 'requester', email: 'a@b.c', archived: true }, false],
      ['requester', { userType: 'technician' }, false],
      ['technician', { userType: 'technician' }, true],
      ['technician', { userType: 'technician', archived: true }, false],
    ])('%s list, %j -> %s', async (userType, item, expected) => {
      await mount({ params: { userType } })
      expect(wrapper.vm.isConvertUserEnable(item)).toBe(expected)
    })

    it('converting a requester sends a technician payload and refreshes', async () => {
      await mount({ params: { userType: 'requester' } })
      const refresh = vi.fn()
      await wrapper.vm.convertUser({ id: 2, userType: 'requester' }, refresh)
      expect(h.api.convert).toHaveBeenCalledWith('requester', { id: 2, userType: 'technician' })
      expect(refresh).toHaveBeenCalled()
    })
  })

  describe('socket and list events', () => {
    it('refetches active technicians 250ms after the socket connects', async () => {
      vi.useFakeTimers()
      try {
        await mount()
        h.bus.handlers.socket_connected()
        vi.advanceTimersByTime(249)
        expect(h.api.activeTechs).not.toHaveBeenCalled()
        vi.advanceTimersByTime(1)
        await flushPromises()
        expect(wrapper.vm.loggedInTechnicians).toEqual({ 1: true })
      } finally {
        vi.useRealTimers()
      }
    })

    it('requester list never loads technicians on socket connect', async () => {
      vi.useFakeTimers()
      try {
        await mount({ params: { userType: 'requester' } })
        h.bus.handlers.socket_connected()
        vi.advanceTimersByTime(300)
        expect(h.api.activeTechs).not.toHaveBeenCalled()
      } finally {
        vi.useRealTimers()
      }
    })

    it('stops listening to the socket on unmount', async () => {
      await mount()
      wrapper.unmount()
      expect(h.bus.handlers.socket_connected).toBeUndefined()
    })

    it('received items are stored as list ids for detail navigation', async () => {
      await mount()
      wrapper.vm.handleNewItemsReceived([{ id: 1 }, { id: 5 }])
      expect(h.api.setListIds).toHaveBeenCalledWith([1, 5])
    })

    it('requester has no list-id setter, so received items are ignored', async () => {
      await mount({ params: { userType: 'requester' } })
      expect(() => wrapper.vm.handleNewItemsReceived([{ id: 1 }])).not.toThrow()
      expect(h.api.setListIds).not.toHaveBeenCalled()
    })

    it('page change in the container clears bulk errors', async () => {
      await mount()
      wrapper.vm.handleBulkUpdateErrors([{ id: 1 }])
      wrapper.findComponent({ name: 'FlotoCrudContainer' }).vm.$emit('pageChange')
      expect(wrapper.vm.bulkUpdateErrors).toBe(null)
    })

    it('delete and update go to the API for the current user type', async () => {
      await mount({ params: { userType: 'requester' } })
      wrapper.vm.deleteUser({ id: 9 })
      expect(h.api.deleteUser).toHaveBeenCalledWith('requester', 9)
    })
  })
})
