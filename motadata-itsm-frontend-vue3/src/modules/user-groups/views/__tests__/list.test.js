import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const { mockFetchRequesterGroups, mockFetchTechnicianGroups } = vi.hoisted(() => ({
  mockFetchRequesterGroups: vi.fn(),
  mockFetchTechnicianGroups: vi.fn(),
}))
vi.mock('@/state/user-group/helpers', () => ({
  useUserGroupMethods: () => ({
    fetchRequesterGroups: mockFetchRequesterGroups,
    fetchTechnicianGroups: mockFetchTechnicianGroups,
  }),
}))

const mockGroupType = { value: 'technician' }
const mockSearchTerm = { value: '' }

// Hoisted: records every getModuleRoute call made at render time so tests
// can assert on route args captured during component setup.
const mockGetModuleRoute = vi.hoisted(() => vi.fn(() => null))

vi.mock('vue-router', () => ({
  useRoute: () => ({
    params: { groupType: mockGroupType.value },
  }),
  useRouter: () => ({ push: vi.fn() }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: (module, route, args) =>
      mockGetModuleRoute(module, route, args) || {
        name: `admin.${module}.${route}`,
        params: args?.params || {},
      },
  }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    user: { value: { id: 1, name: 'Test User' } },
  }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    attachmentPassword: { value: 'defaultPass' },
  }),
}))

vi.mock('@/utils/password', () => ({
  getEncryptedPassword: vi.fn((v) => `enc_${v}`),
}))

vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((...args) => ({ type: 'rel', args })),
  buildFlatQualificationStructure: vi.fn((q) => ({ flat: q })),
}))

const mockGetGroupsApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
const mockDeleteGroupApi = vi.fn().mockResolvedValue({})
const mockExportDataApi = vi.fn().mockResolvedValue({})

vi.mock('../../user-groups-api', () => ({
  getGroupsApi: (...args) => mockGetGroupsApi(...args),
  deleteGroupApi: (...args) => mockDeleteGroupApi(...args),
  exportDataApi: (...args) => mockExportDataApi(...args),
}))

const mockResolveAccessScopes = vi.fn().mockResolvedValue([])
vi.mock('@/state/access-scope/helpers', () => ({
  useAccessScopeMethods: () => ({
    resolveAccessScopesNow: (...args) => mockResolveAccessScopes(...args),
  }),
}))

const mockDownloadApi = vi.fn().mockResolvedValue({})
vi.mock('@/modules/reports/reports-api', () => ({
  downloadApi: (...args) => mockDownloadApi(...args),
}))

vi.mock('@/modules/reports/components/export-button.vue', () => ({
  default: {
    name: 'ExportButton',
    template: '<div class="stub-ExportButton"><slot /><slot name="trigger" /></div>',
  },
}))

vi.mock('@/components/users-avatar-list.vue', () => ({
  default: { name: 'UsersAvatarList', template: '<div class="stub-UsersAvatarList" />' },
}))

vi.mock('@/modules/organization/components/admin-audit/admin-audit-drawer.vue', () => ({
  default: {
    name: 'AdminAuditDrwawer',
    template:
      '<div class="stub-AdminAuditDrwawer"><slot /><slot name="trigger" /><slot name="title" /></div>',
  },
}))

import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@/data/qualification'
import ListView from '../list.vue'

describe('views/list.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockGroupType.value = 'technician'
  })

  const extraStubs = {
    AdminPage: {
      name: 'AdminPage',
      template: '<div class="stub-AdminPage"><slot /></div>',
      props: ['removeScroll'],
    },
    FlotoCrudContainer: {
      name: 'FlotoCrudContainer',
      template:
        '<div class="stub-FlotoCrudContainer"><slot name="add-controls" :items="[]" :refreshList="() => {}" /><slot name="name" :item="{}" /><slot name="users" :item="{users:[]}" /><slot name="actions" :item="{}" :remove="() => {}" /></div>',
    },
  }

  const mountList = () => shallowMount(ListView, { global: { stubs: extraStubs } })

  // ── Rendering ──────────────────────────────────────────────
  it('renders AdminPage wrapper', () => {
    const wrapper = mountList()
    expect(wrapper.find('.stub-AdminPage').exists()).toBe(true)
  })

  it('renders FlotoCrudContainer', () => {
    const wrapper = mountList()
    expect(wrapper.find('.stub-FlotoCrudContainer').exists()).toBe(true)
  })

  // ── tableColumns ───────────────────────────────────────────
  it('includes users column for technician groupType', () => {
    mockGroupType.value = 'technician'
    const wrapper = mountList()
    const cols = wrapper.vm.$.setupState.tableColumns
    expect(cols.some((c) => c.key === 'users')).toBe(true)
  })

  it('omits users column for requester groupType', () => {
    mockGroupType.value = 'requester'
    const wrapper = mountList()
    const cols = wrapper.vm.$.setupState.tableColumns
    expect(cols.some((c) => c.key === 'users')).toBe(false)
  })

  it('always includes name, description, and actions columns', () => {
    const wrapper = mountList()
    const cols = wrapper.vm.$.setupState.tableColumns
    const keys = cols.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('description')
    expect(keys).toContain('actions')
  })

  // ── Access scope column ────────────────────────────────────
  // Without options, every row's picker would fetch the whole scope list itself.
  it('reads only the scopes a page holds, once for every row picker', async () => {
    const scopes = [
      { id: 10, name: 'Ops' },
      { id: 11, name: 'IT' },
    ]
    mockResolveAccessScopes.mockResolvedValueOnce(scopes)
    mockGetGroupsApi.mockResolvedValueOnce({
      items: [{ accessScopes: [10, 11] }, { accessScopes: [10] }],
      total: 2,
    })
    const twoRows =
      '<div><slot name="accessScopes" :item="{ accessScopes: [10, 11] }" /><slot name="accessScopes" :item="{ accessScopes: [10] }" /></div>'
    const wrapper = shallowMount(ListView, {
      global: { stubs: { ...extraStubs, FlotoCrudContainer: { template: twoRows } } },
    })
    expect(mockResolveAccessScopes).not.toHaveBeenCalled()

    await wrapper.vm.$.setupState.getGroups(10, 0)
    await flushPromises()

    expect(mockResolveAccessScopes).toHaveBeenCalledTimes(1)
    expect(mockResolveAccessScopes).toHaveBeenCalledWith([10, 11])
    const pickers = wrapper.findAllComponents({ name: 'AccessScopePicker' })
    expect(pickers).toHaveLength(2)
    pickers.forEach((picker) => expect(picker.props('options')).toEqual(scopes))
  })

  // An `id in []` read would answer with every scope.
  it('reads no access scopes for a page whose groups hold none', async () => {
    mockGetGroupsApi.mockResolvedValueOnce({ items: [{ accessScopes: [] }, {}], total: 2 })
    const wrapper = mountList()
    await wrapper.vm.$.setupState.getGroups(10, 0)
    expect(mockResolveAccessScopes).not.toHaveBeenCalled()
  })

  it('reads no access scopes for requester groups', async () => {
    mockGroupType.value = 'requester'
    mockGetGroupsApi.mockResolvedValueOnce({ items: [{ accessScopes: [10] }], total: 1 })
    const wrapper = mountList()
    await wrapper.vm.$.setupState.getGroups(10, 0)
    expect(mockResolveAccessScopes).not.toHaveBeenCalled()
  })

  // The store resolves disabled scopes too, for the Assign tab; the list shows enabled ones.
  it('leaves disabled scopes out of the row options', async () => {
    mockGetGroupsApi.mockResolvedValueOnce({ items: [{ accessScopes: [10, 12] }], total: 1 })
    mockResolveAccessScopes.mockResolvedValueOnce([
      { id: 10, name: 'Ops', enabled: true },
      { id: 12, name: 'Old', enabled: false },
    ])
    const wrapper = mountList()

    await wrapper.vm.$.setupState.getGroups(25, 0)
    await flushPromises()

    expect(wrapper.vm.$.setupState.accessScopeOptions.map((s) => s.id)).toEqual([10])
  })

  it('swaps the row options for the next page scopes', async () => {
    mockGetGroupsApi
      .mockResolvedValueOnce({ items: [{ accessScopes: [10] }], total: 2 })
      .mockResolvedValueOnce({ items: [{ accessScopes: [11] }], total: 2 })
    mockResolveAccessScopes
      .mockResolvedValueOnce([{ id: 10, name: 'Ops' }])
      .mockResolvedValueOnce([{ id: 11, name: 'IT' }])
    const wrapper = mountList()
    const { getGroups } = wrapper.vm.$.setupState

    await getGroups(1, 0)
    await flushPromises()
    await getGroups(1, 1)
    await flushPromises()

    expect(mockResolveAccessScopes).toHaveBeenLastCalledWith([11])
    expect(wrapper.vm.$.setupState.accessScopeOptions).toEqual([{ id: 11, name: 'IT' }])
  })

  // Paging (or searching) faster than the scope read answers: page 1's late answer must not
  // replace the names page 2 is showing.
  it('keeps the latest page scopes when an earlier read answers last', async () => {
    let answerPage1
    let answerPage2
    mockGetGroupsApi
      .mockResolvedValueOnce({ items: [{ accessScopes: [10] }], total: 2 })
      .mockResolvedValueOnce({ items: [{ accessScopes: [11] }], total: 2 })
    mockResolveAccessScopes
      .mockReturnValueOnce(new Promise((resolve) => (answerPage1 = resolve)))
      .mockReturnValueOnce(new Promise((resolve) => (answerPage2 = resolve)))
    const wrapper = mountList()
    const { getGroups } = wrapper.vm.$.setupState
    await getGroups(1, 0)
    await getGroups(1, 1)

    answerPage2([{ id: 11, name: 'IT' }])
    await flushPromises()
    answerPage1([{ id: 10, name: 'Ops' }])
    await flushPromises()

    expect(wrapper.vm.$.setupState.accessScopeOptions).toEqual([{ id: 11, name: 'IT' }])
  })

  it('hands the list the page it fetched, unchanged', async () => {
    const page = { items: [{ id: 1, accessScopes: [10] }], total: 1 }
    mockGetGroupsApi.mockResolvedValueOnce(page)
    const wrapper = mountList()

    await expect(wrapper.vm.$.setupState.getGroups(10, 0)).resolves.toBe(page)
  })

  it('reads no access scopes when a page comes back without items', async () => {
    mockGetGroupsApi.mockResolvedValueOnce({})
    const wrapper = mountList()

    await expect(wrapper.vm.$.setupState.getGroups(10, 0)).resolves.toEqual({})
    expect(mockResolveAccessScopes).not.toHaveBeenCalled()
  })

  // ── getGroups ──────────────────────────────────────────────
  it('getGroups calls getGroupsApi with current groupType', async () => {
    mockGroupType.value = 'technician'
    const wrapper = mountList()
    await wrapper.vm.$.setupState.getGroups(10, 0)
    expect(mockGetGroupsApi).toHaveBeenCalledWith('technician', expect.any(Object), 10, 0)
  })

  it('getGroups passes empty quals when searchTerm is blank', async () => {
    const wrapper = mountList()
    await wrapper.vm.$.setupState.getGroups(10, 0)
    expect(buildRelationalQualificationStructure).not.toHaveBeenCalled()
    expect(mockGetGroupsApi).toHaveBeenCalledWith(expect.any(String), { quals: [] }, 10, 0)
  })

  it('getGroups builds name-contains qual when searchTerm is set', async () => {
    const wrapper = mountList()
    wrapper.vm.$.setupState.searchTerm = 'alice'
    await wrapper.vm.$.setupState.getGroups(10, 0)
    expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
      'name',
      'contains',
      'alice',
      'string',
      'db'
    )
    const call = mockGetGroupsApi.mock.calls[0]
    expect(call[1].quals).toHaveLength(1)
  })

  // ── deleteGroup ────────────────────────────────────────────
  it('deleteGroup calls deleteGroupApi with groupType and id', async () => {
    mockGroupType.value = 'technician'
    const wrapper = mountList()
    await wrapper.vm.$.setupState.deleteGroup({ id: 42 })
    expect(mockDeleteGroupApi).toHaveBeenCalledWith('technician', 42)
  })

  // ── handleExportSubmit ─────────────────────────────────────
  it('handleExportSubmit calls exportDataApi with model=user_group', async () => {
    const wrapper = mountList()
    await wrapper.vm.$.setupState.handleExportSubmit({ exportFormat: 'excel', enabled: false })
    expect(mockExportDataApi).toHaveBeenCalledWith(
      expect.objectContaining({ model: 'user_group', exportFormat: 'excel' })
    )
  })

  it('handleExportSubmit includes groupType-based groupType qual', async () => {
    mockGroupType.value = 'technician'
    const wrapper = mountList()
    await wrapper.vm.$.setupState.handleExportSubmit({ exportFormat: 'csv', enabled: false })
    expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
      'groupType',
      'in',
      ['technician'],
      'enum',
      'db'
    )
  })

  it('handleExportSubmit includes name/description/users in columns', async () => {
    const wrapper = mountList()
    await wrapper.vm.$.setupState.handleExportSubmit({ exportFormat: 'excel', enabled: false })
    const reqData = mockExportDataApi.mock.calls[0][0]
    const propKeys = reqData.columns.map((c) => c.propKey)
    expect(propKeys).toContain('user_group.name')
    expect(propKeys).toContain('user_group.description')
    expect(propKeys).toContain('users')
  })

  // ── handleDownloadUserd ────────────────────────────────────
  it('handleDownloadUserd calls downloadApi with user_group model', async () => {
    const wrapper = mountList()
    await wrapper.vm.$.setupState.handleDownloadUserd({ exportFormat: 'excel', enabled: false })
    expect(mockDownloadApi).toHaveBeenCalledWith(
      'user_group',
      expect.objectContaining({ model: 'user_group', exportFormat: 'excel' })
    )
  })

  // ── Bulk group import trigger (BGI / Improvement 41969) ──
  const mountWithToolbar = () =>
    shallowMount(ListView, {
      global: {
        // setup.js registers AdminPage/FlotoCrudContainer as global *stubs*,
        // which win over global.components — so the slot-rendering hosts must
        // be passed as stubs or every ancestor swallows #import-btn.
        stubs: {
          // All slot ancestors of #import-btn must render their slots
          AdminPage: {
            name: 'AdminPage',
            template: '<div class="admin-host"><slot /></div>',
            props: ['removeScroll'],
          },
          FlotoCrudContainer: {
            name: 'FlotoCrudContainer',
            template:
              '<div class="crud-host"><slot name="add-controls" :items="[]" :refreshList="() => {}" /></div>',
          },
          MRow: { name: 'MRow', template: '<div><slot /></div>' },
          MCol: { name: 'MCol', template: '<div><slot /></div>' },
          FlotoLink: { name: 'FlotoLink', template: '<a><slot /></a>' },
        },
      },
    })

  it('renders import trigger routed to import-csv-batch/user_group', () => {
    const wrapper = mountWithToolbar()
    expect(wrapper.find('#import-btn').exists()).toBe(true)
    expect(mockGetModuleRoute).toHaveBeenCalledWith(
      'import-csv-batch',
      '',
      expect.objectContaining({ params: { moduleName: 'user_group' } })
    )
  })

  it('import trigger carries userType from route groupType param', () => {
    mockGroupType.value = 'requester'
    const wrapper = mountWithToolbar()
    expect(wrapper.find('#import-btn').exists()).toBe(true)
    expect(mockGetModuleRoute).toHaveBeenCalledWith(
      'import-csv-batch',
      '',
      expect.objectContaining({
        params: { moduleName: 'user_group' },
        query: { userType: 'requester' },
      })
    )
  })

  describe('rendered rows and toolbar', () => {
    const mockRemove = vi.fn()
    const mockRefresh = vi.fn()
    const rows = [
      { id: 1, name: 'Alpha', users: [], canDelete: true },
      { id: 2, name: 'Beta', users: [{ id: 9 }], canDelete: false },
    ]
    const CrudStub = {
      name: 'FlotoCrudContainer',
      props: ['fetchFn', 'deleteFn', 'columns'],
      data: () => ({ rows }),
      methods: { remove: (...a) => mockRemove(...a), refresh: (...a) => mockRefresh(...a) },
      template: `<div class="crud">
        <slot name="add-controls" :items="rows" :refreshList="refresh" />
        <div v-for="r in rows" :key="r.id" class="row">
          <slot name="name" :item="r" /><slot name="users" :item="r" />
          <slot name="actions" :item="r" :remove="() => remove(r.id)" />
        </div>
      </div>`,
    }
    const FlotoLinkStub = { name: 'FlotoLink', template: '<a class="lnk"><slot /></a>' }
    const mountRows = () =>
      mount(ListView, {
        global: {
          stubs: {
            AdminPage: { template: '<div><slot /></div>' },
            FlotoCrudContainer: CrudStub,
            FlotoLink: FlotoLinkStub,
            MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
            FlotoDeleteBtn: {
              name: 'FlotoDeleteBtn',
              emits: ['confirm'],
              template: '<span class="del" />',
            },
          },
        },
      })

    it('renders each row, with no-user text or an avatar list', () => {
      const wrapper = mountRows()
      expect(wrapper.text()).toContain('Alpha')
      expect(wrapper.text()).toContain('Beta')
      expect(wrapper.text()).toContain('no_user_assigned')
      expect(wrapper.findAllComponents({ name: 'UsersAvatarList' })).toHaveLength(1)
    })

    it('hides the delete button when the group cannot be deleted', () => {
      const wrapper = mountRows()
      const dels = wrapper.findAllComponents({ name: 'FlotoDeleteBtn' })
      expect(dels[0].classes()).not.toContain('invisible')
      expect(dels[1].classes()).toContain('invisible')
    })

    it('confirming delete calls the row remove callback', () => {
      const wrapper = mountRows()
      wrapper.findAllComponents({ name: 'FlotoDeleteBtn' })[0].vm.$emit('confirm')
      expect(mockRemove).toHaveBeenCalledWith(1)
    })

    it('search input updates the term used by getGroups and refreshes the list', async () => {
      const wrapper = mountRows()
      const input = wrapper.findComponent({ name: 'MInput' })
      input.vm.$emit('update:modelValue', 'abc')
      input.vm.$emit('change')
      await wrapper.vm.$nextTick()
      expect(mockRefresh).toHaveBeenCalled()
      await wrapper.vm.$.setupState.getGroups(10, 0)
      expect(mockGetGroupsApi).toHaveBeenCalledWith(
        'technician',
        { quals: [expect.objectContaining({ type: 'rel' })] },
        10,
        0
      )
    })

    it('export and download include the name qualification when searching', async () => {
      const wrapper = mountRows()
      wrapper.vm.$.setupState.searchTerm = 'abc'
      await wrapper.vm.$.setupState.handleExportSubmit({ exportFormat: 'csv', enabled: true })
      await wrapper.vm.$.setupState.handleDownloadUserd({ exportFormat: 'csv', enabled: true })
      const flatCalls = buildFlatQualificationStructure.mock.calls
      expect(flatCalls[0][0]).toHaveLength(2)
      expect(flatCalls[1][0]).toHaveLength(2)
      expect(mockDownloadApi).toHaveBeenCalledWith(
        'user_group',
        expect.objectContaining({ attachmentPassword: 'enc_defaultPass' })
      )
    })

    it('uses the protected password when export is enabled with one', async () => {
      const wrapper = mountRows()
      await wrapper.vm.$.setupState.handleExportSubmit({
        exportFormat: 'excel',
        enabled: true,
        protectedPassword: 'secret',
      })
      expect(mockExportDataApi).toHaveBeenCalledWith(
        expect.objectContaining({ attachmentPassword: 'enc_secret' })
      )
      await wrapper.vm.$.setupState.handleExportSubmit({ exportFormat: 'excel', enabled: false })
      expect(mockExportDataApi).toHaveBeenLastCalledWith(
        expect.objectContaining({ attachmentPassword: '' })
      )
    })

    it('export buttons route submit and download to their handlers', async () => {
      const wrapper = mountRows()
      const buttons = wrapper.findAllComponents({ name: 'ExportButton' })
      expect(buttons).toHaveLength(2)
      buttons[0].vm.$emit('submit', { exportFormat: 'excel', enabled: false })
      expect(mockExportDataApi).toHaveBeenCalled()
      await buttons[1].vm.$attrs['download-fn']({ exportFormat: 'excel', enabled: false })
      expect(mockDownloadApi).toHaveBeenCalled()
    })

    it('deleting refreshes the cached group list for the matching type', async () => {
      mockGroupType.value = 'requester'
      let wrapper = mountRows()
      const res = await wrapper.vm.$.setupState.deleteGroup({ id: 3 })
      expect(res).toEqual({})
      expect(mockFetchRequesterGroups).toHaveBeenCalledWith({ force: true })
      expect(mockFetchTechnicianGroups).not.toHaveBeenCalled()
      mockGroupType.value = 'technician'
      wrapper = mountRows()
      await wrapper.vm.$.setupState.deleteGroup({ id: 3 })
      expect(mockFetchTechnicianGroups).toHaveBeenCalledWith({ force: true })
    })

    it('does not refresh group caches for an unknown group type', async () => {
      mockGroupType.value = 'other'
      const wrapper = mountRows()
      await wrapper.vm.$.setupState.deleteGroup({ id: 3 })
      expect(mockFetchRequesterGroups).not.toHaveBeenCalled()
      expect(mockFetchTechnicianGroups).not.toHaveBeenCalled()
    })
  })
})
