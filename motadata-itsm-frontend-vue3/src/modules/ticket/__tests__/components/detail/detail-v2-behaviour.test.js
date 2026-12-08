import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import { shallowMount, flushPromises } from '@vue/test-utils'

const { ctl, spies } = await vi.hoisted(async () => {
  const { ref } = await import('vue')
  const { vi } = await import('vitest')
  return {
    ctl: {
      loggedIn: ref(true),
      portal: ref(false),
      approval: false,
      changeTypes: ref([]),
      releaseTypes: ref([]),
      sources: ref([]),
      statuses: ref([]),
      priorities: ref([]),
      techs: {},
      stageLabel: '',
    },
    spies: {
      fetchChange: vi.fn(),
      fetchRelease: vi.fn(),
      fetchSource: vi.fn(),
      setActivePanel: vi.fn(),
      shortcuts: vi.fn(),
      panelInfo: vi.fn(),
      execute: vi.fn(),
      getUser: vi.fn(),
    },
  }
})

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/composables/useSanitize', () => ({ sanitizeHtml: (h) => h }))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@/filters/timeago', () => ({ default: (v) => `ta:${v}` }))
vi.mock('@/composables/useDetailLayout', () => ({
  useDetailLayout: () => ({
    sidebarWidth: ref(440),
    activePanel: ref('properties'),
    isResizing: ref(false),
    startResize: vi.fn(),
    setActivePanel: (...a) => spies.setActivePanel(...a),
  }),
}))
vi.mock('@/composables/keyboard/useDetailShortcuts.js', () => ({
  useDetailShortcuts: (...a) => spies.shortcuts(...a),
}))
vi.mock('@/composables/useApprovalDetailHost', () => ({
  useIsApprovalDetailHost: () => ctl.approval,
}))
vi.mock('@/composables/usePanelTabInfo', () => ({
  usePanelTabInfo: (...a) => spies.panelInfo(...a),
}))
vi.mock('@/modules/users/users-api', () => ({ getGlobalUserApi: (...a) => spies.getUser(...a) }))
vi.mock('@/state/source/helpers', () => ({
  useSourceComputed: () => ({ sourceOptions: ctl.sources }),
  useSourceMethods: () => ({ fetchSource: spies.fetchSource }),
}))
vi.mock('@/state/change-type/helpers', () => ({
  useChangeTypeComputed: () => ({ changeTypes: ctl.changeTypes }),
  useChangeTypeMethods: () => ({ fetchChangeTypes: spies.fetchChange }),
}))
vi.mock('@/state/release-type/helpers', () => ({
  useReleaseTypeComputed: () => ({ releaseTypes: ctl.releaseTypes }),
  useReleaseTypeMethods: () => ({ fetchReleaseTypes: spies.fetchRelease }),
}))
vi.mock('@/state/ai-text-intelligence', () => ({
  useAiTextIntelligenceComputed: () => ({ hasAiLicense: ref(false) }),
}))
vi.mock('@/state/status/helpers', () => ({
  useStatusComputed: () => ({
    requestStatus: ctl.statuses,
    problemStatus: ref([{ id: 70, name: 'Problem open', color: 'p' }]),
    changeStatus: ref([{ id: 80, name: 'In progress', color: 'c', stage: 'build' }]),
    releaseStatus: ref([{ id: 90, name: 'Rel', color: 'r' }]),
  }),
}))
vi.mock('@/state/priority/helpers', () => ({
  usePriorityComputed: () => ({ priorities: ctl.priorities }),
}))
vi.mock('@/state/technician/helpers', () => ({
  useTechnicianComputed: () => ({ technician: ref((id) => ctl.techs[id]) }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ loggedIn: ctl.loggedIn, isPortalLogin: ctl.portal }),
}))
vi.mock('@/utils/status', async (importOriginal) => ({
  ...(await importOriginal()),
  ticketStageLabel: (m, stage) => (stage ? ctl.stageLabel : ''),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({
    resolve: (loc) => ({ href: `/${loc.name}?${new URLSearchParams(loc.params)}` }),
  }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: (moduleName, routeName, args) => ({
      name: `${moduleName}.${routeName}`,
      ...args,
    }),
  }),
}))

import { executionTypeMap, userTypeMap, eventTypeMap } from '@/data/form-rules'
import DetailV2 from '../../../components/detail/detail-v2.vue'
import HeaderV2 from '../../../components/detail/header-v2.vue'
import SidebarV2 from '../../../components/detail/sidebar-v2/index.vue'
import PrimaryRowV2 from '../../../components/detail/primary-row-v2.vue'

const TabBody = defineComponent({
  name: 'TabBody',
  props: ['resource', 'disabled', 'resourceId', 'moduleName', 'hasStages'],
  emits: [
    'refresh',
    'refresh-page',
    'relation-added',
    'relation-removed',
    'update:total-count',
    'solution-added',
    'expansion-change',
    'edit-request-info-tab',
  ],
  setup: () => () => h('div', { class: 'tab-body' }),
})

const wrappers = []
const mountDetail = (resource = {}, props = {}, provide = {}) => {
  const w = shallowMount(DetailV2, {
    props: { resource: { id: 1, name: 'REQ-1', ...resource }, updateApi: vi.fn(), ...props },
    global: {
      provide,
      stubs: {
        FlotoFixedView: { template: '<div><slot /></div>' },
        FlotoReadMore: { template: '<div><slot /></div>', methods: { expand: vi.fn() } },
      },
    },
  })
  wrappers.push(w)
  return w
}

describe('TicketDetailV2 behaviour', () => {
  beforeEach(() => {
    ctl.loggedIn.value = true
    ctl.portal.value = false
    ctl.approval = false
    ctl.changeTypes.value = []
    ctl.releaseTypes.value = []
    ctl.sources.value = []
    ctl.statuses.value = [{ id: 5, name: 'Open', color: 'o' }]
    ctl.priorities.value = [{ id: 2, name: 'High', color: 'h' }]
    ctl.techs = { 9: { name: 'Tess' } }
    ctl.stageLabel = ''
    Object.values(spies).forEach((s) => s.mockReset())
  })
  afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))

  describe('keyboard shortcuts', () => {
    const config = () => spies.shortcuts.mock.calls[0][0]

    it('registers record id and a technician view url', () => {
      mountDetail({ id: 4, name: 'REQ-4' })
      expect(config()).toMatchObject({ scope: 'ticket-detail', moduleName: 'request' })
      expect(config().getRecordId()).toBe('REQ-4')
      expect(config().getRecordUrl()).toBe(
        `${window.location.origin}/ticket.view?id=4&ticketType=request`
      )
    })

    it('the portal uses the support-portal view route', () => {
      mountDetail({ id: 4 }, { isPortal: true, moduleName: 'problem' })
      expect(config().getRecordUrl()).toBe(
        `${window.location.origin}/support-portal.view-problem?id=4`
      )
    })

    it('is left off when hosted by an approval screen', () => {
      ctl.approval = true
      mountDetail()
      expect(spies.shortcuts).not.toHaveBeenCalled()
    })
  })

  describe('wiring to children', () => {
    it('relation-added from the header and the sidebar is re-emitted', () => {
      const w = mountDetail()
      w.findComponent(HeaderV2).vm.$emit('relation-added', 'request')
      w.findComponent(SidebarV2).vm.$emit('relation-added', 'asset')
      expect(w.emitted('relation-added')).toEqual([['request'], ['asset']])
    })

    it('sidebar edits go to updateApi, edit opens the info tab and panel changes are tracked', () => {
      const updateApi = vi.fn()
      const w = mountDetail({}, { updateApi })
      const sidebar = w.findComponent(SidebarV2)
      sidebar.vm.$emit('update:model-value', { priorityId: 3 })
      sidebar.vm.$emit('edit')
      sidebar.vm.$emit('panel-change', 'activity')
      expect(updateApi).toHaveBeenCalledWith({ priorityId: 3 })
      expect(w.emitted('edit-request-info-tab')).toHaveLength(1)
      expect(spies.setActivePanel).toHaveBeenCalledWith('activity')
    })

    it('meta bar changes save, refresh bubbles, and related actions jump to the relation tab', () => {
      const updateApi = vi.fn()
      const w = mountDetail({}, { updateApi })
      const row = w.findComponent(PrimaryRowV2)
      row.vm.$emit('change', { statusId: 2 })
      row.vm.$emit('refresh')
      row.vm.$emit('identified-as-problem')
      row.vm.$emit('purchase-request')
      expect(updateApi).toHaveBeenCalledWith({ statusId: 2 })
      expect(w.emitted('refresh')).toHaveLength(1)
      expect(w.emitted('update:activeTabKey')).toEqual([['relation'], ['relation']])
    })

    it('tab body events are all re-emitted and it is disabled by rules, not alwaysEditable props', async () => {
      const w = mountDetail(
        { id: 3, requestType: 'service_request' },
        {
          tabComponent: TabBody,
          tabComponentProps: { disabled: true, disabledByFormRules: false },
          activeTabKey: 'work',
        }
      )
      const body = w.findComponent(TabBody)
      expect(body.props()).toMatchObject({
        resourceId: 3,
        moduleName: 'request',
        hasStages: true,
        disabled: true,
      })
      for (const [event, payload] of [
        ['refresh'],
        ['refresh-page'],
        ['relation-added', 'x'],
        ['relation-removed', 'y'],
        ['update:total-count', 4],
        ['solution-added', 's'],
        ['expansion-change', true],
        ['edit-request-info-tab'],
      ]) {
        body.vm.$emit(event, payload)
        expect(w.emitted(event), event).toHaveLength(1)
      }
    })

    it('an always-editable tab ignores the ticket disable flag', () => {
      const w = mountDetail(
        {},
        {
          tabComponent: TabBody,
          tabComponentProps: { alwaysEditable: true, disabled: true, disabledByFormRules: true },
        }
      )
      expect(w.findComponent(TabBody).props('disabled')).toBe(true)
      const free = mountDetail(
        {},
        { tabComponent: TabBody, tabComponentProps: { alwaysEditable: true, disabled: true } }
      )
      expect(free.findComponent(TabBody).props('disabled')).toBe(false)
      const plain = mountDetail(
        {},
        { tabComponent: TabBody, tabComponentProps: { disabledByFormRules: true } }
      )
      expect(plain.findComponent(TabBody).props('disabled')).toBe(true)
    })

    it('a non service request is not staged', () => {
      const w = mountDetail({ requestType: 'incident' }, { tabComponent: TabBody })
      expect(w.findComponent(TabBody).props('hasStages')).toBe(false)
    })
  })

  describe('loading reference lists on mount', () => {
    it('fetches change types for a change when none are loaded', () => {
      mountDetail({}, { moduleName: 'change' })
      expect(spies.fetchChange).toHaveBeenCalled()
      expect(spies.fetchRelease).not.toHaveBeenCalled()
    })

    it('fetches release types for a release when none are loaded', () => {
      mountDetail({}, { moduleName: 'release' })
      expect(spies.fetchRelease).toHaveBeenCalled()
    })

    it('does not refetch loaded lists', () => {
      ctl.changeTypes.value = [1]
      ctl.releaseTypes.value = [1]
      ctl.sources.value = [{ id: 1, text: 'Email' }]
      mountDetail({}, { moduleName: 'change' })
      mountDetail({}, { moduleName: 'release' })
      expect(spies.fetchChange).not.toHaveBeenCalled()
      expect(spies.fetchRelease).not.toHaveBeenCalled()
      expect(spies.fetchSource).not.toHaveBeenCalled()
    })

    it('fetches sources when the list is empty', () => {
      mountDetail()
      expect(spies.fetchSource).toHaveBeenCalled()
    })
  })

  describe('split-view tab hover card', () => {
    const entries = (record, props = {}) => {
      mountDetail({}, props)
      return spies.panelInfo.mock.calls.at(-1)[2](record).meta.entries
    }

    it('lists status, priority and assignee for a request', () => {
      expect(entries({ statusId: 5, priorityId: 2, technicianId: 9 })).toEqual([
        { key: 'status', label: 'Open', color: 'o' },
        { key: 'priority', label: 'High', color: 'h' },
        { key: 'assignee', label: 'Tess', user: true },
      ])
    })

    it('prefixes a change status with its stage', () => {
      ctl.stageLabel = 'Build'
      expect(entries({ statusId: 80 }, { moduleName: 'change' })[0].label).toBe(
        'Build: In progress'
      )
    })

    it.each([
      ['problem', 70, 'Problem open'],
      ['release', 90, 'Rel'],
    ])('looks %s statuses up in their own list', (moduleName, statusId, label) => {
      expect(entries({ statusId }, { moduleName })[0].label).toBe(label)
    })

    it('shows Unassigned when there is no technician, and waits while the name is unknown', () => {
      expect(entries({ statusId: 5 }).at(-1)).toEqual({
        key: 'assignee',
        label: 'unassigned',
        user: true,
      })
      expect(entries({ statusId: 5, technicianId: 404 }).some((e) => e.key === 'assignee')).toBe(
        false
      )
    })

    it('leaves out hidden or non-allowed fields', () => {
      const hidden = entries(
        { statusId: 5, priorityId: 2, technicianId: 9 },
        { hiddenFields: ['statusId', 'technicianId'] }
      )
      expect(hidden.map((e) => e.key)).toEqual(['priority'])
      const notAllowed = entries(
        { statusId: 5, priorityId: 2, technicianId: 9 },
        { allowedFields: ['statusId'] }
      )
      expect(notAllowed.map((e) => e.key)).toEqual(['status'])
    })

    it('skips an unknown status or priority', () => {
      expect(
        entries({ statusId: 999, priorityId: 999, technicianId: 9 }).map((e) => e.key)
      ).toEqual(['assignee'])
    })
  })

  describe('form rules', () => {
    const rulesCtx = () => ({
      executeFormRules: spies.execute,
      fieldRulesState: {},
      hasTicketFormRules: true,
    })
    const run = async (loggedIn, portal) => {
      ctl.loggedIn.value = loggedIn
      ctl.portal.value = portal
      const w = mountDetail({}, { isFormRulesAvailable: true }, { formRulesContext: rulesCtx() })
      await w.vm.handleExecuteFormRules({ id: 1, subject: 'x' })
      return spies.execute.mock.calls[0][1]
    }

    it('technicians run all / technician / logged-in-user rules', async () => {
      const opts = await run(true, false)
      expect(opts.userTypes).toEqual([
        userTypeMap.all,
        userTypeMap.technician,
        userTypeMap.logged_in_user,
      ])
      expect(opts.eventType).toBe(eventTypeMap.load)
      expect(opts.executionTypes).toEqual([executionTypeMap.create_and_edit, executionTypeMap.edit])
    })

    it('portal users run all / requester / logged-in-user rules', async () => {
      expect((await run(true, true)).userTypes).toEqual([
        userTypeMap.all,
        userTypeMap.requester,
        userTypeMap.logged_in_user,
      ])
    })

    it('anonymous visitors run all / requester rules', async () => {
      expect((await run(false, false)).userTypes).toEqual([userTypeMap.all, userTypeMap.requester])
    })

    it('a failing requester lookup is logged and the rules are not run', async () => {
      const log = vi.spyOn(console, 'error').mockImplementation(() => {})
      spies.getUser.mockRejectedValue(new Error('x'))
      const w = mountDetail({}, { isFormRulesAvailable: true }, { formRulesContext: rulesCtx() })
      await w.vm.handleExecuteFormRules({ id: 1, requesterId: 5 })
      await flushPromises()
      expect(spies.execute).not.toHaveBeenCalled()
      expect(log).toHaveBeenCalled()
      log.mockRestore()
    })
  })

  describe('attachments in the description', () => {
    it('removing one writes the remaining files through updateApi', () => {
      const updateApi = vi.fn()
      const w = mountDetail(
        { fileAttachments: [{ refFileName: 'a' }, { refFileName: 'b' }] },
        { updateApi }
      )
      w.vm.$.setupState.removeDescAttachment({ refFileName: 'a' })
      expect(updateApi).toHaveBeenCalledWith({ fileAttachments: [{ refFileName: 'b' }] })
    })

    it('removal with no attachments writes an empty list', () => {
      const updateApi = vi.fn()
      mountDetail({}, { updateApi }).vm.$.setupState.removeDescAttachment({ refFileName: 'a' })
      expect(updateApi).toHaveBeenCalledWith({ fileAttachments: [] })
    })

    it('hidden attachments count as none and a disable rule locks them', () => {
      const w = mountDetail(
        { fileAttachments: [{ refFileName: 'a' }] },
        { hiddenFields: ['fileAttachments'], singleFieldRulesStateFn: () => ({ disable: true }) }
      )
      expect(w.vm.$.setupState.attachmentCount).toBe(0)
      expect(w.vm.$.setupState.attachmentsDisabled).toBe(true)
    })
  })
})
