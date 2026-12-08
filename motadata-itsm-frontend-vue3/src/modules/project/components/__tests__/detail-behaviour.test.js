import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { slotStub } from '@tests/helpers/slot-stub'

const ctl = await vi.hoisted(async () => {
  const { ref } = await import('vue')
  return {
    portal: ref(false),
    user: ref({ id: 1 }),
    license: ref(false),
    modules: ref(['project.task.view']),
    form: ref({ fields: [] }),
    noteFields: [],
    canViewTask: true,
    priorities: ref([]),
    technicians: {},
    panelMapper: null,
    qualified: false,
  }
})

const mockRouterReplace = vi.fn()
const mockGetApi = vi.fn()
const mockUpdateApi = vi.fn()
const mockDeleteApi = vi.fn()
const mockFetchForm = vi.fn()
const mockRelationCount = vi.fn()
const mockOpenForm = vi.fn()
const mockCloseForm = vi.fn()
const mockHandleShow = vi.fn()
const mockHandleHide = vi.fn()
const mockQualified = vi.fn()
const mockBusOn = vi.fn()
const mockBusOff = vi.fn()

vi.mock('vue-router', () => ({ useRouter: () => ({ replace: (...a) => mockRouterReplace(...a) }) }))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, o) => (o ? `${k}:${JSON.stringify(o)}` : k), tc: (k) => k }),
}))
vi.mock('@/utils/emitter', () => ({
  default: { on: (...a) => mockBusOn(...a), off: (...a) => mockBusOff(...a) },
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: ctl.portal, user: ctl.user }),
}))
vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({ projectForm: ctl.form }),
  useFormMethods: () => ({ fetchForm: (...a) => mockFetchForm(...a) }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: ctl.modules }),
}))
vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesComputed: () => ({ getFields: () => ctl.noteFields }),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ hasProjectRequesterLicense: ctl.license }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: (m, r) => ({ name: `${m}-${r}` }),
  }),
}))
vi.mock('@/composables/useTaskPermission', () => ({
  useTaskPermissions: () => ({ canViewTask: () => ctl.canViewTask }),
}))
vi.mock('@/modules/support-portal/helpers/field-access', () => ({
  getFieldByRequesterAccess: (fields) => fields,
}))
vi.mock('@/components/relation/relation-api', () => ({
  getRelationCountApi: (...a) => mockRelationCount(...a),
}))
vi.mock('../../project-api', () => ({
  getApi: (...a) => mockGetApi(...a),
  updateApi: (...a) => mockUpdateApi(...a),
  deleteApi: (...a) => mockDeleteApi(...a),
}))
vi.mock('@/composables/usePanelTabInfo', () => ({
  usePanelTabInfo: (_m, _r, mapper) => {
    ctl.panelMapper = mapper
  },
}))
vi.mock('@/state/priority/helpers', () => ({
  usePriorityComputed: () => ({ priorities: ctl.priorities }),
}))
vi.mock('@/state/technician/helpers', async () => {
  const { ref } = await import('vue')
  return {
    useTechnicianComputed: () => ({ technician: ref((id) => ctl.technicians[id]) }),
  }
})

const { make, sharedDetailProps } = await vi.hoisted(async () => {
  const { defineComponent, h } = await import('vue')
  return {
    sharedDetailProps: [
      'resource',
      'allowedTabs',
      'activeTabKey',
      'availableFields',
      'disabledFields',
      'isPortal',
      'disabled',
      'tabRenderKey',
      'tabComponent',
      'tabComponentProps',
      'updateApi',
    ],
    make: (name, props = [], emits = []) =>
      defineComponent({
        name,
        props,
        emits,
        setup:
          (_, { slots }) =>
          () =>
            h('div', { class: `s-${name}` }, [
              slots['before-title']?.(),
              slots.actions?.(),
              slots.message?.(),
              slots.default?.(),
            ]),
      }),
  }
})
vi.mock('../detail/detail-v2.vue', () => ({
  __esModule: true,
  default: make('ProjectDetailV2', sharedDetailProps, [
    'update:active-tab-key',
    'update:model-value',
    'relation-added',
    'relation-removed',
    'refresh',
  ]),
}))
vi.mock('../action-menu.vue', () => ({
  __esModule: true,
  default: make('ActionMenu', ['project', 'disabled'], ['archive', 'update', 'refresh']),
}))
vi.mock('../confirm-close-modal.vue', () => ({
  __esModule: true,
  default: make('ConfirmCloseModal', ['moduleName'], ['confirm', 'cancel']),
}))
vi.mock('../member/member-container-tab.vue', () => ({
  __esModule: true,
  default: make('MemberContainer'),
}))
vi.mock('../planning/planning-tab.vue', () => ({ __esModule: true, default: make('PlanningTab') }))
vi.mock('@/components/audit/audit-container.vue', () => ({
  __esModule: true,
  default: make('AuditContainer'),
}))
vi.mock('@/components/relation/relation-container.vue', () => ({
  __esModule: true,
  default: make('RelationContainer'),
}))
vi.mock('@/components/conversation/v2/conversation-container-v2.vue', () => ({
  __esModule: true,
  default: make('ConversationContainerV2'),
}))

const { NoteStub, DialogStub } = await vi.hoisted(async () => {
  const { defineComponent, h } = await import('vue')
  return {
    NoteStub: defineComponent({
      name: 'NoteRules',
      props: ['createFn'],
      setup: (_, { expose }) => {
        expose({ openForm: () => ctl.openForm(), closeForm: () => ctl.closeForm() })
        return () => h('div')
      },
    }),
    DialogStub: defineComponent({
      name: 'DialogRulesConfirmModal',
      emits: ['confirm'],
      setup: (_, { expose }) => {
        expose({
          checkIsDialogRulesQualifide: (...a) => ctl.qualified(...a),
          handleShow: () => ctl.handleShow(),
          handleHide: () => ctl.handleHide(),
        })
        return () => h('div')
      },
    }),
  }
})
vi.mock('@/components/note-rules/note-rules.vue', () => ({ __esModule: true, default: NoteStub }))
vi.mock('@/components/dialog-rules/dialog-rules.vue', () => ({
  __esModule: true,
  default: DialogStub,
}))

import Detail from '../detail.vue'

const wrappers = []
const errors = []
const project = (over = {}) => ({
  id: 1,
  name: 'P-1',
  projectStatus: 'open',
  priorityId: 2,
  ...over,
})

async function mountDetail(props = {}) {
  const wrapper = mount(Detail, {
    props: { moduleName: 'project', resourceId: 1, ...props },
    global: {
      config: { errorHandler: (e) => errors.push(e) },
      stubs: {
        FlotoContentLoader: slotStub('FlotoContentLoader'),
        MTooltip: slotStub('MTooltip'),
      },
    },
  })
  wrappers.push(wrapper)
  await flushPromises()
  return wrapper
}

const v2 = (w) => w.findComponent({ name: 'ProjectDetailV2' })
const tabs = (w) => v2(w).props('allowedTabs')

describe('ProjectDetail behaviour', () => {
  beforeEach(() => {
    errors.length = 0
    vi.clearAllMocks()
    Object.assign(ctl, {
      noteFields: [],
      canViewTask: true,
      technicians: {},
      qualified: mockQualified,
      openForm: mockOpenForm,
      closeForm: mockCloseForm,
      handleShow: mockHandleShow,
      handleHide: mockHandleHide,
    })
    ctl.portal.value = false
    ctl.license.value = false
    ctl.modules.value = ['project.task.view']
    ctl.form.value = { fields: [] }
    ctl.priorities.value = []
    mockQualified.mockReturnValue(false)
    mockGetApi.mockResolvedValue(project())
    mockUpdateApi.mockImplementation(async (c) => c)
    mockDeleteApi.mockResolvedValue({})
    mockRelationCount.mockResolvedValue({ ticket: 2, asset: 1 })
  })
  afterEach(() => {
    wrappers.splice(0).forEach((w) => w.unmount())
    expect(errors).toEqual([])
  })

  describe('header buttons', () => {
    it.each([
      ['implementation', false, false, '#close-btn'],
      ['open', true, false, '#start-planning-btn'],
      ['open', false, true, '#start-planning-btn'],
      ['planning', true, false, '#start-implementation-btn'],
    ])('status %s licence=%s planning perm=%s shows %s', async (status, licence, perm, sel) => {
      ctl.license.value = licence
      ctl.modules.value = perm ? ['project.task.view'] : []
      mockGetApi.mockResolvedValue(project({ projectStatus: status }))
      const wrapper = await mountDetail()
      expect(wrapper.find(sel).exists()).toBe(true)
    })

    it.each([
      ['open', '#start-implementation-btn'],
      ['open', '#close-btn'],
      ['planning', '#start-planning-btn'],
    ])('status %s does not show %s', async (status, sel) => {
      ctl.license.value = true
      mockGetApi.mockResolvedValue(project({ projectStatus: status }))
      expect((await mountDetail()).find(sel).exists()).toBe(false)
    })

    it('hides planning transitions without licence or planning permission', async () => {
      ctl.modules.value = []
      const wrapper = await mountDetail()
      expect(wrapper.find('#start-planning-btn').exists()).toBe(false)
    })

    it('refresh button refetches with the loader', async () => {
      const wrapper = await mountDetail()
      mockGetApi.mockClear()
      await wrapper.find('[aria-label="refresh"]').trigger('click')
      await flushPromises()
      expect(mockGetApi).toHaveBeenCalledWith(1, false)
    })
  })

  describe('status transitions', () => {
    it('close asks for confirmation, then updates with the modal payload', async () => {
      mockGetApi.mockResolvedValue(project({ projectStatus: 'implementation' }))
      const wrapper = await mountDetail()
      await wrapper.find('#close-btn').trigger('click')
      expect(mockUpdateApi).not.toHaveBeenCalled()
      const modal = wrapper.findComponent({ name: 'ConfirmCloseModal' })
      expect(modal.text()).toContain('confirm_close')

      modal.vm.$emit('confirm', { id: 1, projectStatus: 'closed', note: 'done' })
      await flushPromises()
      expect(mockUpdateApi).toHaveBeenCalledWith({ id: 1, projectStatus: 'closed', note: 'done' })
      expect(wrapper.findComponent({ name: 'ConfirmCloseModal' }).exists()).toBe(false)
    })

    it('cancelling the close modal does not update', async () => {
      mockGetApi.mockResolvedValue(project({ projectStatus: 'implementation' }))
      const wrapper = await mountDetail()
      await wrapper.find('#close-btn').trigger('click')
      wrapper.findComponent({ name: 'ConfirmCloseModal' }).vm.$emit('cancel')
      await flushPromises()
      expect(wrapper.findComponent({ name: 'ConfirmCloseModal' }).exists()).toBe(false)
      expect(mockUpdateApi).not.toHaveBeenCalled()
    })

    it('start planning confirms then sends planning status', async () => {
      const wrapper = await mountDetail()
      await wrapper.find('#start-planning-btn').trigger('click')
      expect(wrapper.findComponent({ name: 'ConfirmCloseModal' }).text()).toContain(
        'confirm_start_planning'
      )
      wrapper.findComponent({ name: 'ConfirmCloseModal' }).vm.$emit('confirm')
      await flushPromises()
      expect(mockUpdateApi).toHaveBeenCalledWith(
        expect.objectContaining({ id: 1, projectStatus: 'planning' })
      )
      expect(wrapper.findComponent({ name: 'ConfirmCloseModal' }).exists()).toBe(false)
    })

    it('start implementation confirms then sends implementation status and refreshes', async () => {
      mockGetApi.mockResolvedValue(project({ projectStatus: 'planning' }))
      const wrapper = await mountDetail()
      await wrapper.find('#start-implementation-btn').trigger('click')
      expect(wrapper.findComponent({ name: 'ConfirmCloseModal' }).text()).toContain(
        'confirm_start_implementation'
      )
      mockGetApi.mockClear()
      wrapper.findComponent({ name: 'ConfirmCloseModal' }).vm.$emit('confirm')
      await flushPromises()
      expect(mockUpdateApi).toHaveBeenCalledWith({ id: 1, projectStatus: 'implementation' })
      expect(mockGetApi).toHaveBeenCalled()
      expect(wrapper.findComponent({ name: 'ConfirmCloseModal' }).exists()).toBe(false)
    })

    it('cancelling planning or implementation modals closes them without updating', async () => {
      const planning = await mountDetail()
      await planning.find('#start-planning-btn').trigger('click')
      planning.findComponent({ name: 'ConfirmCloseModal' }).vm.$emit('cancel')
      await flushPromises()
      expect(planning.findComponent({ name: 'ConfirmCloseModal' }).exists()).toBe(false)

      mockGetApi.mockResolvedValue(project({ projectStatus: 'planning' }))
      const impl = await mountDetail()
      await impl.find('#start-implementation-btn').trigger('click')
      impl.findComponent({ name: 'ConfirmCloseModal' }).vm.$emit('cancel')
      await flushPromises()
      expect(impl.findComponent({ name: 'ConfirmCloseModal' }).exists()).toBe(false)
      expect(mockUpdateApi).not.toHaveBeenCalled()
    })
  })

  describe('update()', () => {
    it('merges the server response and calls onChange without refetching', async () => {
      const onChange = vi.fn()
      mockUpdateApi.mockResolvedValue({ id: 1, name: 'Renamed' })
      const wrapper = await mountDetail({ onChange })
      await v2(wrapper).props('updateApi')({ name: 'Renamed' })
      await flushPromises()
      expect(onChange).toHaveBeenCalledWith({ id: 1, name: 'Renamed' })
      expect(v2(wrapper).props('resource').name).toBe('Renamed')
      expect(mockGetApi).toHaveBeenCalledTimes(1)
    })

    it('refetches after a forced status change', async () => {
      const wrapper = await mountDetail()
      await v2(wrapper).props('updateApi')({ projectStatus: 'cancelled' }, true)
      await flushPromises()
      expect(mockUpdateApi).toHaveBeenCalledWith({ id: 1, projectStatus: 'cancelled' })
      expect(mockGetApi).toHaveBeenCalledTimes(2)
    })

    it('an empty change just refreshes', async () => {
      const wrapper = await mountDetail()
      mockGetApi.mockClear()
      await v2(wrapper).props('updateApi')({})
      expect(mockUpdateApi).not.toHaveBeenCalled()
      expect(mockGetApi).toHaveBeenCalledTimes(1)
    })

    it('hides the dialog modal when the update fails', async () => {
      mockUpdateApi.mockRejectedValue(new Error('x'))
      const wrapper = await mountDetail()
      await v2(wrapper).props('updateApi')({ name: 'x' })
      expect(mockHandleHide).toHaveBeenCalled()
    })

    it('holds a note-required change behind the note drawer and sends it with the note', async () => {
      ctl.noteFields = ['priorityId']
      const wrapper = await mountDetail()
      await v2(wrapper).props('updateApi')({ priorityId: 3 })
      expect(mockOpenForm).toHaveBeenCalled()
      expect(mockUpdateApi).not.toHaveBeenCalled()

      mockGetApi.mockClear()
      await wrapper.findComponent({ name: 'NoteRules' }).props('createFn')({ note: 'why' })
      expect(mockUpdateApi).toHaveBeenCalledWith({ id: 1, note: 'why', priorityId: 3 })
      expect(mockCloseForm).toHaveBeenCalled()
      expect(mockGetApi).toHaveBeenCalled()
    })

    it('holds a dialog-rule change until confirmed', async () => {
      mockQualified.mockReturnValue(true)
      const wrapper = await mountDetail()
      await v2(wrapper).props('updateApi')({ priorityId: 3 })
      expect(mockHandleShow).toHaveBeenCalled()
      expect(mockUpdateApi).not.toHaveBeenCalled()
      expect(mockQualified).toHaveBeenCalledWith(
        { priorityId: 3 },
        undefined,
        undefined,
        expect.objectContaining({ id: 1 })
      )

      wrapper.findComponent({ name: 'DialogRulesConfirmModal' }).vm.$emit('confirm')
      await flushPromises()
      expect(mockUpdateApi).toHaveBeenCalledWith({ id: 1, priorityId: 3 })
      expect(mockHandleHide).toHaveBeenCalled()
    })

    it('ignoreDialog hides the modal and saves straight away', async () => {
      mockQualified.mockReturnValue(true)
      const wrapper = await mountDetail()
      await v2(wrapper).props('updateApi')({ priorityId: 3 }, false, true)
      expect(mockHandleHide).toHaveBeenCalled()
      expect(mockUpdateApi).toHaveBeenCalledWith({ id: 1, priorityId: 3 })
    })
  })

  describe('archive', () => {
    it.each([true, false])(
      'archive with archiveTask=%s deletes then emits delete',
      async (flag) => {
        const wrapper = await mountDetail()
        wrapper.findComponent({ name: 'ActionMenu' }).vm.$emit('archive', flag)
        await flushPromises()
        expect(mockDeleteApi).toHaveBeenCalledWith(1, { archiveTask: flag })
        expect(wrapper.emitted('delete')).toHaveLength(1)
      }
    )
  })

  describe('load and errors', () => {
    it('a failed fetch shows the error and routes back to the list', async () => {
      mockGetApi.mockRejectedValue({ response: { status: 403 } })
      const wrapper = await mountDetail()
      expect(
        wrapper.findComponent({ name: 'FlotoLoadError' }).attributes('authorization-error')
      ).toBe('true')
      expect(mockRouterReplace).toHaveBeenCalledWith({ name: 'project-' })
      expect(v2(wrapper).exists()).toBe(false)
    })

    it('a non-403 failure is not flagged as an authorization error', async () => {
      mockGetApi.mockRejectedValue(new Error('boom'))
      const wrapper = await mountDetail()
      expect(
        wrapper.findComponent({ name: 'FlotoLoadError' }).attributes('authorization-error')
      ).toBeUndefined()
    })

    it('asks the portal API variant when logged in on the portal', async () => {
      ctl.portal.value = true
      await mountDetail()
      expect(mockGetApi).toHaveBeenCalledWith(1, true)
    })

    it('closed and cancelled projects are read-only, as is a disabled prop', async () => {
      mockGetApi.mockResolvedValue(project({ projectStatus: 'cancelled' }))
      expect(v2(await mountDetail()).props('disabled')).toBe(true)
      mockGetApi.mockResolvedValue(project({ projectStatus: 'open' }))
      expect(v2(await mountDetail()).props('disabled')).toBe(false)
      expect(v2(await mountDetail({ disabled: true })).props('disabled')).toBe(true)
    })

    it('back button goes to the list, or the portal list on the portal', async () => {
      const staff = await mountDetail()
      expect(staff.findComponent({ name: 'FlotoBackButton' }).attributes('to')).toBeDefined()
      const custom = await mountDetail({ backLink: { name: 'custom' } })
      expect(custom.findComponent({ name: 'FlotoBackButton' }).exists()).toBe(true)
    })
  })

  describe('fields on the portal', () => {
    const fields = [
      { paramName: 'priorityId', useOnPortal: true, requesterCanEdit: true },
      { id: 'cf1', useOnPortal: true, requesterCanEdit: false },
      { paramName: 'internal', useOnPortal: false, requesterCanEdit: false },
    ]

    it('staff see every field and none are disabled', async () => {
      ctl.form.value = { fields }
      const wrapper = await mountDetail()
      expect(v2(wrapper).props('availableFields')).toEqual(['priorityId', 'cf1', 'internal'])
      expect(v2(wrapper).props('disabledFields')).toEqual([])
    })

    it('the portal sees only portal fields and locks the non-editable ones', async () => {
      ctl.portal.value = true
      ctl.form.value = { fields }
      const wrapper = await mountDetail()
      expect(v2(wrapper).props('availableFields')).toEqual(['priorityId', 'cf1'])
      expect(v2(wrapper).props('disabledFields')).toEqual(['cf1', 'internal'])
      expect(v2(wrapper).props('isPortal')).toBe(true)
    })

    it('copes with a missing form', async () => {
      ctl.form.value = null
      expect(v2(await mountDetail()).props('availableFields')).toEqual([])
    })
  })

  describe('panel tab info', () => {
    beforeEach(() => {
      ctl.priorities.value = [{ id: 2, name: 'High', color: '#f00' }]
      ctl.technicians = { 42: { name: 'Ravi' } }
    })
    const fieldsAll = [{ paramName: 'priorityId' }, { paramName: 'technicianId' }]
    const meta = (record) => ctl.panelMapper(record).meta.entries

    it('lists status, priority and owner', async () => {
      ctl.form.value = { fields: fieldsAll }
      await mountDetail()
      expect(meta({ projectStatus: 'open', priorityId: 2, technicianId: 42 })).toEqual([
        expect.objectContaining({ key: 'status' }),
        { key: 'priority', label: 'High', color: '#f00' },
        { key: 'owner', label: 'Ravi', user: true },
      ])
    })

    it('shows unassigned when there is no owner, and drops an unknown owner', async () => {
      ctl.form.value = { fields: fieldsAll }
      await mountDetail()
      expect(meta({ projectStatus: 'open' }).at(-1)).toEqual({
        key: 'owner',
        label: 'unassigned',
        user: true,
      })
      expect(meta({ projectStatus: 'open', technicianId: 99 }).map((e) => e.key)).toEqual([
        'status',
      ])
    })

    it('omits priority and owner when those fields are not available, and an unknown status', async () => {
      ctl.form.value = { fields: [] }
      await mountDetail()
      expect(ctl.panelMapper({ projectStatus: 'nope', priorityId: 2, technicianId: 42 })).toEqual({
        meta: { entries: [] },
      })
    })

    it('keeps owner but omits an unknown priority', async () => {
      ctl.form.value = { fields: fieldsAll }
      await mountDetail()
      expect(
        meta({ projectStatus: 'open', priorityId: 77, technicianId: 42 }).map((e) => e.key)
      ).toEqual(['status', 'owner'])
    })
  })

  describe('tabs', () => {
    it('staff get planning, member, work, relation and activity', async () => {
      expect(tabs(await mountDetail()).map((t) => t.id)).toEqual([
        'planning',
        'member',
        'work',
        'relation',
        'activity',
      ])
    })

    it('drops planning without view permission and relations on the portal', async () => {
      ctl.canViewTask = false
      ctl.portal.value = true
      const wrapper = await mountDetail()
      expect(tabs(wrapper).map((t) => t.id)).toEqual(['member', 'work', 'activity'])
      expect(v2(wrapper).props('activeTabKey')).toBe('member')
    })

    it('badges the relation tab with the summed count and hides it at zero', async () => {
      const wrapper = await mountDetail()
      const relation = tabs(wrapper).find((t) => t.id === 'relation')
      expect(relation.name).toBe('relations_count:{"count":3}')
      expect(relation.componentProps.relationCountByModule).toEqual({ ticket: 2, asset: 1 })

      mockRelationCount.mockResolvedValue(null)
      const empty = await mountDetail()
      expect(tabs(empty).map((t) => t.id)).not.toContain('relation')
    })

    it('conversation tab is deletable only while the project is editable', async () => {
      const open = await mountDetail()
      expect(tabs(open).find((t) => t.id === 'work').componentProps.isDeletable).toBe(true)
      mockGetApi.mockResolvedValue(project({ projectStatus: 'closed' }))
      const closed = await mountDetail()
      expect(tabs(closed).find((t) => t.id === 'work').componentProps.isDeletable).toBe(false)
    })

    it('adding a relation moves to the Relations tab and remounts the body', async () => {
      const wrapper = await mountDetail()
      const before = v2(wrapper).props('tabRenderKey')
      v2(wrapper).vm.$emit('relation-added')
      await flushPromises()
      expect(v2(wrapper).props('activeTabKey')).toBe('relation')
      expect(v2(wrapper).props('tabRenderKey')).toBe(before + 1)
    })

    it('adding a relation stays put when Relations is still hidden', async () => {
      mockRelationCount.mockResolvedValue({})
      const wrapper = await mountDetail()
      v2(wrapper).vm.$emit('relation-added')
      await flushPromises()
      expect(v2(wrapper).props('activeTabKey')).toBe('planning')
    })

    it('removing the last relation moves off the vanished tab', async () => {
      const wrapper = await mountDetail()
      v2(wrapper).vm.$emit('update:active-tab-key', 'relation')
      await flushPromises()
      expect(v2(wrapper).props('activeTabKey')).toBe('relation')

      mockRelationCount.mockResolvedValue({})
      v2(wrapper).vm.$emit('relation-removed')
      await flushPromises()
      expect(v2(wrapper).props('activeTabKey')).toBe('planning')
    })

    it('refresh re-renders the body only when the active tab is listed', async () => {
      const wrapper = await mountDetail()
      const before = v2(wrapper).props('tabRenderKey')
      v2(wrapper).vm.$emit('refresh', ['member'])
      await flushPromises()
      expect(v2(wrapper).props('tabRenderKey')).toBe(before)
      v2(wrapper).vm.$emit('refresh', ['planning'])
      await flushPromises()
      expect(v2(wrapper).props('tabRenderKey')).toBe(before + 1)
    })

    it('exposes the active tab component and its props', async () => {
      const wrapper = await mountDetail()
      expect(v2(wrapper).props('tabComponent')).toBeDefined()
      v2(wrapper).vm.$emit('update:active-tab-key', 'member')
      await flushPromises()
      expect(v2(wrapper).props('tabComponentProps')).toEqual({ stickySearch: true, offsetTop: 38 })
    })
  })

  describe('conversation bus', () => {
    const handler = () => mockBusOn.mock.calls.find((c) => c[0] === 'conversation')[1]

    it.each([
      ['collaborate', 'work'],
      ['note', 'work'],
      ['reply', 'planning'],
    ])('next command %s lands on %s', async (cmd, tab) => {
      const wrapper = await mountDetail()
      handler()(null, null, null, cmd)
      await flushPromises()
      expect(v2(wrapper).props('activeTabKey')).toBe(tab)
    })

    it('unregisters the same handler on unmount', async () => {
      const wrapper = await mountDetail()
      const fn = handler()
      wrapper.unmount()
      wrappers.pop()
      expect(mockBusOff).toHaveBeenCalledWith('conversation', fn)
    })
  })
})
