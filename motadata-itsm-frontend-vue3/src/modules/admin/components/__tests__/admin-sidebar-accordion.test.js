/**
 * Test type: Component (logic)
 * Covers: admin/components/admin-sidebar.vue — onOpenChange accordion behaviour
 *   - opening a category records it as the group's single open key
 *   - opening a second category in the same group replaces the first (one open)
 *   - collapsing clears the group
 *   - a category's nested (open) descendant keys are preserved
 *   - only one category stays open across the whole sidebar (cross-group)
 * (Behaviour added on branch improvement/TFS-42750: single toggle for menu.)
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

const mockGroupedNav = vi.hoisted(() => ({ value: [] }))
// Configurable so a test can drive an active route: activeNodeFrom returns the active
// node (its action feeds effectiveActiveAction), isSameTarget matches it against nav rows.
const mockNavActive = vi.hoisted(() => ({
  activeNodeFrom: () => null,
  isSameTarget: () => false,
}))
const mockRecent = vi.hoisted(() => ({
  recentSearches: { value: [] },
  hasRecentSearches: { value: false },
  fetchRecentSearches: vi.fn(),
  addRecentSearch: vi.fn(),
  removeRecentSearch: vi.fn(),
  clearRecentSearches: vi.fn(),
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({ name: 'admin', path: '/admin', query: {} }),
  useRouter: () => ({
    resolve: (path) => ({
      meta: path.startsWith('/user-survey-response') ? { layout: 'LoginLayout' } : {},
    }),
  }),
}))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k }) }))
vi.mock('@/composables/useNavActive', () => ({
  useNavActive: () => ({
    activeNodeFrom: (...args) => mockNavActive.activeNodeFrom(...args),
    isSameTarget: (...args) => mockNavActive.isSameTarget(...args),
  }),
}))
vi.mock('@/state/module-usage/api', () => ({ recordModuleUsageApi: vi.fn() }))
vi.mock('@/state/recent-search/helpers', () => ({
  useRecentSearchComputed: () => ({
    recentSearches: mockRecent.recentSearches,
    hasRecentSearches: mockRecent.hasRecentSearches,
  }),
  useRecentSearchMethods: () => ({
    fetchRecentSearches: mockRecent.fetchRecentSearches,
    addRecentSearch: mockRecent.addRecentSearch,
    removeRecentSearch: mockRecent.removeRecentSearch,
    clearRecentSearches: mockRecent.clearRecentSearches,
  }),
}))
vi.mock('../../use-admin-sidebar', () => ({
  useAdminSidebar: () => ({ effectiveCollapsed: { value: false }, toggleCollapsed: vi.fn() }),
}))
vi.mock('../../use-admin-modules', () => ({
  useAdminModules: () => ({ groupedNav: mockGroupedNav }),
}))

import AdminSidebar from '../admin-sidebar.vue'
import { useLastAppRoute } from '@/composables/useLastAppRoute'

const nav = () => [
  {
    key: 'g1',
    label: 'Group 1',
    categories: [
      {
        key: 'catA',
        heading: 'Cat A',
        items: [
          {
            key: 'itemA1',
            title: 'Item A1',
            action: { name: 'a1' },
            children: [{ key: 'a1c1', title: 'A1 child', action: { name: 'a1c1' } }],
          },
          { key: 'itemA2', title: 'Item A2', action: { name: 'a2' } },
        ],
      },
      {
        key: 'catB',
        heading: 'Cat B',
        items: [{ key: 'itemB1', title: 'B1', action: { name: 'b1' } }],
      },
    ],
  },
  {
    key: 'g2',
    label: 'Group 2',
    categories: [
      {
        key: 'catX',
        heading: 'Cat X',
        items: [{ key: 'x1', title: 'X1', action: { name: 'x1' } }],
      },
    ],
  },
]

const mountSidebar = () => shallowMount(AdminSidebar)
const openKeys = (wrapper, groupKey) => wrapper.vm.openKeysFor({ key: groupKey })

describe('admin/components/admin-sidebar.vue — onOpenChange accordion', () => {
  beforeEach(() => {
    mockGroupedNav.value = nav()
  })

  it('records the opened category as the group open key', () => {
    const wrapper = mountSidebar()
    wrapper.vm.onOpenChange('g1', ['catA'])
    expect(openKeys(wrapper, 'g1')).toEqual(['catA'])
  })

  it('replaces the previously open category when another opens (one at a time)', () => {
    const wrapper = mountSidebar()
    wrapper.vm.onOpenChange('g1', ['catA'])
    // Ant reports both open on the next click; the newly opened one wins.
    wrapper.vm.onOpenChange('g1', ['catA', 'catB'])
    expect(openKeys(wrapper, 'g1')).toEqual(['catB'])
  })

  it('clears the group when everything collapses', () => {
    const wrapper = mountSidebar()
    wrapper.vm.onOpenChange('g1', ['catA'])
    wrapper.vm.onOpenChange('g1', [])
    expect(openKeys(wrapper, 'g1')).toEqual([])
  })

  it('preserves a nested descendant key that is open under the kept category', () => {
    const wrapper = mountSidebar()
    wrapper.vm.onOpenChange('g1', ['catA', 'itemA1'])
    expect(openKeys(wrapper, 'g1')).toEqual(['catA', 'itemA1'])
  })

  it('keeps only one category open across the whole sidebar', () => {
    const wrapper = mountSidebar()
    wrapper.vm.onOpenChange('g1', ['catA'])
    wrapper.vm.onOpenChange('g2', ['catX'])
    expect(openKeys(wrapper, 'g1')).toEqual([])
    expect(openKeys(wrapper, 'g2')).toEqual(['catX'])
  })
})

/**
 * Covers: admin/components/admin-sidebar.vue — openNavPath accordion behaviour.
 * (Bug 43153: revealing a destination via search / recent-click / route change used to
 *  merge into the open state, leaving the section the user already had expanded open
 *  alongside the new one. Only the revealed category may stay open.)
 */
describe('admin/components/admin-sidebar.vue — openNavPath accordion (Bug 43153)', () => {
  beforeEach(() => {
    mockGroupedNav.value = nav()
  })

  it('collapses the previously open category when revealing another in the same group', () => {
    const wrapper = mountSidebar()
    wrapper.vm.onOpenChange('g1', ['catA'])
    wrapper.vm.revealNavTarget({ groupKey: 'g1', openKeys: ['catB'], targetKey: 'itemB1' })
    expect(openKeys(wrapper, 'g1')).toEqual(['catB'])
  })

  it('collapses the previously open category when revealing one in another group', () => {
    const wrapper = mountSidebar()
    wrapper.vm.onOpenChange('g1', ['catA'])
    wrapper.vm.revealNavTarget({ groupKey: 'g2', openKeys: ['catX'], targetKey: 'x1' })
    expect(openKeys(wrapper, 'g1')).toEqual([])
    expect(openKeys(wrapper, 'g2')).toEqual(['catX'])
  })

  it('opens the full submenu chain down to a nested destination', () => {
    const wrapper = mountSidebar()
    wrapper.vm.onOpenChange('g1', ['catB'])
    wrapper.vm.revealNavTarget({ groupKey: 'g1', openKeys: ['catA', 'itemA1'], targetKey: 'a1c1' })
    expect(openKeys(wrapper, 'g1')).toEqual(['catA', 'itemA1'])
  })

  it('preserves nested rows already open under the category being revealed into', () => {
    const wrapper = mountSidebar()
    // User has catA open with the itemA1 branch expanded, then navigates to a sibling
    // leaf in the same category — the branch they were in must not fold.
    wrapper.vm.onOpenChange('g1', ['catA', 'itemA1'])
    wrapper.vm.revealNavTarget({ groupKey: 'g1', openKeys: ['catA'], targetKey: 'itemA2' })
    expect(openKeys(wrapper, 'g1')).toEqual(['catA', 'itemA1'])
  })

  it('is a no-op when the reveal carries no open keys', () => {
    const wrapper = mountSidebar()
    wrapper.vm.onOpenChange('g1', ['catA'])
    wrapper.vm.revealNavTarget({ groupKey: 'g2', openKeys: [], targetKey: 'x1' })
    expect(openKeys(wrapper, 'g1')).toEqual(['catA'])
  })
})

/**
 * Covers: admin/components/admin-sidebar.vue — onOpenChange ignores the active route.
 * (Supersedes the Bug 43153 follow-up, which pinned the active page's section open through
 *  every toggle. That pin is gone: an active route no longer survives a collapse, so the
 *  accordion behaves identically whether or not the user is sitting on one of its pages.)
 */
describe('admin/components/admin-sidebar.vue — onOpenChange ignores the active route', () => {
  beforeEach(() => {
    mockGroupedNav.value = nav()
    // Active route = Item A1, which lives under catA in g1.
    mockNavActive.activeNodeFrom = () => ({ action: { name: 'a1' } })
    mockNavActive.isSameTarget = (a, b) => !!a && !!b && a.name === b.name
  })
  afterEach(() => {
    mockNavActive.activeNodeFrom = () => null
    mockNavActive.isSameTarget = () => false
  })

  it('replaces the active section when the user opens another in the same group', () => {
    const wrapper = mountSidebar()
    wrapper.vm.onOpenChange('g1', ['catB'])
    expect(openKeys(wrapper, 'g1')).toEqual(['catB'])
    wrapper.vm.onOpenChange('g1', [])
    expect(openKeys(wrapper, 'g1')).toEqual([])
  })

  it('does not re-open the active section when another group is toggled', () => {
    const wrapper = mountSidebar()
    wrapper.vm.onOpenChange('g2', ['catX'])
    expect(openKeys(wrapper, 'g1')).toEqual([])
    expect(openKeys(wrapper, 'g2')).toEqual(['catX'])
    wrapper.vm.onOpenChange('g2', [])
    expect(openKeys(wrapper, 'g2')).toEqual([])
  })

  it('accordions the active section like any other', () => {
    const wrapper = mountSidebar()
    // Open the active section itself, then open a sibling: catA is dropped, not pinned.
    wrapper.vm.onOpenChange('g1', ['catA'])
    expect(openKeys(wrapper, 'g1')).toEqual(['catA'])
    wrapper.vm.onOpenChange('g1', ['catA', 'catB'])
    expect(openKeys(wrapper, 'g1')).toEqual(['catB'])
  })

  it('clears to empty when collapsing on a page with no active section', () => {
    // Overview / unmatched route — nothing to anchor to.
    mockNavActive.activeNodeFrom = () => null
    mockNavActive.isSameTarget = () => false
    const wrapper = mountSidebar()
    wrapper.vm.onOpenChange('g1', ['catB'])
    wrapper.vm.onOpenChange('g1', [])
    expect(openKeys(wrapper, 'g1')).toEqual([])
  })
})

/**
 * Covers: admin/components/admin-sidebar.vue — recent-search floating card open/close guards.
 * (Behaviour added in commit "Admin bug fixes": the card only surfaces when there is
 *  something to show, and lowers itself once the list is emptied.)
 */
describe('admin/components/admin-sidebar.vue — recent-search card', () => {
  beforeEach(() => {
    mockGroupedNav.value = nav()
    mockRecent.recentSearches.value = []
    mockRecent.hasRecentSearches.value = false
    mockRecent.removeRecentSearch.mockClear()
    mockRecent.clearRecentSearches.mockClear()
  })

  it('surfaces the card on empty-field focus when recent terms exist', () => {
    const wrapper = mountSidebar()
    mockRecent.hasRecentSearches.value = true
    wrapper.vm.handleSearchClick()
    expect(wrapper.vm.isRecentOpen).toBe(true)
  })

  it('does not surface the card on focus when there are no recent terms', () => {
    const wrapper = mountSidebar()
    mockRecent.hasRecentSearches.value = false
    wrapper.vm.handleSearchClick()
    expect(wrapper.vm.isRecentOpen).toBe(false)
  })

  it('lowers the card when the last recent term is removed', () => {
    const wrapper = mountSidebar()
    mockRecent.hasRecentSearches.value = true
    wrapper.vm.handleSearchClick()
    expect(wrapper.vm.isRecentOpen).toBe(true)
    // Pruning the final term empties the list.
    mockRecent.hasRecentSearches.value = false
    wrapper.vm.removeRecentItem({ term: 'nginx' })
    expect(mockRecent.removeRecentSearch).toHaveBeenCalledWith({ term: 'nginx' })
    expect(wrapper.vm.isRecentOpen).toBe(false)
  })

  it('keeps the card open when other recent terms remain after a removal', () => {
    const wrapper = mountSidebar()
    mockRecent.hasRecentSearches.value = true
    wrapper.vm.handleSearchClick()
    wrapper.vm.removeRecentItem({ term: 'nginx' })
    expect(wrapper.vm.isRecentOpen).toBe(true)
  })

  it('lowers the card when every recent term is cleared', () => {
    const wrapper = mountSidebar()
    mockRecent.hasRecentSearches.value = true
    wrapper.vm.handleSearchClick()
    wrapper.vm.clearAllRecent()
    expect(mockRecent.clearRecentSearches).toHaveBeenCalled()
    expect(wrapper.vm.isRecentOpen).toBe(false)
  })
})

describe('admin/components/admin-sidebar.vue — Back to App target', () => {
  const { lastAppRoute } = useLastAppRoute()

  beforeEach(() => {
    mockGroupedNav.value = nav()
  })
  afterEach(() => {
    lastAppRoute.value = null
  })

  it('returns to the saved app page', () => {
    lastAppRoute.value = '/ticket/42'
    expect(mountSidebar().vm.backToAppRoute).toBe('/ticket/42')
  })

  it('falls back to the dashboard for a saved LoginLayout page (Bug 51170)', () => {
    lastAppRoute.value = '/user-survey-response?surveyId=7'
    expect(mountSidebar().vm.backToAppRoute).toEqual({ name: 'dashboard' })
  })
})
