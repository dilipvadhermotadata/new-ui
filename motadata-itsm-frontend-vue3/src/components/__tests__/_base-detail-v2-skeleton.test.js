import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import FlotoDetailV2Skeleton from '../_base-detail-v2-skeleton.vue'
import ContentLoader from '../_base-content-loader.vue'

vi.mock('@/state/loading/module', () => ({
  useLoadingStore: () => ({ start: vi.fn(), end: vi.fn(), isLoading: () => true }),
}))

const rail = (w) => w.find('.w-14')
const sidebar = (w) => w.find('.w-\\[444px\\]')
const tabBar = (w) => w.find('.h-\\[47px\\]')
const headerButtons = (w) => w.findAll('.ml-3 .size-\\[30px\\]')

describe('FlotoDetailV2Skeleton', () => {
  it('draws the V2 shell: tab bar, sidebar panel and icon rail', () => {
    const w = mount(FlotoDetailV2Skeleton)
    expect(tabBar(w).exists()).toBe(true)
    expect(sidebar(w).exists()).toBe(true)
    // 4 panel icons + the tour and shortcut buttons pinned to the rail's foot
    expect(rail(w).findAll('.skeleton-bone')).toHaveLength(6)
  })

  it('does not draw the V1 SLA sidebar', () => {
    expect(mount(FlotoDetailV2Skeleton).find('.admin-side-panel').exists()).toBe(false)
  })

  it('sizes tabs, header actions and rail from props', () => {
    const w = mount(FlotoDetailV2Skeleton, { props: { tabs: 3, railIcons: 6, headerActions: 2 } })
    expect(tabBar(w).findAll(':scope > span')).toHaveLength(3)
    expect(rail(w).findAll('.skeleton-bone')).toHaveLength(8)
    // prev/next group + 2 round actions
    expect(headerButtons(w)).toHaveLength(4)
  })

  it('drops the prev/next group for the portal and adds the status button for tickets', () => {
    const w = mount(FlotoDetailV2Skeleton, {
      props: { navigation: false, statusButton: true, headerActions: 1 },
    })
    expect(headerButtons(w)).toHaveLength(1)
    expect(w.find('.ml-3 .w-28').exists()).toBe(true)
  })

  it('shows the description block only when asked', () => {
    expect(mount(FlotoDetailV2Skeleton).find('.ml-7').exists()).toBe(false)
    const w = mount(FlotoDetailV2Skeleton, { props: { description: true } })
    expect(w.find('.ml-7').exists()).toBe(true)
    expect(tabBar(w).classes()).toContain('mt-3')
  })

  it('renders a conversation body with a reply bar for ticket-like pages', () => {
    const w = mount(FlotoDetailV2Skeleton, { props: { body: 'conversation', tabContentItems: 2 } })
    expect(w.findAll('.size-8.rounded-sm')).toHaveLength(2)
    expect(w.find('.mt-auto.rounded-xl').exists()).toBe(true)
    expect(w.find('.grid-cols-3').exists()).toBe(false)
  })

  it('renders stat tiles and section cards by default', () => {
    const w = mount(FlotoDetailV2Skeleton)
    expect(w.find('.grid-cols-3').exists()).toBe(true)
    expect(w.find('.mt-auto.rounded-xl').exists()).toBe(false)
  })

  it('drops the tab bar and sidebar for a single-body page (reports)', () => {
    const w = mount(FlotoDetailV2Skeleton, { props: { tabs: 0, showSidebar: false } })
    expect(tabBar(w).exists()).toBe(false)
    expect(sidebar(w).exists()).toBe(false)
  })

  it('receives skeletonProps through FlotoContentLoader', () => {
    const w = mount(ContentLoader, {
      props: { loading: true, skeleton: 'detail-v2', skeletonProps: { showSidebar: false } },
      // setup.js stubs this globally; swap the real one back in
      global: { stubs: { FlotoDetailV2Skeleton } },
    })
    const sk = w.findComponent({ name: 'FlotoDetailV2Skeleton' })
    expect(sk.exists()).toBe(true)
    expect(sk.props('showSidebar')).toBe(false)
  })
})
