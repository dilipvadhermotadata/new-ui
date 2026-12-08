import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { slotStub } from '@tests/helpers/slot-stub'

const ctl = vi.hoisted(() => ({}))
const mocks = vi.hoisted(() => ({
  replace: vi.fn(),
  setPanelName: vi.fn(),
  getChange: vi.fn(),
  getRelationCount: vi.fn(),
  searchSignatures: vi.fn(),
  updateApi: vi.fn(),
  findStatus: vi.fn(),
  findStatusFromId: vi.fn(),
  closeForm: vi.fn(),
}))
const mk = await vi.hoisted(async () => {
  const { defineComponent, h } = await import('vue')
  return (name, props = []) =>
    defineComponent({
      name,
      props,
      emits: ['relation-added', 'relation-removed', 'refresh-page', 'refresh'],
      setup:
        (_, { slots }) =>
        () =>
          h('div', { class: `tab-${name}` }, slots.default?.()),
    })
})

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: 5 } }),
  useRouter: () => ({ replace: mocks.replace }),
}))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: (m, n) => ({ name: `${m}.${n}` }) }),
}))
vi.mock('@/composables/useOpenPanels', () => ({
  useOpenPanels: () => ({ setPanelName: mocks.setPanelName }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ user: { value: { id: 1 } }, isPortalLogin: { value: true } }),
}))
vi.mock('@/state/form', () => ({
  useFormComputed: () => ({}),
  useFormMethods: () => ({ fetchForm: vi.fn() }),
}))
vi.mock('@/state/status', () => ({
  useStatusComputed: () => ({}),
  useStatusMethods: () => ({
    findStatus: (...a) => mocks.findStatus(...a),
    findStatusFromId: (...a) => mocks.findStatusFromId(...a),
  }),
}))
vi.mock('@/state/custom-rules/helpers', () => ({ useCustomRulesComputed: () => ({}) }))
vi.mock('@/state/support-portal-config/helpers', async () => {
  const { ref } = await import('vue')
  ctl.approvalTab = ref(true)
  ctl.signatureTab = ref(false)
  return {
    useSupportPortalConfigComputed: () => ({
      allowRequesterToAccestTicketApprovalTab: ctl.approvalTab,
      allowRequesterToAccestTicketSignatureTab: ctl.signatureTab,
    }),
  }
})
vi.mock('@/components/relation/relation-api', () => ({
  getRelationCountApi: (...a) => mocks.getRelationCount(...a),
}))
vi.mock('@/modules/digital-signature/digital-signature-api', () => ({
  searchResourceDigitalSignaturesApi: (...a) => mocks.searchSignatures(...a),
}))
vi.mock('../../support-portal-api', () => ({
  getChangeDetailsApi: (...a) => mocks.getChange(...a),
}))
vi.mock('@/modules/ticket/ticket-api', () => ({ updateApi: (...a) => mocks.updateApi(...a) }))
vi.mock('@/modules/ticket/components/helpers/change-stage-tabs', () => ({
  getDisabledTabsForStage: () => [],
}))
vi.mock('@/utils/status', () => ({ stageConstants: { PLANNING: 'planning' } }))

vi.mock('@/components/conversation/v2/conversation-container-v2.vue', () => ({
  __esModule: true,
  default: mk('ConversationContainer', ['disabled', 'isDeletable', 'resourceId', 'moduleName']),
}))
vi.mock('@/components/task/task-container.vue', () => ({
  __esModule: true,
  default: mk('TaskContainer', ['disabled', 'resourceId']),
}))
vi.mock('@/components/relation/relation-container.vue', () => ({
  __esModule: true,
  default: mk('RelationContainer', ['disabled', 'defaultActive']),
}))
vi.mock('@/components/approval/approval-container.vue', () => ({
  __esModule: true,
  default: mk('ApprovalContainer', ['disabled']),
}))
vi.mock('@/components/signature/signature-container.vue', () => ({
  __esModule: true,
  default: mk('SignatureContainer', ['disabled']),
}))
vi.mock('@/modules/ticket/components/change-activity-tab.vue', () => ({
  __esModule: true,
  default: mk('ChangeActivityTab', ['changeStage', 'disabled', 'resourceId', 'resource']),
}))
vi.mock('@/components/note-rules/note-rules.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    __esModule: true,
    default: defineComponent({
      name: 'NoteRules',
      props: ['createFn'],
      setup(_, { expose }) {
        expose({ closeForm: () => mocks.closeForm() })
        return () => h('div')
      },
    }),
  }
})
vi.mock('@/components/providers/suggested-field-value-provider.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    __esModule: true,
    default: defineComponent({
      name: 'SuggestedFieldValuesProvider',
      setup:
        (_, { slots }) =>
        () =>
          h('div', slots.default?.()),
    }),
  }
})
vi.mock('@/modules/ticket/components/detail/detail-v2.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    __esModule: true,
    default: defineComponent({
      name: 'DetailV2',
      props: [
        'resource',
        'moduleName',
        'updateApi',
        'changeStage',
        'allowedTabs',
        'activeTabKey',
        'portalPanels',
        'disabled',
        'isPortal',
      ],
      emits: ['update:active-tab-key'],
      setup:
        (_, { slots }) =>
        () =>
          h('div', [slots['before-title']?.(), slots.actions?.(), slots['tab-content']?.()]),
    }),
  }
})

import ChangeDetail from '../../views/change-detail.vue'

const ticket = (over = {}) => ({ id: 5, name: 'CHG-5', subject: 'Move', statusId: 10, ...over })

describe('ChangeDetailView behaviour', () => {
  const wrappers = []
  const mountIt = async (props = {}) => {
    const w = mount(ChangeDetail, {
      props,
      global: {
        stubs: { MTooltip: slotStub('MTooltip') },
        config: { errorHandler: (e) => ctl.errors.push(e) },
      },
    })
    wrappers.push(w)
    await flushPromises()
    return w
  }
  const detail = (w) => w.findComponent({ name: 'DetailV2' })
  const tabIds = (w) =>
    detail(w)
      .props('allowedTabs')
      .map((t) => t.id)

  beforeEach(() => {
    ctl.errors = []
    Object.values(mocks).forEach((f) => f.mockReset())
    mocks.getChange.mockResolvedValue(ticket())
    mocks.getRelationCount.mockResolvedValue({})
    mocks.searchSignatures.mockResolvedValue({ items: [] })
    mocks.updateApi.mockResolvedValue({ subject: 'Updated' })
    mocks.findStatus.mockImplementation((m, name) => ({ id: name === 'closed' ? 99 : 7 }))
    mocks.findStatusFromId.mockReturnValue({ stage: 'planning' })
    ctl.approvalTab.value = true
    ctl.signatureTab.value = false
  })
  afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))

  it('loads the change from the route id and hands it to the detail shell', async () => {
    const w = await mountIt()
    expect(mocks.getChange).toHaveBeenCalledWith(5)
    expect(detail(w).props()).toMatchObject({
      resource: ticket(),
      moduleName: 'change',
      changeStage: 'planning',
      disabled: true,
      portalPanels: ['properties', 'activity', 'notifications'],
      activeTabKey: 'change_activity',
    })
    expect(tabIds(w)).toEqual(['change_activity', 'work', 'task', 'approval'])
    expect(w.findComponent({ name: 'ChangeActivityTab' }).props('changeStage')).toBe('planning')
  })

  it('prefers the resourceId prop of the split-view pane over the route', async () => {
    await mountIt({ resourceId: 42, isPage: false })
    expect(mocks.getChange).toHaveBeenCalledWith(42)
  })

  it('a stage lookup miss leaves the stage undefined', async () => {
    mocks.findStatusFromId.mockReturnValue(undefined)
    const w = await mountIt()
    expect(detail(w).props('changeStage')).toBeUndefined()
  })

  describe('page vs panel', () => {
    it('a page shows the back button and does not register a panel name', async () => {
      const w = await mountIt()
      expect(w.find('.stub-FlotoBackButton').exists()).toBe(true)
      expect(mocks.setPanelName).not.toHaveBeenCalled()
    })

    it('a panel hides the back button and names itself', async () => {
      const w = await mountIt({ isPage: false })
      expect(w.find('.stub-FlotoBackButton').exists()).toBe(false)
      expect(mocks.setPanelName).toHaveBeenCalledWith(5, 'change', 'CHG-5', 'Move')
    })
  })

  describe('load failure', () => {
    it('404 redirects to the not-found page', async () => {
      mocks.getChange.mockRejectedValue({ response: { status: 404 } })
      const w = await mountIt()
      expect(mocks.replace).toHaveBeenCalledWith({ name: '404' })
      expect(detail(w).exists()).toBe(false)
    })

    it('403 shows the load error as an authorization error', async () => {
      mocks.getChange.mockRejectedValue({ response: { status: 403 } })
      const w = await mountIt()
      expect(mocks.replace).not.toHaveBeenCalled()
      const err = w.findComponent({ name: 'FlotoLoadError' })
      expect(err.exists()).toBe(true)
      expect(err.attributes('authorization-error')).toBe('true')
    })

    it('other errors show a plain load error', async () => {
      mocks.getChange.mockRejectedValue({ response: { status: 500 } })
      const w = await mountIt()
      expect(w.findComponent({ name: 'FlotoLoadError' }).attributes('authorization-error')).toBe(
        'false'
      )
    })
  })

  describe('tabs', () => {
    it('drops the approval tab when the portal config forbids it', async () => {
      ctl.approvalTab.value = false
      expect(tabIds(await mountIt())).toEqual(['change_activity', 'work', 'task'])
    })

    it.each([
      ['no approval status', { showApprovalTab: false }, false],
      ['pre_approved', { approvalStatus: 'pre_approved', showApprovalTab: false }, false],
      ['pending approval keeps it', { approvalStatus: 'pending', showApprovalTab: false }, true],
      ['server says show', { showApprovalTab: true }, true],
      ['flag absent', {}, true],
    ])('approval tab with %s -> shown=%s', async (_, over, shown) => {
      mocks.getChange.mockResolvedValue(ticket(over))
      expect(tabIds(await mountIt()).includes('approval')).toBe(shown)
    })

    it('adds a relation tab with the summed count once relations exist', async () => {
      mocks.getRelationCount.mockResolvedValue({ ticket: 2, asset: 1 })
      const w = await mountIt()
      expect(mocks.getRelationCount).toHaveBeenCalledWith('change', 5)
      const relation = detail(w)
        .props('allowedTabs')
        .find((t) => t.id === 'relation')
      expect(relation.count).toBe(3)
    })

    it('recounts relations when one is added or removed', async () => {
      mocks.getRelationCount.mockResolvedValue({ a: 1 })
      const w = await mountIt()
      await detail(w).vm.$emit('update:active-tab-key', 'relation')
      await flushPromises()
      mocks.getRelationCount.mockResolvedValue({ a: 1, b: 4 })
      w.findComponent({ name: 'RelationContainer' }).vm.$emit('relation-added')
      await flushPromises()
      expect(
        detail(w)
          .props('allowedTabs')
          .find((t) => t.id === 'relation').count
      ).toBe(5)
      mocks.getRelationCount.mockResolvedValue({})
      w.findComponent({ name: 'RelationContainer' }).vm.$emit('relation-removed')
      await flushPromises()
      expect(tabIds(w)).not.toContain('relation')
    })

    it('switching tabs swaps the rendered tab and only Collaboration is editable', async () => {
      const w = await mountIt()
      expect(w.findComponent({ name: 'ChangeActivityTab' }).props('disabled')).toBe(true)
      await detail(w).vm.$emit('update:active-tab-key', 'work')
      const work = w.findComponent({ name: 'ConversationContainer' })
      expect(work.props()).toMatchObject({ disabled: false, resourceId: 5, moduleName: 'change' })
      await detail(w).vm.$emit('update:active-tab-key', 'task')
      await flushPromises()
      expect(w.findComponent({ name: 'TaskContainer' }).props('disabled')).toBe(true)
    })

    it('notes are deletable unless the change is closed', async () => {
      const open = await mountIt()
      await detail(open).vm.$emit('update:active-tab-key', 'work')
      expect(open.findComponent({ name: 'ConversationContainer' }).props('isDeletable')).toBe(true)
      mocks.getChange.mockResolvedValue(ticket({ statusId: 99 }))
      const closed = await mountIt()
      await detail(closed).vm.$emit('update:active-tab-key', 'work')
      expect(closed.findComponent({ name: 'ConversationContainer' }).props('isDeletable')).toBe(
        false
      )
    })

    it('an unknown active tab renders nothing', async () => {
      const w = await mountIt()
      await detail(w).vm.$emit('update:active-tab-key', 'nope')
      expect(w.find('[class^="tab-"]').exists()).toBe(false)
    })
  })

  describe('signature tab', () => {
    it('is not queried when the portal config forbids it', async () => {
      await mountIt()
      expect(mocks.searchSignatures).not.toHaveBeenCalled()
    })

    it('appears only when signatures exist', async () => {
      ctl.signatureTab.value = true
      mocks.searchSignatures.mockResolvedValue({ items: [{ id: 1 }] })
      const w = await mountIt()
      expect(mocks.searchSignatures).toHaveBeenCalledWith('change', 5, undefined, 1, 0)
      expect(tabIds(w)).toContain('signature')
    })

    it('is hidden when none exist', async () => {
      ctl.signatureTab.value = true
      expect(tabIds(await mountIt())).not.toContain('signature')
    })

    it('is hidden when the lookup fails', async () => {
      ctl.signatureTab.value = true
      mocks.searchSignatures.mockRejectedValue(new Error('x'))
      expect(tabIds(await mountIt())).not.toContain('signature')
    })

    it('is hidden when items is not a list', async () => {
      ctl.signatureTab.value = true
      mocks.searchSignatures.mockResolvedValue({ items: null })
      expect(tabIds(await mountIt())).not.toContain('signature')
    })
  })

  describe('updates', () => {
    it('saves a change set and merges the response into the resource', async () => {
      const w = await mountIt()
      const result = await detail(w).props('updateApi')({ subject: 'x' })
      expect(mocks.updateApi).toHaveBeenCalledWith('change', { id: 5, subject: 'x' }, true)
      expect(result).toEqual({ subject: 'Updated' })
      expect(detail(w).props('resource')).toMatchObject({ id: 5, subject: 'Updated' })
    })

    it('an empty change set just refreshes and jumps to the approval tab', async () => {
      const w = await mountIt()
      await detail(w).props('updateApi')({})
      await flushPromises()
      expect(mocks.updateApi).not.toHaveBeenCalled()
      expect(mocks.getChange).toHaveBeenCalledTimes(2)
      expect(detail(w).props('activeTabKey')).toBe('approval')
    })

    it('stays put when the approval tab is not available', async () => {
      ctl.approvalTab.value = false
      const w = await mountIt()
      await detail(w).props('updateApi')({})
      await flushPromises()
      expect(detail(w).props('activeTabKey')).toBe('change_activity')
    })

    it('adding a note updates then closes the drawer and refreshes the work tab', async () => {
      const w = await mountIt()
      await w.findComponent({ name: 'NoteRules' }).props('createFn')({ note: 'hi' })
      expect(mocks.updateApi).toHaveBeenCalledWith('change', { id: 5, note: 'hi' }, true)
      expect(mocks.closeForm).toHaveBeenCalled()
      expect(mocks.getChange).toHaveBeenCalledTimes(2)
    })
  })

  describe('refreshing', () => {
    it('the refresh button reloads behind the loader and restores the tab', async () => {
      const w = await mountIt()
      let release
      mocks.getChange.mockReturnValueOnce(new Promise((r) => (release = r)))
      await w.find('.stub-MButton').trigger('click')
      expect(w.findComponent({ name: 'FlotoContentLoader' }).attributes('loading')).toBe('true')
      release(ticket({ subject: 'Fresh' }))
      await flushPromises()
      expect(w.findComponent({ name: 'FlotoContentLoader' }).attributes('loading')).toBe('false')
      expect(detail(w).props('resource').subject).toBe('Fresh')
    })

    it('a tab-requested refresh keeps the loader off', async () => {
      const w = await mountIt()
      await w.findComponent({ name: 'ChangeActivityTab' }).vm.$emit('refresh', ['change_activity'])
      await flushPromises()
      expect(mocks.getChange).toHaveBeenCalledTimes(2)
      expect(w.findComponent({ name: 'FlotoContentLoader' }).attributes('loading')).toBe('false')
    })

    it('refresh-page returns to the planning tab and reloads', async () => {
      const w = await mountIt()
      await detail(w).vm.$emit('update:active-tab-key', 'task')
      await flushPromises()
      w.findComponent({ name: 'TaskContainer' }).vm.$emit('refresh-page')
      await flushPromises()
      expect(detail(w).props('activeTabKey')).toBe('change_activity')
      expect(mocks.getChange).toHaveBeenCalledTimes(2)
    })
  })

  it('exposes a back route to my changes', async () => {
    const w = await mountIt()
    expect(w.find('.stub-FlotoBackButton').attributes('to')).toBeDefined()
  })
})
