import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/composables/useSanitize', () => ({
  sanitizeHtml: (html) => `safe:${html}`,
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@/filters/timeago', () => ({ default: (v) => `ta:${v}` }))
vi.mock('@/data/attachment', () => ({
  transformAttachment: (a) => ({ ...a, transformed: true }),
}))
const mockIsPortal = vi.hoisted(() => ({ ref: null }))
vi.mock('@/state/auth/helpers', async () => {
  const { ref } = await import('vue')
  mockIsPortal.ref = ref(false)
  return { useAuthComputed: () => ({ isPortalLogin: mockIsPortal.ref }) }
})

import DetailV2 from '@/modules/my-tasks/components/detail/detail-v2.vue'
import SidebarV2 from '@/modules/my-tasks/components/detail/sidebar-v2/index.vue'
import HeaderV2 from '@/modules/my-tasks/components/detail/header-v2.vue'
import PrimaryRowV2 from '@/modules/my-tasks/components/detail/primary-row-v2.vue'

const FlotoUserDrawerStub = {
  name: 'FlotoUserDrawer',
  template:
    '<div class="stub-FlotoUserDrawer"><slot :main-user="{ name: \'Akanksha\', avatar: \'a.png\' }" /></div>',
}
const TabBody = {
  name: 'TabBody',
  props: { disabled: Boolean, compact: Boolean },
  template: '<div class="tab-body" />',
}

function mountDetail(resource = {}, props = {}) {
  return shallowMount(DetailV2, {
    props: {
      resource: { id: 1, ...resource },
      moduleName: 'task',
      updateApi: vi.fn(),
      ...props,
    },
    global: {
      stubs: {
        FlotoUserDrawer: FlotoUserDrawerStub,
        FlotoFixedView: { template: '<div><slot /></div>' },
        FlotoReadMore: { template: '<div><slot /></div>' },
      },
    },
  })
}

beforeEach(() => {
  mockIsPortal.ref.value = false
})

describe('MyTaskDetailV2 — description block', () => {
  it('sanitizes the description before it is handed to v-html', () => {
    const wrapper = mountDetail({ description: '<script>bad</script>' })
    expect(wrapper.vm.$.setupState.descriptionSafe).toBe('safe:<script>bad</script>')
  })

  it('sanitizes an empty string when there is no description', () => {
    const wrapper = mountDetail({})
    expect(wrapper.vm.$.setupState.descriptionSafe).toBe('safe:')
  })

  it('maps fileAttachments through transformAttachment', () => {
    const wrapper = mountDetail({ fileAttachments: [{ refFileName: 'a.pdf' }] })
    expect(wrapper.vm.$.setupState.attachments).toEqual([
      { refFileName: 'a.pdf', transformed: true },
    ])
  })

  it('removeAttachment emits update:modelValue with the file filtered out', async () => {
    const wrapper = mountDetail({
      fileAttachments: [{ refFileName: 'a.pdf' }, { refFileName: 'b.pdf' }],
    })
    wrapper.vm.$.setupState.removeAttachment({ refFileName: 'a.pdf' })
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([
      { fileAttachments: [{ refFileName: 'b.pdf' }] },
    ])
  })
})

describe('MyTaskDetailV2 — description header', () => {
  it('shows the owner name, the created text and the created date', () => {
    const wrapper = mountDetail({ owner: 5, createdAt: 100 })
    expect(wrapper.text()).toContain('Akanksha')
    expect(wrapper.text()).toContain('created_this_module')
    expect(wrapper.text()).toContain('dt:100')
  })

  it('shows the attachment count only when there are attachments', () => {
    expect(mountDetail({}).find('[name="lucide-paperclip"]').exists()).toBe(false)
    const wrapper = mountDetail({ fileAttachments: [{ refFileName: 'a' }, { refFileName: 'b' }] })
    expect(wrapper.html()).toContain('lucide-paperclip')
  })
})

describe('MyTaskDetailV2 — tab body disabled state', () => {
  it('disables the tab body when the detail is disabled', () => {
    const wrapper = mountDetail({}, { tabComponent: TabBody, disabled: true })
    expect(wrapper.findComponent(TabBody).props('disabled')).toBe(true)
  })

  it('keeps an alwaysEditable tab (comments) enabled even when the detail is disabled', () => {
    const wrapper = mountDetail(
      {},
      {
        tabComponent: TabBody,
        disabled: true,
        tabComponentProps: { alwaysEditable: true, compact: true },
      }
    )
    const body = wrapper.findComponent(TabBody)
    expect(body.props('disabled')).toBe(false)
    expect(body.props('compact')).toBe(true)
  })

  it("honours the tab's own disabled flag", () => {
    const wrapper = mountDetail(
      {},
      { tabComponent: TabBody, tabComponentProps: { disabled: true } }
    )
    expect(wrapper.findComponent(TabBody).props('disabled')).toBe(true)
  })
})

describe('MyTaskDetailV2 — header and sidebar wiring', () => {
  it('passes disabled to the header', () => {
    expect(mountDetail({}, { disabled: true }).findComponent(HeaderV2).props('disabled')).toBe(true)
  })

  it('passes the portal flag to the sidebar', () => {
    mockIsPortal.ref.value = true
    expect(mountDetail().findComponent(SidebarV2).props('isPortal')).toBe(true)
  })

  it('passes the requester allow-list to the meta row as well as the sidebar', () => {
    const wrapper = mountDetail({}, { allowedSystemFields: ['statusId', 'endTime'] })
    expect(wrapper.findComponent(PrimaryRowV2).props('allowedSystemFields')).toEqual([
      'statusId',
      'endTime',
    ])
  })

  it('forwards the sidebar update:modelValue', () => {
    const wrapper = mountDetail()
    wrapper.findComponent(SidebarV2).vm.$emit('update:modelValue', { priorityId: 2 })
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([{ priorityId: 2 }])
  })
})

describe('MyTaskDetailV2 — tab bar', () => {
  it('does not render disabled tabs', () => {
    const wrapper = mountDetail(
      {},
      {
        allowedTabs: [
          { id: 'checklist', name: 'check_list', disabled: true },
          { id: 'comment', name: 'comment' },
        ],
      }
    )
    expect(wrapper.vm.$.setupState.visibleTabs.map((tab) => tab.id)).toEqual(['comment'])
  })
})

describe('DetailV2 (my-tasks) — tour', () => {
  it('renders the tour in its detail variant', () => {
    const tour = mountDetail().findComponent({ name: 'GuidedTour' })
    expect(tour.exists()).toBe(true)
    expect(tour.props('variant') ?? tour.attributes('variant')).toBe('detail')
  })
})
