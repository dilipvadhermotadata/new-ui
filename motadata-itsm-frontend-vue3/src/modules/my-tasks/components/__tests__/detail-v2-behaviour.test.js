import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { defineComponent, h } from 'vue'

const ctl = vi.hoisted(() => ({}))
const mocks = vi.hoisted(() => ({
  replace: vi.fn(),
  getMyTask: vi.fn(),
  updateTask: vi.fn(),
  fetchForm: vi.fn(),
  getRoute: vi.fn(),
  canUpdate: vi.fn(),
  canReopen: vi.fn(),
  fieldAccess: vi.fn(),
  taskFields: vi.fn(),
  portalFields: vi.fn(),
}))

vi.mock('vue-router', () => ({ useRouter: () => ({ replace: mocks.replace }) }))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, o) => (o ? `${k}:${o.module}` : k),
    tc: (k) => k,
  }),
}))
vi.mock('../../my-tasks-api', () => ({
  getMyTaskApi: (...a) => mocks.getMyTask(...a),
  getMyTaskupdateApi: (...a) => mocks.updateTask(...a),
}))
vi.mock('@/state/status/helpers', async () => {
  const { ref } = await import('vue')
  ctl.finder = ref(undefined)
  return { useStatusComputed: () => ({ taskStatus: ref([]), taskFindStatus: ctl.finder }) }
})
vi.mock('@/state/priority/helpers', async () => {
  const { ref } = await import('vue')
  return { usePriorityComputed: () => ({ priorities: ref([]) }) }
})
vi.mock('@/state/technician/helpers', async () => {
  const { ref } = await import('vue')
  return { useTechnicianComputed: () => ({ technician: ref(() => ({})) }) }
})
vi.mock('@/composables/usePanelTabInfo', () => ({ usePanelTabInfo: vi.fn() }))
vi.mock('@/state/form/helpers', async () => {
  const { ref } = await import('vue')
  ctl.taskForm = ref({ fields: [] })
  return {
    useFormComputed: () => ({
      taskFields: (...a) => mocks.taskFields(...a),
      taskForm: ctl.taskForm,
      getPortalFields: (...a) => mocks.portalFields(...a),
    }),
    useFormMethods: () => ({ fetchForm: mocks.fetchForm }),
  }
})
vi.mock('@/state/auth/helpers', async () => {
  const { ref } = await import('vue')
  ctl.portal = ref(false)
  return { useAuthComputed: () => ({ isPortalLogin: ctl.portal, user: ref({ id: 1 }) }) }
})
vi.mock('@/composables/useTaskPermission', () => ({
  useTaskPermissions: () => ({ canUpdateTask: mocks.canUpdate, canReopenTask: mocks.canReopen }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: (...a) => mocks.getRoute(...a) }),
}))
vi.mock('@/modules/support-portal/helpers/field-access', () => ({
  getFieldByRequesterAccess: (...a) => mocks.fieldAccess(...a),
}))
vi.mock('@/constants', () => ({
  default: {
    TASK: 'task',
    PROJECT: 'project',
    REQUEST: 'request',
    CHANGE: 'change',
    PROBLEM: 'problem',
    RELEASE: 'release',
    SERVICE_CATALOG: 'service_catalog',
  },
}))
vi.mock('../detail/detail-v2.vue', async () => {
  const { defineComponent: d, h: hh } = await import('vue')
  return {
    __esModule: true,
    default: d({
      name: 'MyTaskDetailV2',
      props: [
        'disabled',
        'resource',
        'moduleName',
        'updateApi',
        'allowedSystemFields',
        'singleFieldRulesStateFn',
        'allowedTabs',
        'activeTabKey',
        'tabComponent',
        'tabComponentProps',
        'tabRenderKey',
      ],
      emits: ['update:active-tab-key', 'update:model-value', 'refresh'],
      setup:
        (_, { slots }) =>
        () =>
          hh('div', [slots['before-title']?.(), slots.actions?.()]),
    }),
  }
})
vi.mock('@/components/conversation/v2/conversation-container-v2.vue', async () => {
  const { defineComponent: d, h: hh } = await import('vue')
  return {
    __esModule: true,
    default: d({ name: 'ConversationContainerV2', setup: () => () => hh('div') }),
  }
})
vi.mock('@/components/audit/audit-container.vue', async () => {
  const { defineComponent: d, h: hh } = await import('vue')
  return { __esModule: true, default: d({ name: 'AuditContainer', setup: () => () => hh('div') }) }
})
vi.mock('@/components/check-list/check-list-container.vue', async () => {
  const { defineComponent: d, h: hh } = await import('vue')
  return {
    __esModule: true,
    default: d({ name: 'CheckListContainer', setup: () => () => hh('div') }),
  }
})

import Detail from '../detail-v2.vue'

const loaded = (over = {}) => ({ id: 1, subject: 'T', statusId: 5, moduleName: 'request', ...over })

describe('TasksDetailV2 behaviour', () => {
  const wrappers = []
  let rules
  const mountIt = async (props = {}, attrs = {}) => {
    const w = mount(Detail, {
      props: { resourceId: 1, moduleName: 'task', ...props },
      attrs,
      global: {
        provide: { formRulesContext: rules },
        config: { errorHandler: (e) => ctl.errors.push(e) },
        stubs: {
          FlotoBackButton: defineComponent({
            name: 'FlotoBackButton',
            props: ['to'],
            setup: () => () => h('i'),
          }),
        },
      },
    })
    wrappers.push(w)
    await flushPromises()
    return w
  }
  const shell = (w) => w.findComponent({ name: 'MyTaskDetailV2' })

  beforeEach(() => {
    ctl.errors = []
    Object.values(mocks).forEach((f) => f.mockReset())
    mocks.getMyTask.mockResolvedValue(loaded())
    mocks.updateTask.mockResolvedValue({ subject: 'Updated' })
    mocks.getRoute.mockImplementation((m, a) => ({ name: `${m}.${a ?? ''}` }))
    mocks.canUpdate.mockReturnValue(true)
    mocks.taskFields.mockReturnValue([])
    mocks.portalFields.mockReturnValue([])
    mocks.fieldAccess.mockImplementation((f) => f)
    ctl.finder.value = undefined
    ctl.portal.value = false
    ctl.taskForm.value = { fields: [] }
    rules = { fieldRulesState: {} }
  })
  afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))

  describe('loading', () => {
    it('fetches the task and the module form, then feeds the shell', async () => {
      const w = await mountIt({ resourceId: 9 })
      expect(mocks.getMyTask).toHaveBeenCalledWith(9)
      expect(mocks.fetchForm).toHaveBeenCalledWith('task')
      expect(shell(w).props()).toMatchObject({
        resource: loaded(),
        moduleName: 'task',
        disabled: false,
        activeTabKey: 'checklist',
        tabRenderKey: 1,
      })
      expect(shell(w).props('tabComponent').name).toBe('CheckListContainer')
      expect(shell(w).props('tabComponentProps')).toEqual({ showProgress: true })
    })

    it('forwards unknown attributes to the shell', async () => {
      const w = await mountIt({}, { 'data-x': '1' })
      expect(shell(w).attributes('data-x')).toBe('1')
    })

    it('a failed load sends the user back to my tasks', async () => {
      mocks.getMyTask.mockRejectedValue(new Error('x'))
      const w = await mountIt()
      expect(mocks.replace).toHaveBeenCalledWith({ name: 'my-tasks' })
      expect(shell(w).exists()).toBe(false)
    })

    it('reloads when the resource id changes', async () => {
      const w = await mountIt()
      await w.setProps({ resourceId: 2 })
      expect(mocks.getMyTask).toHaveBeenLastCalledWith(2)
    })
  })

  describe('tabs', () => {
    it('comments are editable when the user may update the task', async () => {
      const w = await mountIt()
      const comment = shell(w)
        .props('allowedTabs')
        .find((t) => t.id === 'comment')
      expect(mocks.canUpdate).toHaveBeenCalledWith('task')
      expect(comment.componentProps).toMatchObject({ alwaysEditable: true, disabled: false })
    })

    it('comments are read-only without update rights', async () => {
      mocks.canUpdate.mockReturnValue(false)
      const w = await mountIt()
      const comment = shell(w)
        .props('allowedTabs')
        .find((t) => t.id === 'comment')
      expect(comment.componentProps).toMatchObject({ alwaysEditable: false, disabled: true })
    })

    it('unsupported parent modules lose the checklist and start on comments', async () => {
      mocks.getMyTask.mockResolvedValue(loaded({ moduleName: 'asset' }))
      const w = await mountIt()
      expect(
        shell(w)
          .props('allowedTabs')
          .find((t) => t.id === 'checklist').disabled
      ).toBe(true)
      expect(shell(w).props('activeTabKey')).toBe('comment')
    })

    it('the shell can switch tabs', async () => {
      const w = await mountIt()
      await shell(w).vm.$emit('update:active-tab-key', 'activity')
      expect(shell(w).props('activeTabKey')).toBe('activity')
      expect(shell(w).props('tabComponent').name).toBe('AuditContainer')
      expect(shell(w).props('tabComponentProps')).toEqual({})
    })

    it('an unknown active tab yields no component', async () => {
      const w = await mountIt()
      await shell(w).vm.$emit('update:active-tab-key', 'nope')
      expect(shell(w).props('tabComponent')).toBeUndefined()
    })
  })

  describe('closed tasks', () => {
    it('disables the shell when the status is the closed one', async () => {
      ctl.finder.value = (name) => (name === 'closed' ? { id: 5 } : { id: 1 })
      expect(shell(await mountIt()).props('disabled')).toBe(true)
    })

    it.each([
      ['no closed status configured', (name) => undefined],
      ['a different status', (name) => ({ id: 77 })],
    ])('stays editable with %s', async (_, finder) => {
      ctl.finder.value = finder
      expect(shell(await mountIt()).props('disabled')).toBe(false)
    })
  })

  describe('updates', () => {
    it('saves a change, merges it and notifies onChange', async () => {
      const onChange = vi.fn()
      const w = await mountIt({ onChange })
      const result = await shell(w).props('updateApi')({ subject: 'x' })
      expect(mocks.updateTask).toHaveBeenCalledWith({ id: 1, subject: 'x' })
      expect(result).toEqual({ subject: 'Updated' })
      expect(onChange).toHaveBeenCalledWith({ subject: 'Updated' })
      expect(shell(w).props('resource')).toMatchObject({ id: 1, subject: 'Updated', statusId: 5 })
    })

    it('works without an onChange listener', async () => {
      const w = await mountIt()
      await shell(w).vm.$emit('update:model-value', { subject: 'x' })
      await flushPromises()
      expect(mocks.updateTask).toHaveBeenCalled()
      expect(ctl.errors).toEqual([])
    })

    it('an empty change just reloads and re-renders the comment tab', async () => {
      const w = await mountIt()
      await shell(w).vm.$emit('update:active-tab-key', 'comment')
      await shell(w).props('updateApi')({})
      await flushPromises()
      expect(mocks.updateTask).not.toHaveBeenCalled()
      expect(mocks.getMyTask).toHaveBeenCalledTimes(2)
      expect(shell(w).props('tabRenderKey')).toBe(2)
    })

    it('a refresh from another tab does not bump the render key', async () => {
      const w = await mountIt()
      await shell(w).vm.$emit('refresh', ['comment'])
      await flushPromises()
      expect(shell(w).props('tabRenderKey')).toBe(1)
    })

    it('a refresh with a loader shows it only while fetching', async () => {
      const w = await mountIt()
      let release
      mocks.getMyTask.mockReturnValueOnce(new Promise((r) => (release = r)))
      await shell(w).vm.$emit('refresh', undefined, true)
      expect(w.findComponent({ name: 'FlotoContentLoader' }).attributes('loading')).toBe('true')
      release(loaded({ subject: 'Fresh' }))
      await flushPromises()
      expect(w.findComponent({ name: 'FlotoContentLoader' }).attributes('loading')).toBe('false')
      expect(shell(w).props('resource').subject).toBe('Fresh')
    })
  })

  describe('back button', () => {
    it('is shown on a page and links to my tasks by default', async () => {
      const w = await mountIt({ isPage: true })
      expect(mocks.getRoute).toHaveBeenCalledWith('my-tasks', '')
      expect(w.findComponent({ name: 'FlotoBackButton' }).exists()).toBe(true)
    })

    it('links to the portal task list for requesters', async () => {
      ctl.portal.value = true
      await mountIt({ isPage: true })
      expect(mocks.getRoute).toHaveBeenCalledWith('support-portal', 'my-tasks')
    })

    it('an explicit back link wins', async () => {
      const w = await mountIt({ isPage: true, backLink: { name: 'custom' } })
      expect(w.findComponent({ name: 'FlotoBackButton' }).props('to')).toEqual({ name: 'custom' })
    })

    it('a panel renders the default slot instead', async () => {
      const w = mount(Detail, {
        props: { resourceId: 1, moduleName: 'task' },
        slots: { default: '<b class="panel-title">T</b>' },
        global: { provide: { formRulesContext: rules } },
      })
      wrappers.push(w)
      await flushPromises()
      expect(w.find('.panel-title').exists()).toBe(true)
      expect(w.findComponent({ name: 'FlotoBackButton' }).exists()).toBe(false)
    })
  })

  describe('system fields', () => {
    it('technicians see the system fields of the task form', async () => {
      mocks.taskFields.mockReturnValue([
        { paramName: 'statusId', isSystemField: true },
        { paramName: 'cf', isSystemField: false },
      ])
      const w = await mountIt()
      expect(mocks.taskFields).toHaveBeenCalledWith({ exclude: [] })
      expect(shell(w).props('allowedSystemFields')).toEqual(['statusId'])
    })

    it('tolerates a form with no fields', async () => {
      mocks.taskFields.mockReturnValue(undefined)
      expect(shell(await mountIt()).props('allowedSystemFields')).toEqual([])
    })

    it('requesters are limited by requester access to the portal fields', async () => {
      ctl.portal.value = true
      const portal = [{ paramName: 'a', isSystemField: true }]
      mocks.portalFields.mockReturnValue(portal)
      mocks.fieldAccess.mockReturnValue([
        { paramName: 'a', isSystemField: true },
        { paramName: 'b' },
      ])
      const w = await mountIt()
      expect(mocks.portalFields).toHaveBeenCalledWith('task')
      expect(mocks.fieldAccess).toHaveBeenCalledWith(portal, { id: 1 })
      expect(shell(w).props('allowedSystemFields')).toEqual(['a'])
    })
  })

  describe('field rule state', () => {
    const rulesFor = async (name) => shell(await mountIt()).props('singleFieldRulesStateFn')(name)

    it('returns {} without a field name', async () => {
      expect(await rulesFor(undefined)).toEqual({})
    })

    it('technicians get the form-rule state for the field', async () => {
      rules = { fieldRulesState: { priorityId: { disable: true } } }
      expect(await rulesFor('priorityId')).toEqual({ disable: true })
      expect(await rulesFor('other')).toEqual({})
    })

    it('technicians without a rules context get {}', async () => {
      rules = undefined
      expect(await rulesFor('priorityId')).toEqual({})
    })

    it.each([
      ['field not editable by requesters', { requesterCanEdit: false }, {}, true],
      ['editable and no rule', { requesterCanEdit: true }, {}, undefined],
      ['editable but a rule disables it', { requesterCanEdit: true }, { disable: true }, true],
    ])('requester: %s -> disable=%s', async (_, field, state, disable) => {
      ctl.portal.value = true
      ctl.taskForm.value = { fields: [{ paramName: 'priorityId', ...field }] }
      rules = { fieldRulesState: { priorityId: state } }
      expect((await rulesFor('priorityId')).disable).toBe(disable)
    })

    it('requester: a field missing from the form is locked', async () => {
      ctl.portal.value = true
      rules = { fieldRulesState: {} }
      expect(await rulesFor('ghost')).toMatchObject({ disable: true })
    })

    it('requester: copes with a missing form and rules context', async () => {
      ctl.portal.value = true
      ctl.taskForm.value = undefined
      rules = undefined
      expect(await rulesFor('x')).toMatchObject({ disable: true })
    })
  })

  describe('reopen', () => {
    it('reopens with the open status id', async () => {
      ctl.finder.value = (name) => (name === 'open' ? { id: 1 } : { id: 5 })
      const w = await mountIt()
      await w.vm.handleReopenTask()
      await flushPromises()
      expect(mocks.updateTask).toHaveBeenCalledWith({ id: 1, statusId: 1 })
    })

    it.each([
      ['no finder', undefined],
      ['no open status', (name) => (name === 'open' ? undefined : { id: 5 })],
    ])('does nothing with %s', async (_, finder) => {
      ctl.finder.value = finder
      const w = await mountIt()
      w.vm.handleReopenTask()
      await flushPromises()
      expect(mocks.updateTask).not.toHaveBeenCalled()
    })
  })
})
