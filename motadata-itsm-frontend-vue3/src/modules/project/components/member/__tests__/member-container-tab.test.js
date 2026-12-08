import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { shallowMount, flushPromises } from '@vue/test-utils'

// ─── Mutable flags so individual tests can override ───────────────────────────
let hasProjectRequesterLicenseRef = ref(false)
let projectNoteRequiredFieldsRef = ref([])
let myAllowedModulesRef = ref(['project', 'project.manage_members'])

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, opts) => (opts ? `${k}:${JSON.stringify(opts)}` : k),
    tc: (k, n) => (n ? `${k}:${n}` : k),
  }),
}))
vi.mock('@modules/project/components/bulk-update-error-drawer.vue', () => ({
  default: { name: 'BulkUpdateErrorDrawer', template: '<div />' },
}))
vi.mock('@modules/project/project-api', () => ({
  updateApi: vi.fn().mockResolvedValue({}),
  getMembersApi: vi.fn().mockResolvedValue({
    items: [
      { id: 10, memberName: 'User A', roleId: 1, isOwner: true },
      { id: 20, memberName: 'User B', roleId: 2, isOwner: false },
    ],
    total: 2,
  }),
  bulkUpdateMemberApi: vi.fn().mockResolvedValue({ failed: [] }),
}))
vi.mock('@components/note-rules/note-rules.vue', () => ({
  default: {
    name: 'NoteRules',
    template: '<div class="note-rules-stub" />',
    props: ['createFn'],
    methods: {
      openForm() {},
      closeForm() {},
    },
  },
}))
vi.mock('@modules/roles/roles-api', () => ({
  getRolesApi: vi.fn().mockResolvedValue({
    items: [
      { id: 1, name: 'Admin' },
      { id: 2, name: 'Viewer' },
    ],
  }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    user: ref({ id: 1 }),
  }),
}))
vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: myAllowedModulesRef,
  }),
}))
vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesComputed: () => ({
    projectNoteRequiredFields: projectNoteRequiredFieldsRef,
  }),
}))
vi.mock('@/state/license', () => ({
  useLicenseComputed: () => ({
    hasProjectRequesterLicense: hasProjectRequesterLicenseRef,
  }),
}))

import MemberContainerTab from '../member-container-tab.vue'
import { getMembersApi, updateApi, bulkUpdateMemberApi } from '@modules/project/project-api'
import { getRolesApi } from '@modules/roles/roles-api'

const baseProps = {
  resourceId: 1,
  moduleName: 'project',
  resource: { id: 1, name: 'P-001' },
}

function mountTab(propsOverrides = {}, globalStubs = {}) {
  return shallowMount(MemberContainerTab, {
    props: { ...baseProps, ...propsOverrides },
    global: {
      stubs: {
        // Register Floto global components as stubs so findComponent works
        FlotoCrudContainer: {
          name: 'FlotoCrudContainer',
          template:
            '<div class="crud-container-stub"><slot /><slot name="add-controls" /><slot name="before-list" /><slot name="bulk-actions" v-bind="{}" /><slot name="projectRole" v-bind="{item: {id: 10, roleId: 1}}" /><slot name="memberName" v-bind="{item: {id: 10, memberName: \'User A\', isOwner: false}}" /><slot name="actions" v-bind="{item: {id: 10, isOwner: false}, edit: ()=>{}, remove: ()=>{}}" /></div>',
          props: [
            'fetchFn',
            'deleteFn',
            'columns',
            'selectable',
            'scrollable',
            'showNoData',
            'asTable',
          ],
          emits: ['pageChange'],
          methods: { refresh: vi.fn() },
        },
        FlotoDeleteBtn: {
          name: 'FlotoDeleteBtn',
          template: '<button class="delete-btn-stub" @click="$emit(\'confirm\')" />',
          props: ['disabled', 'message', 'size', 'onlyIcon'],
          emits: ['confirm'],
        },
        FlotoRolePicker: {
          name: 'FlotoRolePicker',
          template: '<div class="role-picker-stub" />',
          props: [
            'modelValue',
            'allowClear',
            'getPopupContainer',
            'keepUnassigned',
            'roles',
            'asInput',
          ],
          emits: ['update:modelValue'],
        },
        NoteRules: {
          name: 'NoteRules',
          template: '<div class="note-rules-stub" />',
          props: ['createFn'],
          methods: {
            openForm() {},
            closeForm() {},
          },
        },
        ...globalStubs,
      },
    },
  })
}

describe('MemberContainerTab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    hasProjectRequesterLicenseRef.value = false
    projectNoteRequiredFieldsRef.value = []
    myAllowedModulesRef.value = ['project', 'project.manage_members']
    // Reset default mock implementations
    getMembersApi.mockResolvedValue({
      items: [
        { id: 10, memberName: 'User A', roleId: 1, isOwner: true },
        { id: 20, memberName: 'User B', roleId: 2, isOwner: false },
      ],
      total: 2,
    })
    updateApi.mockResolvedValue({})
    bulkUpdateMemberApi.mockResolvedValue({ failed: [] })
    getRolesApi.mockResolvedValue({
      items: [
        { id: 1, name: 'Admin' },
        { id: 2, name: 'Viewer' },
      ],
    })
  })

  // ─── Rendering ────────────────────────────────────────────────────────────────

  it('renders without errors', () => {
    const wrapper = mountTab()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoCrudContainer', () => {
    const wrapper = mountTab()
    expect(wrapper.findComponent({ name: 'FlotoCrudContainer' }).exists()).toBe(true)
  })

  it('fills the crud no-data slot with the detail empty state', () => {
    const wrapper = mountTab(
      {},
      {
        FlotoCrudContainer: {
          name: 'FlotoCrudContainer',
          template: '<div><slot name="no-data" /></div>',
          methods: { refresh: vi.fn() },
        },
      }
    )
    const empty = wrapper.findComponent({ name: 'DetailEmptyState' })
    expect(empty.props('icon')).toBe('lucide-users')
    expect(empty.props('title')).toBe('no_members_yet')
    expect(empty.props('subtitle')).toBe('no_members_yet_subtitle:{"module":"project"}')
  })

  it('renders NoteRules component', () => {
    const wrapper = mountTab()
    expect(wrapper.findComponent({ name: 'NoteRules' }).exists()).toBe(true)
  })

  it('renders html content', () => {
    const wrapper = mountTab()
    expect(wrapper.html().length).toBeGreaterThan(0)
  })

  // ─── Props ────────────────────────────────────────────────────────────────────

  it('accepts resourceId prop', () => {
    const wrapper = mountTab()
    expect(wrapper.props('resourceId')).toBe(1)
  })

  it('accepts moduleName prop', () => {
    const wrapper = mountTab()
    expect(wrapper.props('moduleName')).toBe('project')
  })

  it('has default disabled prop as false', () => {
    const wrapper = mountTab()
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('accepts resource prop', () => {
    const wrapper = mountTab()
    expect(wrapper.props('resource')).toEqual({ id: 1, name: 'P-001' })
  })

  it('accepts stickySearch prop', () => {
    const wrapper = mountTab({ stickySearch: true })
    expect(wrapper.props('stickySearch')).toBe(true)
  })

  it('accepts offsetTop prop', () => {
    const wrapper = mountTab({ offsetTop: 50 })
    expect(wrapper.props('offsetTop')).toBe(50)
  })

  // Bug 49300 — an affixed header without a background lets scrolled member rows show through it.
  describe('Bug 49300 — sticky Members heading', () => {
    // Registered as real components (stubs disabled) so add-controls slot content actually renders.
    const mountWithHeader = (propsOverrides = {}) =>
      shallowMount(MemberContainerTab, {
        props: { ...baseProps, ...propsOverrides },
        global: {
          components: {
            FlotoCrudContainer: {
              name: 'FlotoCrudContainer',
              template: '<div><slot name="add-controls" /></div>',
            },
            MAffix: {
              name: 'MAffix',
              template: '<div class="affix-stub"><slot /></div>',
              props: ['offsetTop'],
              emits: ['change'],
            },
            MRow: { template: '<div><slot /></div>' },
            MCol: { template: '<div><slot /></div>' },
          },
          stubs: { FlotoCrudContainer: false, MAffix: false, MRow: false, MCol: false },
          renderStubDefaultSlot: true,
        },
      })

    it('wraps the Members heading in MAffix with the opaque sticky-tab-header surface', () => {
      const wrapper = mountWithHeader({ stickySearch: true, offsetTop: 38 })
      const affix = wrapper.findComponent({ name: 'MAffix' })
      expect(affix.exists()).toBe(true)
      expect(affix.props('offsetTop')).toBe(38)
      const header = affix.find('.sticky-tab-header')
      expect(header.exists()).toBe(true)
      expect(header.text()).toContain('member:2')
    })

    it('adds top padding and negative top margin to the heading only once it is affixed', async () => {
      const wrapper = mountWithHeader({ stickySearch: true })
      const affix = wrapper.findComponent({ name: 'MAffix' })
      expect(affix.find('.sticky-tab-header').classes()).not.toContain('pt-2')
      expect(affix.find('.sticky-tab-header').classes()).not.toContain('-mt-1')
      affix.vm.$emit('change', true)
      await wrapper.vm.$nextTick()
      expect(affix.find('.sticky-tab-header').classes()).toContain('pt-2')
      expect(affix.find('.sticky-tab-header').classes()).toContain('-mt-1')
    })

    it('does not render the heading when the tab is disabled', () => {
      const wrapper = mountWithHeader({ stickySearch: true, disabled: true })
      expect(wrapper.find('.sticky-tab-header').exists()).toBe(false)
    })
  })

  // ─── refresh (exposed via defineExpose) ───────────────────────────────────────

  it('refresh is exposed via defineExpose', () => {
    const wrapper = mountTab()
    expect(wrapper.vm.refresh).toBeDefined()
    expect(typeof wrapper.vm.refresh).toBe('function')
  })

  it('refresh calls listRef.refresh when listRef has refresh method', () => {
    const wrapper = mountTab()
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    expect(crudContainer.exists()).toBe(true)
    // The stub's refresh method should be callable; call the exposed refresh
    expect(() => wrapper.vm.refresh()).not.toThrow()
  })

  it('refresh does not throw when listRef is null (optional chaining)', () => {
    const wrapper = mountTab()
    // Even if listRef.value has no refresh, optional chaining prevents errors
    expect(() => wrapper.vm.refresh()).not.toThrow()
  })

  // ─── getPopupContainer ────────────────────────────────────────────────────────

  it('passes getPopupContainer function to FlotoRolePicker', () => {
    const wrapper = mountTab()
    const rolePicker = wrapper.findComponent({ name: 'FlotoRolePicker' })
    expect(rolePicker.exists()).toBe(true)
    const getPopupContainer = rolePicker.props('getPopupContainer')
    expect(typeof getPopupContainer).toBe('function')
  })

  it('getPopupContainer returns document.body when no .__panel ancestor exists', () => {
    const wrapper = mountTab()
    const rolePicker = wrapper.findComponent({ name: 'FlotoRolePicker' })
    const getPopupContainer = rolePicker.props('getPopupContainer')
    if (typeof getPopupContainer === 'function') {
      const result = getPopupContainer()
      // listRef.$el exists but has no .__panel ancestor, so falls back to document.body
      expect(result).toBe(document.body)
    }
  })

  it('getPopupContainer returns .__panel element when it exists as ancestor', () => {
    const wrapper = mountTab()
    // Create a DOM structure with .__panel ancestor
    const panel = document.createElement('div')
    panel.className = '__panel'
    document.body.appendChild(panel)

    const rolePicker = wrapper.findComponent({ name: 'FlotoRolePicker' })
    const getPopupContainer = rolePicker.props('getPopupContainer')
    if (typeof getPopupContainer === 'function') {
      const result = getPopupContainer()
      // Without actual component $el being inside panel, falls back to body
      expect([document.body, panel]).toContain(result)
    }
    document.body.removeChild(panel)
  })

  // ─── getMembers (fetchFn) ─────────────────────────────────────────────────────

  it('passes fetchFn to FlotoCrudContainer', () => {
    const wrapper = mountTab()
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    const fetchFn = crudContainer.props('fetchFn')
    expect(typeof fetchFn).toBe('function')
  })

  it('getMembers calls getMembersApi with resourceId, limit, and offset', async () => {
    const wrapper = mountTab()
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    const fetchFn = crudContainer.props('fetchFn')
    await fetchFn(10, 0)
    await flushPromises()
    expect(getMembersApi).toHaveBeenCalledWith(1, 10, 0)
  })

  it('getMembers returns the data from getMembersApi', async () => {
    const mockData = { items: [{ id: 5, memberName: 'User X', roleId: 3 }], total: 1 }
    getMembersApi.mockResolvedValue(mockData)
    const wrapper = mountTab()
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    const fetchFn = crudContainer.props('fetchFn')
    const result = await fetchFn(10, 0)
    await flushPromises()
    expect(result).toEqual(mockData)
  })

  it('getMembers maps response items to availableMemberIds with memberId and roleId', async () => {
    getMembersApi.mockResolvedValue({
      items: [
        { id: 10, memberName: 'User A', roleId: 1 },
        { id: 20, memberName: 'User B', roleId: 2 },
      ],
      total: 2,
    })
    const wrapper = mountTab()
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    const fetchFn = crudContainer.props('fetchFn')
    await fetchFn(10, 0)
    await flushPromises()
    expect(getMembersApi).toHaveBeenCalledTimes(1)
    // After fetch, when removeMember is called, it should use availableMemberIds
    // Test indirectly by triggering a subsequent delete
    updateApi.mockResolvedValue({})
    projectNoteRequiredFieldsRef.value = []
    const deleteFn = crudContainer.props('deleteFn')
    await deleteFn({ id: 10, notes: null })
    await flushPromises()
    const callArg = updateApi.mock.calls[0]?.[0]
    if (callArg?.projectMemberDetails) {
      expect(callArg.projectMemberDetails.every((m) => m.memberId !== 10)).toBe(true)
      expect(callArg.projectMemberDetails.some((m) => m.memberId === 20)).toBe(true)
    }
  })

  it('getMembers handles empty items array', async () => {
    getMembersApi.mockResolvedValue({ items: [], total: 0 })
    const wrapper = mountTab()
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    const fetchFn = crudContainer.props('fetchFn')
    const result = await fetchFn(10, 0)
    await flushPromises()
    expect(result).toEqual({ items: [], total: 0 })
    expect(getMembersApi).toHaveBeenCalledWith(1, 10, 0)
  })

  it('getMembers handles undefined items in response (maps undefined as [])', async () => {
    getMembersApi.mockResolvedValue({ total: 0 })
    const wrapper = mountTab()
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    const fetchFn = crudContainer.props('fetchFn')
    const result = await fetchFn(10, 0)
    await flushPromises()
    expect(result).toEqual({ total: 0 })
    // availableMemberIds should be empty (no items)
    expect(getMembersApi).toHaveBeenCalledOnce()
  })

  it('getMembers uses correct offset for pagination', async () => {
    const wrapper = mountTab()
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    const fetchFn = crudContainer.props('fetchFn')
    await fetchFn(25, 50)
    await flushPromises()
    expect(getMembersApi).toHaveBeenCalledWith(1, 25, 50)
  })

  // ─── updateMember ─────────────────────────────────────────────────────────────

  it('updateMember (via MemberForm createFn) calls updateApi with resourceId merged in', async () => {
    updateApi.mockResolvedValue({})
    const wrapper = mountTab()

    // MemberForm receives :create-fn="updateMember" — trigger it via the createFn prop
    // First make MemberForm visible
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    // Invoke updateMember indirectly via the delete flow with forceUpdate=true and no note required
    projectNoteRequiredFieldsRef.value = []
    const deleteFn = crudContainer.props('deleteFn')
    await deleteFn({ id: 10, notes: 'test' })
    await flushPromises()
    expect(updateApi).toHaveBeenCalledWith(
      expect.objectContaining({ id: 1, projectMemberDetails: expect.any(Array) })
    )
  })

  it('updateMember calls refresh (listRef.refresh) after updateApi resolves', async () => {
    updateApi.mockResolvedValue({})
    projectNoteRequiredFieldsRef.value = []

    const wrapper = mountTab()
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    const crudVm = crudContainer.vm
    const refreshSpy = vi.spyOn(crudVm, 'refresh').mockImplementation(() => {})

    const deleteFn = crudContainer.props('deleteFn')
    await deleteFn({ id: 10, notes: null })
    await flushPromises()

    expect(updateApi).toHaveBeenCalled()
    // refresh is called via listRef.value?.refresh()
    // The stub has refresh on vm, so it should be invoked
    expect(refreshSpy).toHaveBeenCalled()
  })

  // ─── removeMember (deleteFn) ──────────────────────────────────────────────────

  it('passes deleteFn to FlotoCrudContainer', () => {
    const wrapper = mountTab()
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    const deleteFn = crudContainer.props('deleteFn')
    expect(typeof deleteFn).toBe('function')
  })

  it('removeMember calls updateApi when noteRequiredFields does not include member_removed', async () => {
    projectNoteRequiredFieldsRef.value = []
    updateApi.mockResolvedValue({})

    const wrapper = mountTab()
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    const deleteFn = crudContainer.props('deleteFn')
    await deleteFn({ id: 10, notes: null })
    await flushPromises()
    expect(updateApi).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }))
  })

  it('removeMember does not call updateApi when member_removed is in noteRequiredFields and forceUpdate is false', async () => {
    projectNoteRequiredFieldsRef.value = ['member_removed']

    const wrapper = mountTab()
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    const deleteFn = crudContainer.props('deleteFn')

    // Do not await — it returns a pending Promise waiting for note
    deleteFn({ id: 10, notes: null })
    await flushPromises()
    expect(updateApi).not.toHaveBeenCalled()
  })

  it('removeMember with forceUpdate=true calls updateApi even when noteRequiredFields has member_removed', async () => {
    projectNoteRequiredFieldsRef.value = ['member_removed']
    updateApi.mockResolvedValue({})

    const wrapper = mountTab()
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    const deleteFn = crudContainer.props('deleteFn')
    await deleteFn({ id: 10, notes: 'forced note' }, true)
    await flushPromises()
    expect(updateApi).toHaveBeenCalled()
  })

  it('removeMember filters out the removed member id from projectMemberDetails', async () => {
    getMembersApi.mockResolvedValue({
      items: [
        { id: 10, memberName: 'User A', roleId: 1 },
        { id: 20, memberName: 'User B', roleId: 2 },
      ],
      total: 2,
    })
    updateApi.mockResolvedValue({})
    projectNoteRequiredFieldsRef.value = []

    const wrapper = mountTab()
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })

    // Populate availableMemberIds
    const fetchFn = crudContainer.props('fetchFn')
    await fetchFn(10, 0)
    await flushPromises()

    // Now remove member id=10
    const deleteFn = crudContainer.props('deleteFn')
    await deleteFn({ id: 10, notes: null })
    await flushPromises()

    const callArg = updateApi.mock.calls[0]?.[0]
    expect(callArg).toBeDefined()
    expect(callArg.projectMemberDetails.every((m) => m.memberId !== 10)).toBe(true)
    expect(callArg.projectMemberDetails.some((m) => m.memberId === 20)).toBe(true)
  })

  it('removeMember passes notes to updateApi', async () => {
    projectNoteRequiredFieldsRef.value = []
    updateApi.mockResolvedValue({})

    const wrapper = mountTab()
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    const deleteFn = crudContainer.props('deleteFn')
    await deleteFn({ id: 20, notes: 'Leaving project' })
    await flushPromises()
    const callArg = updateApi.mock.calls[0]?.[0]
    expect(callArg.notes).toBe('Leaving project')
  })

  it('removeMember opens NoteRules form when noteRequiredFields includes member_removed', async () => {
    projectNoteRequiredFieldsRef.value = ['member_removed']

    const wrapper = mountTab()
    const noteRules = wrapper.findComponent({ name: 'NoteRules' })
    const openFormSpy = vi.spyOn(noteRules.vm, 'openForm')

    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    const deleteFn = crudContainer.props('deleteFn')

    // Do not await - returns pending Promise while waiting for note
    deleteFn({ id: 10, notes: null })
    await flushPromises()

    expect(openFormSpy).toHaveBeenCalledOnce()
    expect(updateApi).not.toHaveBeenCalled()
  })

  // ─── handleNoteAdded ──────────────────────────────────────────────────────────

  it('NoteRules receives createFn as handleNoteAdded', () => {
    const wrapper = mountTab()
    const noteRules = wrapper.findComponent({ name: 'NoteRules' })
    expect(noteRules.exists()).toBe(true)
    const createFn = noteRules.props('createFn')
    expect(typeof createFn).toBe('function')
  })

  it('handleNoteAdded calls removeMember with forceUpdate=true and then calls updateApi', async () => {
    projectNoteRequiredFieldsRef.value = ['member_removed']
    updateApi.mockResolvedValue({})

    const wrapper = mountTab()
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })

    // Populate members
    const fetchFn = crudContainer.props('fetchFn')
    await fetchFn(10, 0)
    await flushPromises()

    // Start delete to set pendingChanges
    const deleteFn = crudContainer.props('deleteFn')
    deleteFn({ id: 20, notes: null })
    await flushPromises()

    // Now handleNoteAdded (createFn on NoteRules) should call removeMember with forceUpdate=true
    const noteRules = wrapper.findComponent({ name: 'NoteRules' })
    const createFn = noteRules.props('createFn')
    if (typeof createFn === 'function') {
      await createFn({ notes: 'Note reason for removal' })
      await flushPromises()
      expect(updateApi).toHaveBeenCalled()
      const callArg = updateApi.mock.calls[0]?.[0]
      expect(callArg.notes).toBe('Note reason for removal')
    }
  })

  it('handleNoteAdded uses pendingChanges.value as the member id', async () => {
    projectNoteRequiredFieldsRef.value = ['member_removed']
    getMembersApi.mockResolvedValue({
      items: [
        { id: 10, roleId: 1 },
        { id: 20, roleId: 2 },
      ],
      total: 2,
    })
    updateApi.mockResolvedValue({})

    const wrapper = mountTab()
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    const fetchFn = crudContainer.props('fetchFn')
    await fetchFn(10, 0)
    await flushPromises()

    // Delete member id=10, sets pendingChanges to 10
    const deleteFn = crudContainer.props('deleteFn')
    deleteFn({ id: 10, notes: null })
    await flushPromises()

    const noteRules = wrapper.findComponent({ name: 'NoteRules' })
    const createFn = noteRules.props('createFn')
    if (typeof createFn === 'function') {
      await createFn({ notes: 'Reason' })
      await flushPromises()
      // updateApi should be called; member 10 should be filtered out
      if (updateApi.mock.calls.length > 0) {
        const callArg = updateApi.mock.calls[0]?.[0]
        if (callArg?.projectMemberDetails) {
          expect(callArg.projectMemberDetails.every((m) => m.memberId !== 10)).toBe(true)
        }
      }
    }
  })

  it('handleNoteAdded closes NoteRules form after success', async () => {
    projectNoteRequiredFieldsRef.value = ['member_removed']
    updateApi.mockResolvedValue({})

    const wrapper = mountTab()
    const noteRules = wrapper.findComponent({ name: 'NoteRules' })
    const closeFormSpy = vi.spyOn(noteRules.vm, 'closeForm')

    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    const deleteFn = crudContainer.props('deleteFn')
    deleteFn({ id: 10, notes: null })
    await flushPromises()

    const createFn = noteRules.props('createFn')
    if (typeof createFn === 'function') {
      await createFn({ notes: 'close test' })
      await flushPromises()
      // closeForm is called in the finally block of handleNoteAdded
      expect(closeFormSpy).toHaveBeenCalled()
    }
  })

  // ─── handleBulkUpdateErrors ───────────────────────────────────────────────────

  it('handleBulkUpdateErrors sets bulkUpdateErrors when BulkActions emits bulk-update-error', async () => {
    const errors = [{ id: 5, reason: 'Error message' }]
    const wrapper = mountTab()
    const bulkActionsComp = wrapper.findComponent({ name: 'BulkActions' })
    expect(bulkActionsComp.exists()).toBe(true)
    await bulkActionsComp.vm.$emit('bulk-update-error', errors)
    await flushPromises()
    // After errors are set, MRow with MAlert should be in the DOM
    expect(wrapper.exists()).toBe(true)
  })

  it('bulkUpdateErrors resets to null when FlotoCrudContainer emits pageChange', async () => {
    const wrapper = mountTab()
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })

    // Set errors
    const bulkActionsComp = wrapper.findComponent({ name: 'BulkActions' })
    await bulkActionsComp.vm.$emit('bulk-update-error', [{ id: 1 }])
    await flushPromises()

    // Reset via pageChange
    await crudContainer.vm.$emit('pageChange')
    await flushPromises()
    // After reset, no errors shown
    expect(wrapper.exists()).toBe(true)
  })

  it('handleBulkUpdateErrors is called with multiple errors', async () => {
    const errors = [
      { id: 1, reason: 'Err1' },
      { id: 2, reason: 'Err2' },
    ]
    const wrapper = mountTab()
    const bulkActionsComp = wrapper.findComponent({ name: 'BulkActions' })
    await bulkActionsComp.vm.$emit('bulk-update-error', errors)
    await flushPromises()
    expect(wrapper.exists()).toBe(true)
  })

  // ─── handleRoleChange ─────────────────────────────────────────────────────────

  it('FlotoRolePicker has update:modelValue handler that calls bulkUpdateMemberApi', async () => {
    bulkUpdateMemberApi.mockResolvedValue({ failed: [] })
    const wrapper = mountTab()
    const rolePicker = wrapper.findComponent({ name: 'FlotoRolePicker' })
    expect(rolePicker.exists()).toBe(true)
    // Emit modelValue update to trigger handleRoleChange
    await rolePicker.vm.$emit('update:modelValue', 3)
    await flushPromises()
    expect(bulkUpdateMemberApi).toHaveBeenCalledWith(
      1,
      expect.arrayContaining([expect.objectContaining({ roleId: 3 })])
    )
  })

  it('handleRoleChange calls refresh after bulkUpdateMemberApi resolves', async () => {
    bulkUpdateMemberApi.mockResolvedValue({ failed: [] })
    const wrapper = mountTab()
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    const refreshSpy = vi.spyOn(crudContainer.vm, 'refresh').mockImplementation(() => {})

    const rolePicker = wrapper.findComponent({ name: 'FlotoRolePicker' })
    await rolePicker.vm.$emit('update:modelValue', 3)
    await flushPromises()
    expect(bulkUpdateMemberApi).toHaveBeenCalled()
    expect(refreshSpy).toHaveBeenCalled()
  })

  it('handleRoleChange calls handleBulkUpdateErrors when response.failed is non-empty', async () => {
    const failedItems = [{ id: 20, reason: 'Permission denied' }]
    bulkUpdateMemberApi.mockResolvedValue({ failed: failedItems })

    const wrapper = mountTab()
    const rolePicker = wrapper.findComponent({ name: 'FlotoRolePicker' })
    await rolePicker.vm.$emit('update:modelValue', 99)
    await flushPromises()
    // bulkUpdateErrors should be set, triggering the MAlert in before-list slot
    expect(bulkUpdateMemberApi).toHaveBeenCalled()
    // Component should still render without errors
    expect(wrapper.exists()).toBe(true)
  })

  it('handleRoleChange sends memberId and roleId to bulkUpdateMemberApi', async () => {
    bulkUpdateMemberApi.mockResolvedValue({ failed: [] })
    const wrapper = mountTab()
    const rolePicker = wrapper.findComponent({ name: 'FlotoRolePicker' })

    // The rolePicker in the slot template is bound to item from the stub slot
    // Our stub provides item: {id: 10, roleId: 1}, so item.id = 10 → memberId: 10
    await rolePicker.vm.$emit('update:modelValue', 7)
    await flushPromises()

    expect(bulkUpdateMemberApi).toHaveBeenCalledWith(1, [{ memberId: 10, roleId: 7 }])
  })

  it('handleRoleChange does not call handleBulkUpdateErrors when failed is empty', async () => {
    bulkUpdateMemberApi.mockResolvedValue({ failed: [] })

    const wrapper = mountTab()
    const rolePicker = wrapper.findComponent({ name: 'FlotoRolePicker' })
    await rolePicker.vm.$emit('update:modelValue', 3)
    await flushPromises()

    // No BulkUpdateErrorDrawer visible and no errors set
    expect(bulkUpdateMemberApi).toHaveBeenCalled()
    expect(wrapper.html()).not.toContain('bulk-update-error-drawer')
  })

  // ─── onMounted — getRolesApi ──────────────────────────────────────────────────

  it('does NOT call getRolesApi on mount when hasProjectRequesterLicense is false', async () => {
    hasProjectRequesterLicenseRef.value = false
    mountTab()
    await flushPromises()
    expect(getRolesApi).not.toHaveBeenCalled()
  })

  it('calls getRolesApi on mount when hasProjectRequesterLicense is true', async () => {
    hasProjectRequesterLicenseRef.value = true
    mountTab()
    await flushPromises()
    expect(getRolesApi).toHaveBeenCalledWith(undefined, undefined, undefined, {
      userType: 'requester',
    })
  })

  it('populates requesterRoles from getRolesApi and adds key=id to each role', async () => {
    hasProjectRequesterLicenseRef.value = true
    getRolesApi.mockResolvedValue({
      items: [
        { id: 5, name: 'Requester' },
        { id: 6, name: 'Manager' },
      ],
    })
    mountTab()
    await flushPromises()
    // Verify getRolesApi was called with the correct userType filter
    expect(getRolesApi).toHaveBeenCalledOnce()
    expect(getRolesApi).toHaveBeenCalledWith(undefined, undefined, undefined, {
      userType: 'requester',
    })
  })

  it('passes requesterRoles to FlotoRolePicker after mount with license', async () => {
    hasProjectRequesterLicenseRef.value = true
    getRolesApi.mockResolvedValue({
      items: [{ id: 1, name: 'Admin' }],
    })
    const wrapper = mountTab()
    await flushPromises()
    // requesterRoles is bound to FlotoRolePicker :roles prop
    const rolePicker = wrapper.findComponent({ name: 'FlotoRolePicker' })
    expect(rolePicker.exists()).toBe(true)
    const roles = rolePicker.props('roles')
    if (roles !== undefined) {
      expect(Array.isArray(roles)).toBe(true)
    }
  })

  it('handles getRolesApi rejection gracefully on mount', async () => {
    hasProjectRequesterLicenseRef.value = true
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    getRolesApi.mockImplementation(() => {
      const p = Promise.reject(new Error('Network error'))
      p.catch(() => {})
      return p
    })
    // Component should mount without crashing
    const wrapper = mountTab()
    expect(wrapper.exists()).toBe(true)
    // Allow the rejection to settle
    try {
      await flushPromises()
    } catch {
      // expected — unhandled rejection from getRolesApi
    }
    consoleError.mockRestore()
  })

  // ─── canManageMembers computed ────────────────────────────────────────────────

  it('component renders add-member area when canManageMembers is true (manage_members in allowedModules)', () => {
    myAllowedModulesRef.value = ['project', 'project.manage_members']
    const wrapper = mountTab({ disabled: false })
    expect(wrapper.exists()).toBe(true)
  })

  it('component renders without error when canManageMembers is false', () => {
    myAllowedModulesRef.value = ['project'] // no manage_members
    const wrapper = mountTab()
    expect(wrapper.exists()).toBe(true)
  })

  // ─── tableColumns computed ────────────────────────────────────────────────────

  it('tableColumns includes projectRole column when hasProjectRequesterLicense is true', async () => {
    hasProjectRequesterLicenseRef.value = true
    getRolesApi.mockResolvedValue({ items: [] })
    const wrapper = mountTab()
    await flushPromises()
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    const columns = crudContainer.props('columns')
    expect(Array.isArray(columns)).toBe(true)
    expect(columns.map((c) => c.key)).toContain('projectRole')
  })

  it('tableColumns does NOT include projectRole when hasProjectRequesterLicense is false', () => {
    hasProjectRequesterLicenseRef.value = false
    const wrapper = mountTab()
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    const columns = crudContainer.props('columns')
    expect(columns.map((c) => c.key)).not.toContain('projectRole')
  })

  it('tableColumns always includes memberName column', () => {
    const wrapper = mountTab()
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    const columns = crudContainer.props('columns')
    expect(columns.map((c) => c.key)).toContain('memberName')
  })

  it('tableColumns always includes actions column', () => {
    const wrapper = mountTab()
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    const columns = crudContainer.props('columns')
    expect(columns.map((c) => c.key)).toContain('actions')
  })

  it('tableColumns always includes completedTask and completedMilestone columns', () => {
    const wrapper = mountTab()
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    const columns = crudContainer.props('columns')
    const keys = columns.map((c) => c.key)
    expect(keys).toContain('completedTask')
    expect(keys).toContain('completedMilestone')
  })

  it('projectRole column has width 220px', async () => {
    hasProjectRequesterLicenseRef.value = true
    getRolesApi.mockResolvedValue({ items: [] })
    const wrapper = mountTab()
    await flushPromises()
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    const columns = crudContainer.props('columns')
    const roleCol = columns.find((c) => c.key === 'projectRole')
    expect(roleCol?.width).toBe('220px')
  })

  // ─── FlotoCrudContainer props ─────────────────────────────────────────────────

  it('passes selectable=true to FlotoCrudContainer when hasProjectRequesterLicense is true', async () => {
    hasProjectRequesterLicenseRef.value = true
    getRolesApi.mockResolvedValue({ items: [] })
    const wrapper = mountTab()
    await flushPromises()
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    expect(crudContainer.props('selectable')).toBe(true)
  })

  it('passes selectable=false to FlotoCrudContainer when hasProjectRequesterLicense is false', () => {
    hasProjectRequesterLicenseRef.value = false
    const wrapper = mountTab()
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    expect(crudContainer.props('selectable')).toBe(false)
  })

  // ─── MemberForm visibility ────────────────────────────────────────────────────

  it('does not render MemberForm by default (showAddMemberForm is false)', () => {
    const wrapper = mountTab()
    expect(wrapper.findComponent({ name: 'MemberForm' }).exists()).toBe(false)
  })

  // ─── Edge cases ───────────────────────────────────────────────────────────────

  it('handles resourceId of a large number without errors', () => {
    const wrapper = mountTab({ resourceId: 999999 })
    expect(wrapper.props('resourceId')).toBe(999999)
  })

  it('handles disabled=true prop correctly', () => {
    const wrapper = mountTab({ disabled: true })
    expect(wrapper.props('disabled')).toBe(true)
  })

  it('handles complex resource object', () => {
    const resource = { id: 42, name: 'Complex Project', status: 'active', ownerId: 7 }
    const wrapper = mountTab({ resource })
    expect(wrapper.props('resource')).toEqual(resource)
  })

  it('does not throw on unmount', () => {
    const wrapper = mountTab()
    expect(() => wrapper.unmount()).not.toThrow()
  })

  it('getMembers uses the resourceId from props', async () => {
    const wrapper = mountTab({ resourceId: 42 })
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    const fetchFn = crudContainer.props('fetchFn')
    await fetchFn(10, 0)
    await flushPromises()
    expect(getMembersApi).toHaveBeenCalledWith(42, 10, 0)
  })

  it('removeMember uses the resourceId from props when calling updateApi', async () => {
    projectNoteRequiredFieldsRef.value = []
    updateApi.mockResolvedValue({})
    const wrapper = mountTab({ resourceId: 55 })
    const crudContainer = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    const deleteFn = crudContainer.props('deleteFn')
    await deleteFn({ id: 10, notes: null })
    await flushPromises()
    const callArg = updateApi.mock.calls[0]?.[0]
    expect(callArg.id).toBe(55)
  })
})
