import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, p) => (p ? `${k}:${Object.values(p).join(',')}` : k),
    tc: (k) => k,
  }),
}))
vi.mock('@/composables/useSanitize', () => ({
  sanitizeHtml: (html) => `safe:${html}`,
}))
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

import DetailV2 from '@/modules/project/components/detail/detail-v2.vue'
import HeaderV2 from '@/modules/project/components/detail/header-v2.vue'
import SidebarV2 from '@/modules/project/components/detail/sidebar-v2/index.vue'

const FlotoReadMoreStub = {
  name: 'FlotoReadMore',
  template: '<div class="read-more"><slot /></div>',
  methods: { expand: vi.fn() },
}

function mountDetail(resource = {}, props = {}) {
  return shallowMount(DetailV2, {
    props: {
      resource: { id: 1, name: 'PRJ-1', ...resource },
      moduleName: 'project',
      updateApi: vi.fn(),
      availableFields: ['fileAttachments'],
      ...props,
    },
    global: {
      stubs: {
        FlotoFixedView: { template: '<div><slot /></div>' },
        FlotoReadMore: FlotoReadMoreStub,
        FlotoUserDrawer: {
          name: 'FlotoUserDrawer',
          template: '<div class="user-drawer" />',
          props: ['userId', 'disabled'],
        },
        MIcon: { template: '<i :data-name="name" />', props: ['name'] },
      },
    },
  })
}

const setup = (wrapper) => wrapper.vm.$.setupState

describe('ProjectDetailV2 — description block', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    // jsdom has no scrollIntoView; the scroll timer calls it on the list.
    Element.prototype.scrollIntoView = vi.fn()
  })
  afterEach(() => vi.useRealTimers())

  it('sanitizes the description before it is handed to v-html', () => {
    const wrapper = mountDetail({ description: '<script>bad</script>' })
    expect(setup(wrapper).descriptionSafe).toBe('safe:<script>bad</script>')
    expect(wrapper.find('.dv2-desc-text').exists()).toBe(true)
  })

  it('renders the creator row with the created-at text even without a description', () => {
    const wrapper = mountDetail({ createdBy: 7, createdAt: 100 })
    expect(wrapper.find('.dv2-desc-text').exists()).toBe(false)
    expect(wrapper.findComponent({ name: 'FlotoUserDrawer' }).props('userId')).toBe(7)
    expect(wrapper.find('.dv2-desc-time').text()).toBe('created_at_ago:dt:100,ta:100')
  })

  it('disables the creator drawer on the portal', () => {
    const wrapper = mountDetail({ createdBy: 7 }, { isPortal: true })
    expect(wrapper.findComponent({ name: 'FlotoUserDrawer' }).props('disabled')).toBe(true)
  })

  it('shows the paperclip count only when there are attachments', () => {
    expect(mountDetail({}).find('.dv2-desc-attachments').exists()).toBe(false)
    const wrapper = mountDetail({ fileAttachments: [{ refFileName: 'a' }, { refFileName: 'b' }] })
    expect(wrapper.find('.dv2-desc-attachments').text()).toContain('2')
  })

  it('hides attachments entirely when the form does not carry the field', () => {
    const wrapper = mountDetail(
      { fileAttachments: [{ refFileName: 'a' }] },
      { availableFields: [] }
    )
    expect(setup(wrapper).attachmentCount).toBe(0)
    expect(wrapper.find('.dv2-desc-attachments').exists()).toBe(false)
  })

  it('lists attachments only once the description is expanded', async () => {
    const wrapper = mountDetail({ fileAttachments: [{ refFileName: 'a.pdf' }] })
    expect(wrapper.findComponent({ name: 'AttachmentList' }).exists()).toBe(false)
    wrapper.findComponent(FlotoReadMoreStub).vm.$emit('update:expanded', true)
    await wrapper.vm.$nextTick()
    const list = wrapper.findComponent({ name: 'AttachmentList' })
    expect(list.exists()).toBe(true)
    expect(list.props('files')).toEqual([{ refFileName: 'a.pdf', transformed: true }])
    expect(list.props('deletable')).toBe(true)
  })

  it('makes the list read-only when attachments are disabled for the viewer', async () => {
    const wrapper = mountDetail(
      { fileAttachments: [{ refFileName: 'a.pdf' }] },
      { disabledFields: ['fileAttachments'] }
    )
    setup(wrapper).descExpanded = true
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'AttachmentList' }).props('deletable')).toBe(false)
  })

  it('clicking the paperclip expands the description and flashes the list', async () => {
    const wrapper = mountDetail({ fileAttachments: [{ refFileName: 'a.pdf' }] })
    await wrapper.find('.dv2-desc-attachments').trigger('click')
    expect(setup(wrapper).descExpanded).toBe(true)
    expect(setup(wrapper).descAttachmentsHighlighted).toBe(true)
    vi.advanceTimersByTime(3000)
    expect(setup(wrapper).descAttachmentsHighlighted).toBe(false)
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

describe('ProjectDetailV2 — tabs', () => {
  it('renders one pane per allowed tab and reports tab changes to the parent', async () => {
    const wrapper = mountDetail(
      {},
      {
        allowedTabs: [
          { id: 'planning', name: 'Planning' },
          { id: 'member', name: 'Member' },
        ],
        activeTabKey: 'planning',
      }
    )
    expect(wrapper.findAllComponents({ name: 'MTabPane' })).toHaveLength(2)
    setup(wrapper).localActiveTabKey = 'member'
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:activeTabKey')[0]).toEqual(['member'])
  })
})

describe('ProjectDetailV2 — edit popover', () => {
  it.each([
    ['header pencil', HeaderV2],
    ['sidebar expand icon', SidebarV2],
  ])('opens the one edit popover from the %s', async (_, source) => {
    const wrapper = mountDetail()
    const popover = wrapper.findComponent({ name: 'EditProjectPopover' })
    expect(popover.props('open')).toBe(false)
    wrapper.findComponent(source).vm.$emit('edit')
    await wrapper.vm.$nextTick()
    expect(popover.props('open')).toBe(true)
  })

  it('passes the field gating through and is absent on a read-only project', () => {
    const popover = mountDetail({}, { disabledFields: ['startDate'] }).findComponent({
      name: 'EditProjectPopover',
    })
    expect(popover.props('availableFields')).toEqual(['fileAttachments'])
    expect(popover.props('disabledFields')).toEqual(['startDate'])
    const readOnly = mountDetail({}, { disabled: true })
    expect(readOnly.findComponent({ name: 'EditProjectPopover' }).exists()).toBe(false)
  })
})

describe('ProjectDetailV2 — shell behaviour', () => {
  it('labels the paperclip button with the attachments text', () => {
    const wrapper = mountDetail({ fileAttachments: [{ refFileName: 'a' }] })
    expect(wrapper.find('.dv2-desc-attachments').attributes('aria-label')).toBe('attachments')
  })

  it('closes a stale-open edit popover when the shell becomes disabled', async () => {
    const wrapper = mountDetail()
    setup(wrapper).editOpen = true
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'EditProjectPopover' }).props('open')).toBe(true)
    await wrapper.setProps({ disabled: true })
    expect(setup(wrapper).editOpen).toBe(false)
  })

  it('scrolls the left column back to the top when the active tab changes', async () => {
    const wrapper = mountDetail({}, { activeTabKey: 'planning' })
    const scroller = wrapper.find('.detail-v2-left-scroll')
    scroller.element.scrollTop = 250
    await wrapper.setProps({ activeTabKey: 'member' })
    await wrapper.vm.$nextTick()
    expect(scroller.element.scrollTop).toBe(0)
  })
})

describe('DetailV2 (project) — tour', () => {
  it('renders the tour in its detail variant', () => {
    const tour = mountDetail().findComponent({ name: 'GuidedTour' })
    expect(tour.exists()).toBe(true)
    expect(tour.props('variant') ?? tour.attributes('variant')).toBe('detail')
  })
})
