import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { h } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, p) => (p ? `${k}:${Object.values(p).join(',')}` : k),
    tc: (k) => k,
  }),
}))
vi.mock('@/composables/useSanitize', () => ({ sanitizeHtml: (html) => `safe:${html}` }))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@/filters/timeago', () => ({ default: (v) => `ta:${v}` }))
vi.mock('@/data/attachment', () => ({
  transformAttachment: (a) => ({ ...a, transformed: true }),
}))
vi.mock('@/composables/useDetailLayout', async () => {
  const { ref } = await import('vue')
  return {
    useDetailLayout: () => ({
      sidebarWidth: ref(440),
      activePanel: ref('properties'),
      isResizing: ref(false),
      startResize: vi.fn(),
      setActivePanel: vi.fn(),
    }),
  }
})
vi.mock('@/composables/keyboard/useDetailShortcuts.js', () => ({ useDetailShortcuts: vi.fn() }))
const approvalHost = vi.hoisted(() => ({ value: false }))
vi.mock('@/composables/useApprovalDetailHost', () => ({
  useIsApprovalDetailHost: () => approvalHost.value,
}))
vi.mock('@/composables/usePanelTabInfo', () => ({ usePanelTabInfo: vi.fn() }))
import { usePanelTabInfo } from '@/composables/usePanelTabInfo'
const panelMeta = (record) => usePanelTabInfo.mock.calls.at(-1)[2](record).meta
vi.mock('@/modules/users/users-api', () => ({ getGlobalUserApi: vi.fn() }))

const mockSources = { value: [{ id: 3, text: 'Email' }] }
const mockFetchSource = vi.fn()
vi.mock('@/state/source/helpers', () => ({
  useSourceComputed: () => ({ sourceOptions: mockSources }),
  useSourceMethods: () => ({ fetchSource: mockFetchSource }),
}))
vi.mock('@/state/change-type/helpers', () => ({
  useChangeTypeComputed: () => ({ changeTypes: { value: [1] } }),
  useChangeTypeMethods: () => ({ fetchChangeTypes: vi.fn() }),
}))
vi.mock('@/state/release-type/helpers', () => ({
  useReleaseTypeComputed: () => ({ releaseTypes: { value: [1] } }),
  useReleaseTypeMethods: () => ({ fetchReleaseTypes: vi.fn() }),
}))
vi.mock('@/state/ai-text-intelligence', () => ({
  useAiTextIntelligenceComputed: () => ({ hasAiLicense: { value: false } }),
}))
vi.mock('@/state/status/helpers', () => ({
  useStatusComputed: () => ({
    requestStatus: { value: [] },
    problemStatus: { value: [] },
    changeStatus: { value: [] },
    releaseStatus: { value: [] },
  }),
}))
vi.mock('@/state/priority/helpers', () => ({
  usePriorityComputed: () => ({ priorities: { value: [] } }),
}))
vi.mock('@/state/technician/helpers', () => ({
  useTechnicianComputed: () => ({ technician: { value: () => ({}) } }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ loggedIn: { value: true }, isPortalLogin: { value: false } }),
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

import DetailV2 from '../detail-v2.vue'
import SidebarV2 from '../sidebar-v2/index.vue'
import { useDetailShortcuts } from '@/composables/keyboard/useDetailShortcuts.js'
import PrimaryRowV2 from '../primary-row-v2.vue'

const FlotoReadMoreStub = {
  name: 'FlotoReadMore',
  template: '<div class="read-more"><slot /></div>',
  methods: { expand: vi.fn() },
}

function mountDetail(resource = {}, props = {}, slots = {}) {
  return shallowMount(DetailV2, {
    props: {
      resource: { id: 1, name: 'REQ-1', ...resource },
      updateApi: vi.fn(),
      ...props,
    },
    slots,
    global: {
      stubs: {
        FlotoFixedView: { template: '<div><slot /></div>' },
        FlotoReadMore: FlotoReadMoreStub,
        FlotoUserDrawer: {
          name: 'FlotoUserDrawer',
          props: ['userId'],
          template: '<div class="user-drawer" />',
        },
        MIcon: { template: '<i />' },
      },
    },
  })
}

const setup = (wrapper) => wrapper.vm.$.setupState

describe('TicketDetailV2 — description block', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    Element.prototype.scrollIntoView = vi.fn()
  })
  afterEach(() => vi.useRealTimers())

  it('renders the creator row with created_at_ago date and ago params', () => {
    const wrapper = mountDetail({ createdBy: 7, createdAt: 100 })
    expect(wrapper.findComponent({ name: 'FlotoUserDrawer' }).props('userId')).toBe(7)
    expect(wrapper.find('.dv2-desc-time').text()).toContain('created_at_ago:dt:100,ta:100')
  })

  it('appends the source label unless the source field is hidden', () => {
    expect(mountDetail({ createdAt: 1, sourceId: 3 }).find('.dv2-desc-source').text()).toBe('Email')
    const hidden = mountDetail({ createdAt: 1, sourceId: 3 }, { hiddenFields: ['sourceId'] })
    expect(hidden.find('.dv2-desc-source').exists()).toBe(false)
  })

  it('sanitizes the description before v-html', () => {
    const wrapper = mountDetail({ description: '<script>bad</script>' })
    expect(setup(wrapper).descriptionSafe).toBe('safe:<script>bad</script>')
    expect(wrapper.find('.dv2-desc-text').exists()).toBe(true)
  })

  it('hides the description when the field is hidden', () => {
    const wrapper = mountDetail({ description: 'x' }, { hiddenFields: ['description'] })
    expect(wrapper.find('.dv2-desc-text').exists()).toBe(false)
  })

  it('shows the attachment count only when there are visible attachments', () => {
    expect(mountDetail({}).find('.dv2-desc-attachments').exists()).toBe(false)
    const wrapper = mountDetail({ fileAttachments: [{ refFileName: 'a' }, { refFileName: 'b' }] })
    expect(wrapper.find('.dv2-desc-attachments').text()).toContain('2')
    const hidden = mountDetail(
      { fileAttachments: [{ refFileName: 'a' }] },
      { hiddenFields: ['fileAttachments'] }
    )
    expect(hidden.find('.dv2-desc-attachments').exists()).toBe(false)
  })

  it('clicking the paperclip expands the description and flashes the list', async () => {
    const wrapper = mountDetail({ fileAttachments: [{ refFileName: 'a.pdf' }] })
    await wrapper.find('.dv2-desc-attachments').trigger('click')
    expect(setup(wrapper).descExpanded).toBe(true)
    expect(setup(wrapper).descAttachmentsHighlighted).toBe(true)
    const list = wrapper.findComponent({ name: 'AttachmentList' })
    expect(list.props('files')).toEqual([{ refFileName: 'a.pdf', transformed: true }])
    vi.advanceTimersByTime(3000)
    expect(setup(wrapper).descAttachmentsHighlighted).toBe(false)
  })

  it('makes the attachment list read-only when disabled', async () => {
    const wrapper = mountDetail({ fileAttachments: [{ refFileName: 'a.pdf' }] }, { disabled: true })
    setup(wrapper).descExpanded = true
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'AttachmentList' }).props('deletable')).toBe(false)
  })

  it('removing an attachment writes the remaining files through updateApi', () => {
    const updateApi = vi.fn()
    const wrapper = mountDetail(
      { fileAttachments: [{ refFileName: 'a.pdf' }, { refFileName: 'b.pdf' }] },
      { updateApi }
    )
    setup(wrapper).removeDescAttachment({ refFileName: 'a.pdf' })
    expect(updateApi).toHaveBeenCalledWith({ fileAttachments: [{ refFileName: 'b.pdf' }] })
  })
})

describe('TicketDetailV2 — shell', () => {
  it('shows the change stages only for change and release modules', () => {
    expect(mountDetail({}).findComponent({ name: 'ChangeStagesContainer' }).exists()).toBe(false)
    const change = mountDetail({}, { moduleName: 'change' })
    expect(change.findComponent({ name: 'ChangeStagesContainer' }).exists()).toBe(true)
  })

  it('forwards sidebar changes to updateApi', () => {
    const updateApi = vi.fn()
    const wrapper = mountDetail({}, { updateApi })
    setup(wrapper).handleSidebarChange({ statusId: 2 })
    expect(updateApi).toHaveBeenCalledWith({ statusId: 2 })
  })

  it('emits update:activeTabKey through the local tab key', () => {
    const wrapper = mountDetail({})
    setup(wrapper).localActiveTabKey = 'relation'
    expect(wrapper.emitted('update:activeTabKey')[0]).toEqual(['relation'])
  })
})

describe('TicketDetailV2 — approval hooks', () => {
  it('renders the built-in tab bar when no #tabs slot is given', () => {
    const wrapper = mountDetail({}, { allowedTabs: [{ id: 'work', name: 'work' }] })
    expect(wrapper.find('.detail-v2-tabs-wrap').exists()).toBe(true)
    expect(wrapper.find('.stub-MTab').exists()).toBe(true)
  })

  it('replaces the whole tab region with the #tabs slot and hands it the affix container', () => {
    let slotProps
    const wrapper = mountDetail(
      {},
      { allowedTabs: [{ id: 'work', name: 'work' }] },
      {
        tabs: (props) => {
          slotProps = props
          return h('div', { class: 'approval-strip' })
        },
      }
    )
    expect(wrapper.find('.approval-strip').exists()).toBe(true)
    expect(wrapper.find('.detail-v2-tabs-wrap').exists()).toBe(false)
    expect(wrapper.find('.detail-v2-tab-content').exists()).toBe(false)
    expect(slotProps.getAffixContainer).toBe(setup(wrapper).getTabsAffixContainer)
    expect(typeof slotProps.getAffixContainer).toBe('function')
  })

  it('forwards sidebarAccess to the sidebar as access', () => {
    const access = { panels: ['properties', 'activity'], slaHistory: false }
    const wrapper = mountDetail({}, { sidebarAccess: access })
    expect(wrapper.findComponent(SidebarV2).props('access')).toEqual(access)
    expect(mountDetail({}).findComponent(SidebarV2).props('access')).toBeUndefined()
  })
})

// Split view and the portal keep the URL on the list, so Alt+U needs the record's own route.
describe('TicketDetailV2 — copy link shortcut', () => {
  const copiedUrl = (props) => {
    useDetailShortcuts.mockClear()
    mountDetail({ id: 7 }, props)
    return useDetailShortcuts.mock.calls[0][0].getRecordUrl()
  }

  it('builds the technician detail route', () => {
    expect(copiedUrl({ moduleName: 'change' })).toBe(
      `${window.location.origin}/ticket.view?id=7&ticketType=change`
    )
  })

  it('builds the support portal route in portal mode', () => {
    expect(copiedUrl({ moduleName: 'change', isPortal: true })).toBe(
      `${window.location.origin}/support-portal.view-change?id=7`
    )
    expect(copiedUrl({ moduleName: 'request', isPortal: true })).toBe(
      `${window.location.origin}/support-portal.view-request?id=7`
    )
  })
})

describe('TicketDetailV2 — meta row wiring', () => {
  it('passes the portal allow-list down so the meta bar gates like the sidebar', () => {
    const wrapper = mountDetail({}, { allowedFields: ['statusId'] })
    expect(wrapper.findComponent(PrimaryRowV2).props('allowedFields')).toEqual(['statusId'])
  })

  it('leaves the meta bar ungated for a technician', () => {
    expect(mountDetail().findComponent(PrimaryRowV2).props('allowedFields')).toBeUndefined()
  })
})

describe('TicketDetailV2 panel tab hover card', () => {
  it('drops the chips a form rule hides or the requester may not see', () => {
    mountDetail({ statusId: 1, priorityId: 1, technicianId: null })
    const all = panelMeta({ id: 1, statusId: 1, priorityId: 1, technicianId: null }).entries
    expect(all.map((e) => e.key)).toContain('assignee')

    mountDetail({}, { hiddenFields: ['technicianId'] })
    const hidden = panelMeta({ id: 1, statusId: 1, priorityId: 1, technicianId: null }).entries
    expect(hidden.map((e) => e.key)).not.toContain('assignee')

    mountDetail({}, { allowedFields: ['statusId'] })
    const allowed = panelMeta({ id: 1, statusId: 1, priorityId: 1, technicianId: null }).entries
    expect(allowed.map((e) => e.key)).not.toContain('priority')
    expect(allowed.map((e) => e.key)).not.toContain('assignee')
  })
})

describe('DetailV2 (ticket) — tour', () => {
  it('renders the tour in its detail variant', () => {
    const tour = mountDetail().findComponent({ name: 'GuidedTour' })
    expect(tour.exists()).toBe(true)
    expect(tour.props('variant') ?? tour.attributes('variant')).toBe('detail')
  })
})

// Close, reply, archive… act on the record, so a record under approval registers nothing.
describe('TicketDetailV2 — approval host', () => {
  afterEach(() => {
    approvalHost.value = false
  })

  it('registers the detail shortcuts on a regular detail page', () => {
    useDetailShortcuts.mockClear()
    mountDetail({ id: 7 })
    expect(useDetailShortcuts).toHaveBeenCalledWith(
      expect.objectContaining({ scope: 'ticket-detail' })
    )
  })

  it('registers no detail shortcuts inside the approval screen', () => {
    approvalHost.value = true
    useDetailShortcuts.mockClear()
    mountDetail({ id: 7 })
    expect(useDetailShortcuts).not.toHaveBeenCalled()
  })
})
