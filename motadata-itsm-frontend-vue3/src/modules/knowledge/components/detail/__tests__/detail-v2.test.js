import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import DetailV2 from '../detail-v2.vue'
import { useDetailTour } from '@/composables/useDetailTour'

vi.mock('../sidebar-v2/index.vue', () => ({
  default: { name: 'SidebarV2', props: ['isPortal', 'reviewCount'], template: '<div />' },
}))
vi.mock('../header-v2.vue', () => ({
  default: { name: 'HeaderV2', props: ['resource', 'isPortal'], template: '<div />' },
}))
vi.mock('../primary-row-v2.vue', () => ({
  default: { name: 'PrimaryRowV2', props: ['resource', 'isPortal'], template: '<div />' },
}))
vi.mock('../tabs/article-navigator.vue', () => ({
  default: { name: 'ArticleNavigator', template: '<div />' },
}))
vi.mock('../reviews-drawer.vue', () => ({
  default: { name: 'ReviewsDrawer', props: ['open'], template: '<div />' },
}))
vi.mock('@/components/resize-handle.vue', () => ({
  default: { name: 'ResizeHandle', template: '<div />' },
}))
vi.mock('@/composables/useDetailTour', async () => {
  const { ref } = await import('vue')
  return {
    useDetailTour: vi.fn(() => ({
      isTourOpen: ref(false),
      tourSteps: ref([]),
      onTourFinish: vi.fn(),
    })),
  }
})

const stubs = {
  FlotoFixedView: { template: '<div><slot /></div>' },
  MAffix: { template: '<div><slot /></div>' },
  MTab: { template: '<div><slot /></div>' },
  MTabPane: { template: '<div><slot name="tab" /></div>' },
}

const article = { id: 10, name: 'KB-10', subject: 'Trojan' }

const build = (props = {}) =>
  mount(DetailV2, {
    props: {
      resource: article,
      moduleName: 'knowledge',
      updateApi: vi.fn(),
      allowedTabs: [{ id: 'article', name: 'Article' }],
      activeTabKey: 'article',
      ...props,
    },
    global: { stubs },
  })

describe('knowledge detail-v2 shell', () => {
  // Ticket and asset provide the same marker; the shared approval and relation
  // containers read it to pick the V2 layout instead of the legacy one — an
  // extra Email and Updated By column, the old buttons, and a pager.
  it('provides the V2 marker the shared containers inject', () => {
    const w = build()
    expect(w.vm.$.provides).toHaveProperty('ticketDetailV2', true)
  })

  it('forwards the portal flag to the sidebar', () => {
    expect(build({ isPortal: true }).findComponent({ name: 'SidebarV2' }).props().isPortal).toBe(
      true
    )
  })

  // Requesters never see the technician rail the tour copy describes.
  it('disables the guided tour on the support portal', () => {
    build({ isPortal: true })
    expect(useDetailTour).toHaveBeenLastCalledWith(expect.objectContaining({ enabled: false }))
    build()
    expect(useDetailTour).toHaveBeenLastCalledWith(expect.objectContaining({ enabled: true }))
  })

  // The drawer only exists when there is something to fetch with.
  it('mounts the reviews drawer only with a conversation fetcher', () => {
    expect(build().findComponent({ name: 'ReviewsDrawer' }).exists()).toBe(false)
    const w = build({ fetchConversations: vi.fn() })
    expect(w.findComponent({ name: 'ReviewsDrawer' }).exists()).toBe(true)
  })

  it('opens the drawer when the sidebar asks', async () => {
    const w = build({ fetchConversations: vi.fn() })
    expect(w.vm.reviewsOpen).toBe(false)
    await w.findComponent({ name: 'SidebarV2' }).vm.$emit('open-reviews')
    expect(w.vm.reviewsOpen).toBe(true)
  })

  // The parent owns the active tab; this shell only relays the change.
  it('relays a tab change instead of holding its own state', async () => {
    const w = build()
    w.vm.localActiveTabKey = 'audit_trail'
    await w.vm.$nextTick()
    expect(w.emitted('update:activeTabKey')[0]).toEqual(['audit_trail'])
  })
})
