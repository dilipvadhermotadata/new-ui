import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { defineComponent, h, ref, computed, onMounted } from 'vue'
import { slotStub } from '@tests/helpers/slot-stub'
import { emitModel } from '@tests/helpers/emit-model'

const ctl = vi.hoisted(() => ({
  route: { params: { id: 3 } },
  hostResource: null,
  affix: undefined,
  portal: null,
  user: null,
}))
const mocks = vi.hoisted(() => ({
  replace: vi.fn(),
  resolve: vi.fn(),
  getApprover: vi.fn(),
  getSettings: vi.fn(),
  updateApprover: vi.fn(),
  getRelationCount: vi.fn(),
  initModule: vi.fn(),
  setPanelName: vi.fn(),
  getRoute: vi.fn(),
  getModuleRoute: vi.fn(),
  buildOwnTabs: vi.fn(),
  tabsArgs: vi.fn(),
  openForm: vi.fn(),
  closeForm: vi.fn(),
}))

vi.mock('vue-router', () => ({
  useRoute: () => ctl.route,
  useRouter: () => ({ replace: mocks.replace, resolve: mocks.resolve }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => `tc:${k}` }),
}))
vi.mock('@state/auth/helpers', async () => {
  const { ref: r } = await import('vue')
  ctl.portal = r(false)
  ctl.user = r({ delegatorApproval: [] })
  return { useAuthComputed: () => ({ isPortalLogin: ctl.portal, user: ctl.user }) }
})
vi.mock('@state/form/helpers', async () => {
  const { ref: r } = await import('vue')
  return {
    useFormComputed: () => ({ assetForm: r({ fields: [] }) }),
    useFormMethods: () => ({ fetchForm: vi.fn() }),
  }
})
vi.mock('@state/asset-type/helpers', async () => {
  const { ref: r } = await import('vue')
  return { useAssetTypeComputed: () => ({ assetTypes: r([]) }) }
})
vi.mock('@state/ci-type/helpers', async () => {
  const { ref: r } = await import('vue')
  return { useCiTypeComputed: () => ({ ciTypes: r([]) }) }
})
vi.mock('@state/modulesStore', () => ({
  useModulesStore: () => ({
    getRoute: (...a) => mocks.getRoute(...a),
    getModuleRoute: (...a) => mocks.getModuleRoute(...a),
  }),
}))
vi.mock('@/composables/useOpenPanels', () => ({
  useOpenPanels: () => ({ setPanelName: mocks.setPanelName }),
}))
vi.mock('@/composables/useApprovalDetailHost', () => ({ provideApprovalDetailHost: vi.fn() }))
vi.mock('../../composables/useInitMyApprovalModule', () => ({
  useInitMyApprovalModule: () => mocks.initModule,
}))
vi.mock('../../composables/useApprovalDetailTabs', async () => {
  const { ref: r, computed: c } = await import('vue')
  ctl.tabs = r([])
  ctl.activeTab = r(undefined)
  ctl.sidebar = r(undefined)
  return {
    useApprovalDetailTabs: (args) => {
      mocks.tabsArgs(args)
      const activeTab = c(() => {
        args.ownTabs.value
        return ctl.activeTab.value
      })
      return { tabs: ctl.tabs, activeTab, sidebarAccess: ctl.sidebar }
    },
  }
})
vi.mock('../../helpers/approval-detail-tabs', async () => {
  const actual = {
    TAB_GROUP: {
      TICKET: 'ticket',
      ASSET: 'asset',
      PURCHASE: 'purchase',
      ASSET_MOVEMENT: 'asset_movement',
    },
  }
  const groups = {
    request: 'ticket',
    problem: 'ticket',
    change: 'ticket',
    release: 'ticket',
    asset_hardware: 'asset',
    asset_non_it: 'asset',
    asset_consumable: 'asset',
    cmdb: 'asset',
    purchase: 'purchase',
    asset_movement: 'asset_movement',
  }
  return {
    ...actual,
    getApprovalTabGroup: (m) => groups[m],
    buildOwnTabs: (...a) => mocks.buildOwnTabs(...a),
  }
})
vi.mock('@components/approval/approval-api', () => ({
  updateApproverApi: (...a) => mocks.updateApprover(...a),
}))
vi.mock('@modules/approval/approval-api', () => ({
  getApprovalSettingApi: (...a) => mocks.getSettings(...a),
}))
vi.mock('../../my-approval-api', () => ({ getApproverApi: (...a) => mocks.getApprover(...a) }))
vi.mock('@components/relation/relation-api', () => ({
  getRelationCountApi: (...a) => mocks.getRelationCount(...a),
}))
vi.mock('@/utils/get-icon', () => ({ getIcon: (k) => (k === 'none' ? undefined : `icon:${k}`) }))
vi.mock('@data/recursive', () => ({ findValuePathWithItems: () => [] }))
vi.mock('@modules/asset/helpers/asset-custom-fields', () => ({
  customFieldsForAllAssetType: () => [],
  customFieldAttributesTypePrefix: () => 'asset',
  customFieldAttributesModuleName: () => 'asset',
}))

const host = vi.hoisted(() => (name) => async () => {
  const { defineComponent: d, h: hh, onMounted: om } = await import('vue')
  return {
    __esModule: true,
    default: d({
      name,
      props: [
        'backLink',
        'moduleName',
        'resourceId',
        'approval',
        'disabled',
        'isPage',
        'approvalAskOnStatusId',
        'isApproval',
        'sidebarAccess',
        'expanded',
      ],
      emits: ['update:expanded', 'expansion-change', 'resource', 'tabs-change'],
      setup(_, { slots, emit }) {
        om(() => {
          if (ctl.hostResource) emit('resource', ctl.hostResource)
        })
        return () =>
          hh('div', { class: `host-${name}` }, [
            hh('div', { class: 'slot-title-extra' }, slots['title-extra']?.()),
            hh('div', { class: 'slot-actions' }, slots.actions?.()),
            hh('div', { class: 'slot-comments' }, slots.comments?.()),
            hh('div', { class: 'slot-default' }, slots.default?.({ getAffixContainer: ctl.affix })),
          ])
      },
    }),
  }
})
vi.mock('@modules/ticket/components/detail.vue', host('TicketDetailView'))
vi.mock('@/modules/asset/components/detail.vue', host('AssetDetailView'))
vi.mock('@/modules/purchase/components/detail.vue', host('PurchaseDetail'))
vi.mock(
  '@/modules/asset-management/components/asset-movement-detail.vue',
  host('AssetMovementDetail')
)
vi.mock('@modules/knowledge/views/read.vue', host('KnowledgeRead'))

vi.mock('@components/providers/form-rules-provider/form-rules-provider.vue', async () => {
  const { defineComponent: d, h: hh } = await import('vue')
  return {
    __esModule: true,
    default: d({
      name: 'FormRulesProvider',
      props: ['moduleName'],
      setup:
        (_, { slots }) =>
        () =>
          hh('div', slots.default?.()),
    }),
  }
})
vi.mock('../../components/approval-decision-action.vue', async () => {
  const { defineComponent: d, h: hh } = await import('vue')
  return {
    __esModule: true,
    default: d({
      name: 'ApprovalDecisionActions',
      props: ['status', 'approvalSettings', 'approver'],
      emits: ['update', 'refresh'],
      setup:
        (_, { slots }) =>
        () =>
          hh('div', slots['delegator-info']?.()),
    }),
  }
})
vi.mock('../../components/knowledge-approval-container.vue', async () => {
  const { defineComponent: d, h: hh } = await import('vue')
  return {
    __esModule: true,
    default: d({
      name: 'KnowledgeApprovalContainer',
      props: ['resourceId'],
      setup: () => () => hh('div'),
    }),
  }
})
vi.mock('@components/note-rules/note-rules.vue', async () => {
  const { defineComponent: d, h: hh } = await import('vue')
  return {
    __esModule: true,
    default: d({
      name: 'NoteRules',
      props: ['createFn'],
      setup(_, { expose }) {
        expose({ openForm: () => mocks.openForm(), closeForm: () => mocks.closeForm() })
        return () => hh('div')
      },
    }),
  }
})
vi.mock('@components/conversation/v2/conversation-container-v2.vue', async () => {
  const { defineComponent: d, h: hh } = await import('vue')
  return {
    __esModule: true,
    default: d({
      name: 'ConversationContainerV2',
      props: ['moduleName', 'resourceId', 'allowedTypes'],
      setup: () => () => hh('div'),
    }),
  }
})

import DetailView from '../detail.vue'

const approver = (over = {}) => ({
  id: 11,
  parentResource: 'request',
  parentResourceId: 99,
  stageId: 5,
  status: 'pending',
  userId: 1,
  approvalAskOnStatusId: 4,
  ...over,
})

describe('DetailView behaviour', () => {
  const wrappers = []
  const mountIt = async (props = {}) => {
    const w = mount(DetailView, {
      props,
      global: {
        stubs: {
          MTooltip: slotStub('MTooltip'),
          MTabPane: slotStub('MTabPane'),
        },
        config: { errorHandler: (e) => ctl.errors.push(e) },
      },
    })
    wrappers.push(w)
    await flushPromises()
    return w
  }
  const hostOf = (w) => w.find('[class^="host-"]')

  beforeEach(() => {
    ctl.errors = []
    ctl.route = { params: { id: 3 } }
    ctl.hostResource = { id: 500, name: 'REQ-500', subject: 'Printer' }
    ctl.affix = undefined
    ctl.portal.value = false
    ctl.user.value = { delegatorApproval: [] }
    ctl.tabs.value = []
    ctl.activeTab.value = undefined
    ctl.sidebar.value = undefined
    Object.values(mocks).forEach((f) => f.mockReset())
    mocks.getApprover.mockResolvedValue(approver())
    mocks.getSettings.mockResolvedValue({})
    mocks.updateApprover.mockResolvedValue({})
    mocks.getRelationCount.mockResolvedValue({})
    mocks.initModule.mockResolvedValue(undefined)
    mocks.getRoute.mockReturnValue({ name: 'my-approval' })
    mocks.getModuleRoute.mockImplementation((m, r, o) => ({ name: `${m}.${r}`, ...o }))
    mocks.resolve.mockImplementation((r) => ({ href: `/href/${r.name}` }))
    mocks.buildOwnTabs.mockReturnValue([])
    vi.spyOn(window, 'open').mockImplementation(() => null)
  })
  afterEach(() => {
    wrappers.splice(0).forEach((w) => w.unmount())
    vi.restoreAllMocks()
  })

  describe('loading', () => {
    it('reads the approver id from the route and initialises the parent module', async () => {
      await mountIt()
      expect(mocks.getApprover).toHaveBeenCalledWith(3, false, { archived: true })
      expect(mocks.initModule).toHaveBeenCalledWith('request')
    })

    it('a panel passes the id as a prop and a portal user is flagged', async () => {
      ctl.portal.value = true
      await mountIt({ resourceId: 8, isPage: false })
      expect(mocks.getApprover).toHaveBeenCalledWith(8, true, { archived: true })
    })

    it('shows the skeleton until the hosted record has loaded', async () => {
      ctl.hostResource = null
      const w = await mountIt()
      expect(w.find('.stub-FlotoDetailV2Skeleton').exists()).toBe(true)
    })

    it('hides the skeleton once the host emits its record', async () => {
      const w = await mountIt()
      expect(w.find('.stub-FlotoDetailV2Skeleton').exists()).toBe(false)
    })

    it('knowledge never emits a record, so only the approver gates it', async () => {
      ctl.hostResource = null
      mocks.getApprover.mockResolvedValue(approver({ parentResource: 'knowledge' }))
      const w = await mountIt()
      expect(w.find('.stub-FlotoDetailV2Skeleton').exists()).toBe(false)
    })

    it('a failed load on a page replaces the route with 404', async () => {
      mocks.getApprover.mockRejectedValue(new Error('x'))
      const w = await mountIt()
      expect(mocks.replace).toHaveBeenCalledWith({ name: '404' })
      expect(hostOf(w).exists()).toBe(false)
    })

    it('a failed load in a panel stays put and drops the skeleton', async () => {
      mocks.getApprover.mockRejectedValue(new Error('x'))
      const w = await mountIt({ isPage: false })
      expect(mocks.replace).not.toHaveBeenCalled()
      expect(w.find('.stub-FlotoDetailV2Skeleton').exists()).toBe(false)
    })

    it('an approver without a parent resource skips module init', async () => {
      mocks.getApprover.mockResolvedValue(approver({ parentResource: undefined }))
      await mountIt()
      expect(mocks.initModule).not.toHaveBeenCalled()
    })

    it('settings failures are swallowed and the approver still loads', async () => {
      mocks.getSettings.mockRejectedValue(new Error('x'))
      const w = await mountIt()
      expect(hostOf(w).exists()).toBe(true)
      expect(ctl.errors).toEqual([])
    })
  })

  describe('host selection', () => {
    it.each([
      ['request', 'TicketDetailView'],
      ['change', 'TicketDetailView'],
      ['asset_hardware', 'AssetDetailView'],
      ['cmdb', 'AssetDetailView'],
      ['asset_movement', 'AssetMovementDetail'],
      ['knowledge', 'KnowledgeRead'],
      ['purchase', 'PurchaseDetail'],
    ])('%s renders %s', async (parentResource, expected) => {
      mocks.getApprover.mockResolvedValue(approver({ parentResource }))
      const w = await mountIt()
      if (expected) expect(w.findComponent({ name: expected }).exists()).toBe(true)
      else expect(w.text()).toContain('details component missing')
    })

    it('field-transition CI approvals are treated as cmdb records', async () => {
      mocks.getApprover.mockResolvedValue(
        approver({ parentResource: 'ci_field_transition_history' })
      )
      const w = await mountIt()
      expect(w.vm.parentModuleName).toBe('cmdb')
      expect(w.findComponent({ name: 'AssetDetailView' }).props('moduleName')).toBe('cmdb')
    })

    it('an unknown module shows the missing-component notice', async () => {
      mocks.getApprover.mockResolvedValue(approver({ parentResource: 'mystery' }))
      const w = await mountIt()
      expect(w.text()).toContain('mystery details component missing !!')
    })

    it('passes the approval context to the host', async () => {
      const w = await mountIt()
      expect(w.findComponent({ name: 'TicketDetailView' }).props()).toMatchObject({
        backLink: { name: 'my-approval' },
        moduleName: 'request',
        resourceId: 99,
        approval: approver(),
        isPage: true,
        approvalAskOnStatusId: 4,
        expanded: false,
      })
    })

    it('an explicit back link beats the module default', async () => {
      const w = await mountIt({ backLink: { name: 'custom' } })
      expect(w.findComponent({ name: 'TicketDetailView' }).props('backLink')).toEqual({
        name: 'custom',
      })
    })

    it('sidebar access is forwarded only when present', async () => {
      expect(
        (await mountIt()).findComponent({ name: 'TicketDetailView' }).props('sidebarAccess')
      ).toBeUndefined()
      ctl.sidebar.value = { notes: true }
      expect(
        (await mountIt()).findComponent({ name: 'TicketDetailView' }).props('sidebarAccess')
      ).toEqual({ notes: true })
    })

    it('the host can expand the additional-info area, which removes the tabs', async () => {
      ctl.tabs.value = [{ id: 'work', name: 'Work' }]
      const w = await mountIt()
      expect(w.find('.slot-default').text()).toContain('Work')
      await w.findComponent({ name: 'TicketDetailView' }).vm.$emit('update:expanded', true)
      expect(w.findComponent({ name: 'TicketDetailView' }).props('expanded')).toBe(true)
      expect(w.find('.slot-default').text()).not.toContain('Work')
      await w.findComponent({ name: 'TicketDetailView' }).vm.$emit('expansion-change', false)
      expect(w.find('.slot-default').text()).toContain('Work')
    })

    it('hands the asset tab state to the tab composable', async () => {
      const w = await mountIt()
      await w.findComponent({ name: 'TicketDetailView' }).vm.$emit('tabs-change', { tabs: [1] })
      expect(mocks.tabsArgs.mock.calls.at(-1)[0].assetTabState.value).toEqual({ tabs: [1] })
    })
  })

  describe('open record in a new tab', () => {
    const open = async (parentResource, record = { id: 500 }) => {
      ctl.hostResource = record
      mocks.getApprover.mockResolvedValue(approver({ parentResource }))
      const w = await mountIt()
      return w
    }

    it.each([
      ['request', 'ticket.view', { id: 500, ticketType: 'request' }],
      ['asset_hardware', 'asset.view', { id: 500, assetType: 'asset_hardware' }],
      ['asset_non_it', 'asset.view', { id: 500, assetType: 'asset_non_it' }],
      ['asset_consumable', 'asset.view', { id: 500, assetType: 'asset_consumable' }],
      ['cmdb', 'cmdb.view', { id: 500, ciType: 'cmdb' }],
      ['purchase', 'purchase.view', { id: 500 }],
      ['asset_movement', 'asset-management.movement-view', { id: 500 }],
      ['knowledge', 'knowledge.read', { id: 500 }],
    ])('%s links to %s', async (parentResource, route, params) => {
      const w = await open(parentResource)
      expect(w.vm.recordDetailRoute).toMatchObject({ name: route, params })
      await w.find('#open-record-btn, .slot-title-extra .stub-MButton').trigger('click')
      expect(window.open).toHaveBeenCalledWith(`/href/${route}`, '_blank', 'noopener,noreferrer')
    })

    it('portal users get no link', async () => {
      ctl.portal.value = true
      const w = await open('request')
      expect(w.vm.recordDetailRoute).toBeUndefined()
      expect(w.find('.slot-title-extra .stub-MButton').exists()).toBe(false)
    })

    it('no loaded record means no link', async () => {
      const w = await open('request', {})
      expect(w.vm.recordDetailRoute).toBeUndefined()
    })
  })

  describe('decision actions', () => {
    it('gives the decision buttons the approver and loaded settings', async () => {
      mocks.getSettings.mockResolvedValue({ noteRequiredToReject: true })
      const w = await mountIt()
      expect(w.findComponent({ name: 'ApprovalDecisionActions' }).props()).toMatchObject({
        status: 'pending',
        approvalSettings: { noteRequiredToReject: true },
        approver: approver(),
      })
    })

    it('an approval updates the server then the local status', async () => {
      const w = await mountIt()
      await w
        .findComponent({ name: 'ApprovalDecisionActions' })
        .vm.$emit('update', { status: 'approved' })
      await flushPromises()
      expect(mocks.updateApprover).toHaveBeenCalledWith({ id: 11, status: 'approved' }, false)
      expect(w.findComponent({ name: 'ApprovalDecisionActions' }).props('status')).toBe('approved')
    })

    it('rejecting without the note requirement goes straight through', async () => {
      const w = await mountIt()
      await w
        .findComponent({ name: 'ApprovalDecisionActions' })
        .vm.$emit('update', { status: 'rejected' })
      expect(mocks.openForm).not.toHaveBeenCalled()
      expect(mocks.updateApprover).toHaveBeenCalled()
    })

    it('rejecting with a required note waits for the note, then saves both', async () => {
      mocks.getSettings.mockResolvedValue({ noteRequiredToReject: true })
      const w = await mountIt()
      const done = w.vm.handleStatusChange({ status: 'rejected' })
      expect(mocks.openForm).toHaveBeenCalled()
      expect(mocks.updateApprover).not.toHaveBeenCalled()
      await w.findComponent({ name: 'NoteRules' }).props('createFn')({ note: 'no' })
      await done
      expect(mocks.updateApprover).toHaveBeenCalledWith(
        { id: 11, note: 'no', status: 'rejected' },
        false
      )
      expect(mocks.closeForm).toHaveBeenCalled()
      expect(w.vm.pendingChanges).toBeNull()
      expect(w.vm.conversationRenderCount).toBe(2)
    })

    it('a failed save after the note rejects the pending decision', async () => {
      mocks.getSettings.mockResolvedValue({ noteRequiredToReject: true })
      const w = await mountIt()
      const done = w.vm.handleStatusChange({ status: 'rejected' })
      const assertion = expect(done).rejects.toBeUndefined()
      mocks.updateApprover.mockRejectedValue(new Error('x'))
      await w.findComponent({ name: 'NoteRules' }).props('createFn')({ note: 'no' })
      await assertion
      expect(mocks.closeForm).not.toHaveBeenCalled()
    })

    it('refresh reloads the approver and remounts the approval tab', async () => {
      const w = await mountIt()
      await w.findComponent({ name: 'ApprovalDecisionActions' }).vm.$emit('refresh')
      await flushPromises()
      expect(mocks.getApprover).toHaveBeenCalledTimes(2)
      expect(mocks.buildOwnTabs.mock.calls.at(-1)[0].approvalContainerKey).toBe(1)
    })

    it.each([
      ['delegated and pending', { delegatorApproval: [1] }, 'pending', true],
      ['delegated but decided', { delegatorApproval: [1] }, 'approved', false],
      ['not delegated', { delegatorApproval: [2] }, 'pending', false],
      ['no delegations list', {}, 'pending', false],
    ])('on-behalf-of notice: %s -> %s', async (_, user, status, shown) => {
      ctl.user.value = user
      mocks.getApprover.mockResolvedValue(approver({ status }))
      const w = await mountIt()
      expect(w.text().includes('on_behalf_of')).toBe(shown)
      expect(w.findComponent({ name: 'FlotoUserDrawer' }).exists()).toBe(shown)
    })

    it('knowledge approvals add the knowledge approval container', async () => {
      mocks.getApprover.mockResolvedValue(approver({ parentResource: 'knowledge' }))
      const w = await mountIt()
      expect(w.findComponent({ name: 'KnowledgeApprovalContainer' }).props('resourceId')).toBe(99)
      mocks.getApprover.mockResolvedValue(approver())
      expect((await mountIt()).findComponent({ name: 'KnowledgeApprovalContainer' }).exists()).toBe(
        false
      )
    })
  })

  describe('knowledge comments', () => {
    it('shows the approval comment thread for the approver stage', async () => {
      mocks.getApprover.mockResolvedValue(approver({ parentResource: 'knowledge' }))
      ctl.hostResource = { id: 500, status: 'published' }
      const w = await mountIt()
      expect(w.findComponent({ name: 'ConversationContainerV2' }).props()).toMatchObject({
        moduleName: 'approval_stage',
        resourceId: 5,
        allowedTypes: ['comment_on_approval'],
      })
    })

    it('hides it for expired articles and non-knowledge records', async () => {
      mocks.getApprover.mockResolvedValue(approver({ parentResource: 'knowledge' }))
      ctl.hostResource = { id: 500, status: 'expired' }
      expect((await mountIt()).findComponent({ name: 'ConversationContainerV2' }).exists()).toBe(
        false
      )
      mocks.getApprover.mockResolvedValue(approver())
      expect((await mountIt()).findComponent({ name: 'ConversationContainerV2' }).exists()).toBe(
        false
      )
    })
  })

  describe('tabs', () => {
    const TabBody = defineComponent({
      name: 'TabBody',
      props: ['x'],
      emits: ['ping'],
      setup: (p) => () => h('div', { class: 'tab-body' }, `x=${p.x}`),
    })

    it('renders each tab with name, count and (legacy hosts only) an icon', async () => {
      ctl.tabs.value = [
        { id: 'work', name: 'Work', icon: 'chat', count: 3 },
        { id: 'task', name: 'Task', icon: 'none' },
      ]
      const legacy = await mountIt()
      const text = legacy.find('.slot-default').text()
      expect(text).toContain('Work')
      expect(text).toContain('3')
      expect(legacy.findAll('.slot-default .stub-MIcon').map((i) => i.attributes('name'))).toEqual([
        'icon:chat',
        'circle',
      ])
      ctl.affix = () => document.body
      const v2 = await mountIt()
      expect(v2.findAll('.slot-default .stub-MIcon')).toHaveLength(0)
      expect(v2.find('.detail-v2-tab-content--in-scroll-col').exists()).toBe(true)
      expect(v2.find('.detail-v2-tabs-wrap').exists()).toBe(true)
    })

    it('legacy hosts get a divider and the flat tab layout', async () => {
      const w = await mountIt()
      expect(w.find('.slot-default .stub-MDivider').exists()).toBe(true)
      expect(w.find('.slot-default .flex.flex-1.mb-4').exists()).toBe(true)
    })

    it('renders the active tab component with its props and listeners', async () => {
      const ping = vi.fn()
      ctl.activeTab.value = {
        id: 'work',
        component: TabBody,
        props: { x: 7 },
        listeners: { ping },
        renderKey: 'k1',
      }
      const w = await mountIt()
      expect(w.find('.tab-body').text()).toBe('x=7')
      await w.findComponent({ name: 'TabBody' }).vm.$emit('ping')
      expect(ping).toHaveBeenCalled()
    })

    it('renders no tab body without an active tab, and tolerates missing listeners', async () => {
      expect((await mountIt()).find('.tab-body').exists()).toBe(false)
      ctl.activeTab.value = { id: 'w', component: TabBody, props: { x: 1 } }
      expect((await mountIt()).find('.tab-body').exists()).toBe(true)
    })

    it('switching the tab bar updates the active key used by the composable', async () => {
      const w = await mountIt()
      await emitModel(w, 'MTab', 'task', { event: 'update:activeKey' })
      expect(mocks.tabsArgs.mock.calls.at(-1)[0].activeTabKey.value).toBe('task')
    })
  })

  describe('relation count', () => {
    it.each(['request', 'asset_hardware', 'purchase'])(
      '%s sums the relation counts',
      async (parentResource) => {
        mocks.getApprover.mockResolvedValue(approver({ parentResource }))
        mocks.getRelationCount.mockResolvedValue({ a: 2, b: 3 })
        await mountIt()
        expect(mocks.getRelationCount).toHaveBeenCalledWith(parentResource, 500)
        expect(mocks.buildOwnTabs.mock.calls.at(-1)[0].relationCount).toBe(5)
      }
    )

    it('treats an empty response as zero', async () => {
      mocks.getRelationCount.mockResolvedValue(null)
      await mountIt()
      expect(mocks.buildOwnTabs.mock.calls.at(-1)[0].relationCount).toBe(0)
    })

    it.each(['knowledge', 'asset_movement'])('%s is not queried', async (parentResource) => {
      mocks.getApprover.mockResolvedValue(approver({ parentResource }))
      await mountIt()
      expect(mocks.getRelationCount).not.toHaveBeenCalled()
    })

    it('relation add/remove listeners recount and the tab refresh reloads the approver', async () => {
      mocks.getRelationCount.mockResolvedValue({ a: 1 })
      await mountIt()
      const { relationListeners } = mocks.buildOwnTabs.mock.calls.at(-1)[0]
      mocks.getRelationCount.mockClear()
      relationListeners['relation-added']()
      relationListeners['relation-removed']()
      await flushPromises()
      expect(mocks.getRelationCount).toHaveBeenCalledTimes(2)
      mocks.getApprover.mockClear()
      relationListeners.refresh()
      expect(mocks.getApprover).toHaveBeenCalledTimes(1)
    })
  })

  describe('panel tab naming', () => {
    it('a full page never renames a panel tab', async () => {
      await mountIt()
      expect(mocks.setPanelName).not.toHaveBeenCalled()
    })

    it('names the tab after the record with approval, type and requester chips', async () => {
      mocks.getApprover.mockResolvedValue(approver({ approvalRequesterName: 'Asha' }))
      await mountIt({ resourceId: '11', isPage: false })
      expect(mocks.setPanelName).toHaveBeenLastCalledWith(11, 'my-approval', 'REQ-500', 'Printer', {
        entries: [
          { key: 'approval', prefix: 'tc:approval', label: 'pending', color: expect.anything() },
          { key: 'type', prefix: 'type', label: 'tc:request' },
          { key: 'requested_by', label: 'Asha', user: true },
        ],
      })
    })

    it.each([
      [{ id: 1, ciName: 'CI-1', ciDisplayName: 'Server' }, 'CI-1', 'Server'],
      [{ id: 1, name: 'N', displayName: 'Disp' }, 'N', 'Disp'],
      [{ id: 1, name: 'N' }, 'N', null],
    ])('record %j is labelled %s / %s', async (record, name, subject) => {
      ctl.hostResource = record
      await mountIt({ resourceId: 11, isPage: false })
      const call = mocks.setPanelName.mock.calls.at(-1)
      expect(call.slice(2, 4)).toEqual([name, subject])
    })

    it('falls back to the generic label when the record has no name, and skips the requester chip', async () => {
      ctl.hostResource = { id: 1 }
      await mountIt({ resourceId: 11, isPage: false })
      const [, , label, subject, meta] = mocks.setPanelName.mock.calls.at(-1)
      expect([label, subject]).toEqual(['approval', null])
      expect(meta.entries.map((e) => e.key)).toEqual(['approval', 'type'])
    })

    it('a decision made here refreshes the tab hover card', async () => {
      const w = await mountIt({ resourceId: 11, isPage: false })
      mocks.setPanelName.mockClear()
      await w
        .findComponent({ name: 'ApprovalDecisionActions' })
        .vm.$emit('update', { status: 'approved' })
      await flushPromises()
      expect(mocks.setPanelName.mock.calls.at(-1)[4].entries[0].label).toBe('approved')
    })
  })
})
