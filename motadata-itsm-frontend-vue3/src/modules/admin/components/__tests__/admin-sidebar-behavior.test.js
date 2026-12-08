import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const h = await vi.hoisted(async () => {
  const { ref } = await import('vue')
  return {
    groupedNav: ref([]),
    route: { name: 'admin' },
    isRtl: ref(false),
    lastAppRoute: ref(''),
    collapsed: ref(false),
    recentSearches: ref([]),
    hasRecentSearches: ref(false),
    recent: {
      fetchRecentSearches: vi.fn(),
      addRecentSearch: vi.fn(),
      removeRecentSearch: vi.fn(),
      clearRecentSearches: vi.fn(),
    },
    recordModuleUsageApi: vi.fn(),
    exitAdminShell: vi.fn(),
    activeNode: { value: null },
  }
})

vi.mock('vue-router', () => ({ useRoute: () => h.route }))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k }) }))
vi.mock('@/state/auth/helpers', () => ({ useAuthComputed: () => ({ isRtl: h.isRtl }) }))
vi.mock('@/composables/useLastAppRoute', () => ({
  useLastAppRoute: () => ({ lastAppRoute: h.lastAppRoute }),
  exitAdminShell: h.exitAdminShell,
}))
vi.mock('@/composables/useNavActive', () => ({
  useNavActive: () => ({
    activeNodeFrom: () => h.activeNode.value,
    isSameTarget: (a, b) => a?.name === b?.name,
  }),
}))
vi.mock('@/state/module-usage/api', () => ({ recordModuleUsageApi: h.recordModuleUsageApi }))
vi.mock('@/state/recent-search/helpers', () => ({
  useRecentSearchComputed: () => ({
    recentSearches: h.recentSearches,
    hasRecentSearches: h.hasRecentSearches,
  }),
  useRecentSearchMethods: () => h.recent,
}))
vi.mock('../../use-admin-sidebar', () => ({
  useAdminSidebar: () => ({ effectiveCollapsed: h.collapsed, toggleCollapsed: vi.fn() }),
}))
vi.mock('../../use-admin-modules', () => ({
  useAdminModules: () => ({ groupedNav: h.groupedNav }),
}))

import AdminSidebar from '../admin-sidebar.vue'

const nav = () => [
  {
    key: 'g1',
    categories: [
      {
        key: 'catA',
        heading: 'People',
        items: [
          {
            key: 'users',
            title: 'Users',
            icon: 'user',
            action: { name: 'users' },
            children: [
              {
                key: 'roles',
                title: 'Roles',
                action: { name: 'roles' },
                children: [{ key: 'perm', title: 'Permissions', action: { name: 'perm' } }],
              },
            ],
          },
          { key: 'groups', title: 'Groups', action: { name: 'groups' } },
        ],
      },
      {
        key: 'catB',
        heading: 'Mail',
        items: [{ key: 'smtp', title: 'SMTP', action: { name: 'smtp' } }],
      },
    ],
  },
  {
    key: 'g2',
    categories: [
      {
        key: 'catX',
        heading: 'Misc',
        items: [{ key: 'x', title: 'Other', action: { name: 'x' } }],
      },
    ],
  },
]

const InputStub = {
  name: 'MInput',
  props: ['modelValue'],
  emits: ['update:modelValue', 'pressEnter'],
  template: '<input class="input" :value="modelValue" />',
}
const LinkStub = {
  name: 'FlotoLink',
  props: ['to'],
  emits: ['click'],
  template: '<a class="link" @click="$emit(\'click\')"><slot /></a>',
}
const TreeStub = {
  name: 'SidebarNavTree',
  props: ['groups', 'query', 'getOpenKeys', 'isActive'],
  emits: ['openChange', 'recordOpen'],
  template: '<div class="tree" />',
}

let wrapper
const mountSidebar = () => {
  wrapper = shallowMount(AdminSidebar, {
    attachTo: document.body,
    global: {
      stubs: {
        MInput: InputStub,
        FlotoLink: LinkStub,
        SidebarNavTree: TreeStub,
        MIcon: { props: ['name'], template: '<i class="icon" :data-name="name" />' },
        MTooltip: { template: '<div class="tooltip"><slot name="trigger" /><slot /></div>' },
        FlotoScrollView: { template: '<div><slot /></div>' },
      },
    },
  })
  return wrapper
}
const trees = () => wrapper.findAllComponents({ name: 'SidebarNavTree' })
const type = async (value) => {
  wrapper.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', value)
  await wrapper.vm.$nextTick()
  vi.advanceTimersByTime(150)
  await wrapper.vm.$nextTick()
}

beforeEach(() => {
  vi.useFakeTimers()
  h.groupedNav.value = nav()
  h.route.name = 'admin'
  h.isRtl.value = false
  h.lastAppRoute.value = ''
  h.collapsed.value = false
  h.recentSearches.value = []
  h.hasRecentSearches.value = false
  h.activeNode.value = null
  vi.clearAllMocks()
})
afterEach(() => {
  wrapper?.unmount()
  wrapper = null
  vi.useRealTimers()
})

describe('admin-sidebar header and chrome', () => {
  it.each([
    ['', { name: 'dashboard' }],
    ['/tickets?tab=open', '/tickets?tab=open'],
  ])('back-to-app target for lastAppRoute %j', (last, expected) => {
    h.lastAppRoute.value = last
    mountSidebar()
    const back = wrapper.findAllComponents({ name: 'FlotoLink' })[0]
    expect(back.props('to')).toEqual(expected)
    back.vm.$emit('click')
    expect(h.exitAdminShell).toHaveBeenCalled()
  })

  it.each([
    [false, 'chevron-left'],
    [true, 'chevron-right'],
  ])('rtl=%s uses %s on the back link', (rtl, icon) => {
    h.isRtl.value = rtl
    mountSidebar()
    expect(wrapper.find('.admin-sidebar__back-to-app .icon').attributes('data-name')).toBe(icon)
  })

  it.each([
    ['admin', true],
    ['users', false],
  ])('overview highlighted for route %s => %s', (name, active) => {
    h.route.name = name
    mountSidebar()
    expect(wrapper.find('.admin-sidebar__overview').classes('is-active')).toBe(active)
  })

  it('fetches recent searches on mount', () => {
    mountSidebar()
    expect(h.recent.fetchRecentSearches).toHaveBeenCalledTimes(1)
  })

  it('rotates the placeholder hint and hides it once the user types', async () => {
    mountSidebar()
    const hint = () => wrapper.find('.admin-sidebar__search-hint-text').text()
    expect(hint()).toBe('admin_hub_search_hint_define_roles')
    vi.advanceTimersByTime(2200)
    await wrapper.vm.$nextTick()
    expect(hint()).toBe('admin_hub_search_hint_manage_users')
    await type('u')
    expect(wrapper.find('.admin-sidebar__search-hint').exists()).toBe(false)
  })
})

describe('admin-sidebar collapse and peek', () => {
  it('expanded: no expand button, no is-collapsed', () => {
    mountSidebar()
    expect(wrapper.find('.admin-sidebar-shell').classes()).not.toContain('is-collapsed')
    expect(wrapper.find('.admin-sidebar__expand-fab').exists()).toBe(false)
  })

  it.each([
    [false, 'chevron-double-right'],
    [true, 'chevron-double-left'],
  ])('collapsed (rtl=%s) shows expand pill with %s', (rtl, icon) => {
    h.collapsed.value = true
    h.isRtl.value = rtl
    mountSidebar()
    expect(wrapper.find('.admin-sidebar-shell').classes()).toContain('is-collapsed')
    expect(wrapper.find('.admin-sidebar__expand-fab .icon').attributes('data-name')).toBe(icon)
  })

  it('collapsed: edge hover and nav hover peek, shell leave hides again', async () => {
    h.collapsed.value = true
    mountSidebar()
    const shell = wrapper.find('.admin-sidebar-shell')
    await wrapper.find('.admin-sidebar__peek-edge').trigger('mouseenter')
    expect(shell.classes()).toContain('is-peeking')
    await shell.trigger('mouseleave')
    expect(shell.classes()).not.toContain('is-peeking')
    await wrapper.find('nav').trigger('mouseenter')
    expect(shell.classes()).toContain('is-peeking')
    await wrapper.find('.admin-sidebar__expand-fab').trigger('mouseenter')
    expect(shell.classes()).toContain('is-peeking')
  })

  it('expanded: hovering never peeks', async () => {
    mountSidebar()
    await wrapper.find('.admin-sidebar__peek-edge').trigger('mouseenter')
    await wrapper.find('nav').trigger('mouseenter')
    expect(wrapper.find('.admin-sidebar-shell').classes()).not.toContain('is-peeking')
  })

  it('pinning state change clears a transient peek', async () => {
    h.collapsed.value = true
    mountSidebar()
    await wrapper.find('nav').trigger('mouseenter')
    h.collapsed.value = false
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.admin-sidebar-shell').classes()).not.toContain('is-peeking')
  })

  it('entry animation flag clears on nav animationend', async () => {
    mountSidebar()
    const shell = wrapper.find('.admin-sidebar-shell')
    expect(shell.classes()).toContain('is-entering')
    await wrapper.find('nav').trigger('animationend')
    expect(shell.classes()).not.toContain('is-entering')
  })
})

describe('admin-sidebar search filtering', () => {
  it('shows only the default tree when idle', () => {
    mountSidebar()
    expect(trees()).toHaveLength(1)
    expect(trees()[0].props('groups')).toHaveLength(2)
  })

  it('a single character does not start a search', async () => {
    mountSidebar()
    await type('u')
    expect(trees()).toHaveLength(1)
  })

  it('whitespace-padded short term is treated as empty and cancels a pending filter', async () => {
    mountSidebar()
    wrapper.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'users')
    await wrapper.vm.$nextTick()
    await type(' a ')
    expect(trees()).toHaveLength(1)
  })

  it('debounces: no filtering before 120ms', async () => {
    mountSidebar()
    wrapper.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'users')
    await wrapper.vm.$nextTick()
    vi.advanceTimersByTime(100)
    await wrapper.vm.$nextTick()
    expect(trees()).toHaveLength(1)
  })

  it.each([
    ['item title', 'USERS', ['g1'], ['catA'], ['Users']],
    ['child title', 'roles', ['g1'], ['catA'], ['Users']],
    ['grandchild title', 'permiss', ['g1'], ['catA'], ['Users']],
    ['category heading keeps all items', 'mail', ['g1'], ['catB'], ['SMTP']],
    ['second group', 'other', ['g2'], ['catX'], ['Other']],
  ])('matches %s', async (_n, query, groupKeys, catKeys, itemTitles) => {
    mountSidebar()
    await type(query)
    const search = trees()[1]
    expect(search.props('groups').map((g) => g.key)).toEqual(groupKeys)
    expect(search.props('groups')[0].categories.map((c) => c.key)).toEqual(catKeys)
    expect(search.props('groups')[0].categories[0].items.map((i) => i.title)).toEqual(itemTitles)
    expect(search.props('query')).toBe(query.toLowerCase())
  })

  it('heading match retains every item in the category', async () => {
    mountSidebar()
    await type('people')
    expect(trees()[1].props('groups')[0].categories[0].items).toHaveLength(2)
  })

  it('no match yields an empty result tree and hides the default tree', async () => {
    mountSidebar()
    await type('zzzz')
    expect(trees()[1].props('groups')).toEqual([])
    expect(wrapper.find('.admin-sidebar__inner > div[style*="display: none"]').exists()).toBe(true)
  })

  it('search tree force-expands every submenu key of matches', async () => {
    mountSidebar()
    await type('permiss')
    const group = trees()[1].props('groups')[0]
    expect(trees()[1].props('getOpenKeys')(group)).toEqual(['catA', 'users', 'roles'])
  })

  it('open-change is ignored while searching', async () => {
    mountSidebar()
    await type('users')
    trees()[0].vm.$emit('openChange', 'g1', ['catB'])
    await type('')
    expect(trees()[0].props('getOpenKeys')(h.groupedNav.value[0])).toEqual([])
  })

  it('bulk-motion class lingers 200ms after clearing the search', async () => {
    mountSidebar()
    await type('users')
    expect(wrapper.find('nav').classes()).toContain('is-bulk-motion')
    await type('')
    expect(wrapper.find('nav').classes()).toContain('is-bulk-motion')
    vi.advanceTimersByTime(200)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('nav').classes()).not.toContain('is-bulk-motion')
  })

  it('Enter commits the trimmed term to recents; blank is ignored', async () => {
    mountSidebar()
    const input = wrapper.findComponent({ name: 'MInput' })
    input.vm.$emit('update:modelValue', '   ')
    await wrapper.vm.$nextTick()
    input.vm.$emit('pressEnter')
    expect(h.recent.addRecentSearch).not.toHaveBeenCalled()
    input.vm.$emit('update:modelValue', ' users ')
    await wrapper.vm.$nextTick()
    input.vm.$emit('pressEnter')
    expect(h.recent.addRecentSearch).toHaveBeenCalledWith('users')
  })
})

describe('admin-sidebar recordOpen', () => {
  it('records module usage only when not searching', () => {
    mountSidebar()
    trees()[0].vm.$emit('recordOpen', 'users', 'Users', 'users')
    expect(h.recordModuleUsageApi).toHaveBeenCalledWith('users')
    expect(h.recent.addRecentSearch).not.toHaveBeenCalled()
  })

  it('while searching, stores the clicked destination and clears the term', async () => {
    mountSidebar()
    await type('users')
    trees()[1].vm.$emit('recordOpen', 'users', 'Users', 'users')
    await wrapper.vm.$nextTick()
    expect(h.recordModuleUsageApi).toHaveBeenCalledWith('users')
    expect(h.recent.addRecentSearch).toHaveBeenCalledWith('Users', 'users')
    expect(wrapper.findComponent({ name: 'MInput' }).props('modelValue')).toBe('')
    expect(trees()).toHaveLength(1)
  })

  it('while searching without a title, does not add a recent', async () => {
    mountSidebar()
    await type('users')
    trees()[1].vm.$emit('recordOpen', 'users', '', 'users')
    expect(h.recent.addRecentSearch).not.toHaveBeenCalled()
  })
})

describe('admin-sidebar recents card', () => {
  const openCard = async () => {
    h.hasRecentSearches.value = true
    await wrapper.find('.admin-sidebar__search').trigger('click')
  }

  it('opens on empty-field click only when recents exist', async () => {
    mountSidebar()
    await wrapper.find('.admin-sidebar__search').trigger('click')
    expect(wrapper.find('.admin-sidebar__recents').exists()).toBe(false)
    h.hasRecentSearches.value = true
    h.recentSearches.value = [{ term: 'users', navKey: 'users' }]
    await wrapper.find('.admin-sidebar__search').trigger('click')
    expect(wrapper.find('.admin-sidebar__recents').exists()).toBe(true)
  })

  it('does not open when the field already has text', async () => {
    mountSidebar()
    await type('users')
    h.hasRecentSearches.value = true
    await wrapper.find('.admin-sidebar__search').trigger('click')
    expect(wrapper.find('.admin-sidebar__recents').exists()).toBe(false)
  })

  it('typing closes the card', async () => {
    mountSidebar()
    h.recentSearches.value = [{ term: 'users', navKey: 'users' }]
    await openCard()
    wrapper.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'a')
    await flushPromises()
    expect(wrapper.find('.admin-sidebar__recents').exists()).toBe(false)
  })

  it('resolves rows by navKey, exact title, contains-match, and falls back to the raw term', async () => {
    mountSidebar()
    h.recentSearches.value = [
      { term: 'x', navKey: 'roles' },
      { term: 'groups' },
      { term: 'perm' },
      { term: 'nothing-here' },
    ]
    await openCard()
    const labels = wrapper.findAll('.admin-sidebar__recent-row-label').map((n) => n.text())
    expect(labels).toEqual(['Roles', 'Groups', 'Permissions', 'nothing-here'])
    const links = wrapper.findAll('.admin-sidebar__recent-item .link')
    expect(links).toHaveLength(3)
    expect(
      wrapper.findAll('.admin-sidebar__recent-item button.admin-sidebar__recent-row')
    ).toHaveLength(1)
  })

  it('clicking a resolved recent records it, closes the card and expands its path', async () => {
    mountSidebar()
    h.recentSearches.value = [{ term: 'perm', navKey: 'perm' }]
    await openCard()
    await wrapper.find('.admin-sidebar__recent-item .link').trigger('click')
    expect(h.recent.addRecentSearch).toHaveBeenCalledWith('perm', 'perm')
    expect(wrapper.find('.admin-sidebar__recents').exists()).toBe(false)
    expect(trees()[0].props('getOpenKeys')({ key: 'g1' })).toEqual(['catA', 'users', 'roles'])
  })

  it('clicking an unresolved recent re-runs it as a live filter', async () => {
    mountSidebar()
    h.recentSearches.value = [{ term: 'nothing-here' }]
    await openCard()
    await wrapper.find('button.admin-sidebar__recent-row').trigger('click')
    expect(wrapper.findComponent({ name: 'MInput' }).props('modelValue')).toBe('nothing-here')
  })

  it('per-row remove deletes that entry; clear all wipes and closes', async () => {
    mountSidebar()
    h.recentSearches.value = [{ term: 'a', navKey: 'users' }]
    await openCard()
    await wrapper.find('.admin-sidebar__recent-remove').trigger('click')
    expect(h.recent.removeRecentSearch).toHaveBeenCalled()
    await wrapper.find('.admin-sidebar__recents-clear').trigger('click')
    expect(h.recent.clearRecentSearches).toHaveBeenCalled()
    expect(wrapper.find('.admin-sidebar__recents').exists()).toBe(false)
  })

  it('close button dismisses the card', async () => {
    mountSidebar()
    h.recentSearches.value = [{ term: 'a', navKey: 'users' }]
    await openCard()
    await wrapper.find('.admin-sidebar__search-close').trigger('click')
    expect(wrapper.find('.admin-sidebar__search-close').exists()).toBe(false)
  })

  it('outside click and Escape close it; inside click does not; unmount detaches listeners', async () => {
    mountSidebar()
    h.recentSearches.value = [{ term: 'a', navKey: 'users' }]
    await openCard()
    wrapper
      .find('.admin-sidebar__search')
      .element.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.admin-sidebar__recents').exists()).toBe(true)
    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.admin-sidebar__recents').exists()).toBe(false)

    await openCard()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.admin-sidebar__recents').exists()).toBe(true)
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.admin-sidebar__recents').exists()).toBe(false)

    const spy = vi.spyOn(document, 'removeEventListener')
    wrapper.unmount()
    wrapper = null
    expect(spy.mock.calls.map((c) => c[0])).toEqual(expect.arrayContaining(['click', 'keydown']))
  })
})

describe('admin-sidebar active route highlighting', () => {
  it('flags the matched leaf as active and expands its branch', () => {
    h.route.name = 'perm'
    h.activeNode.value = { action: { name: 'perm' } }
    mountSidebar()
    const tree = trees()[0]
    expect(tree.props('isActive')({ action: { name: 'perm' } })).toBe(true)
    expect(tree.props('isActive')({ action: { name: 'roles' } })).toBe(false)
    expect(tree.props('isActive')({})).toBe(false)
    expect(tree.props('getOpenKeys')({ key: 'g1' })).toEqual(['catA', 'users', 'roles'])
  })

  it('resolves the first child leaf of a parent node as the active target', () => {
    h.route.name = 'users'
    h.activeNode.value = {
      action: { name: 'u-parent' },
      children: [{ action: { name: 'roles' } }],
    }
    mountSidebar()
    expect(trees()[0].props('isActive')({ action: { name: 'roles' } })).toBe(true)
    expect(trees()[0].props('getOpenKeys')({ key: 'g1' })).toEqual(['catA', 'users'])
  })

  it('keeps the last section highlighted through a drill-down route', async () => {
    h.route.name = 'groups'
    h.activeNode.value = { action: { name: 'groups' } }
    mountSidebar()
    h.route.name = 'groups-create'
    h.activeNode.value = null
    await wrapper.vm.$nextTick()
    const isActive = trees()[0].props('isActive')
    expect(isActive({ action: { name: 'groups' } })).toBe(true)
  })

  it('highlights nothing when no route matches and nothing was matched before', () => {
    h.route.name = 'unknown'
    mountSidebar()
    expect(trees()[0].props('isActive')({ action: { name: 'groups' } })).toBe(false)
  })

  it.each([
    ['item', 'groups', ['catA']],
    ['child', 'roles', ['catA', 'users']],
  ])('active %s scrolls its row into view after the burst settles', async (_n, name, keys) => {
    h.route.name = name
    h.activeNode.value = { action: { name } }
    const raf = vi
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation((cb) => setTimeout(cb, 0))
    const scrollIntoView = vi.fn()
    Element.prototype.scrollIntoView = scrollIntoView
    mountSidebar()
    wrapper.vm.navContentRef.innerHTML = `<div class="ant-menu-item"><a data-nav-target="${name}"></a></div>`
    expect(trees()[0].props('getOpenKeys')({ key: 'g1' })).toEqual(keys)
    vi.advanceTimersByTime(80)
    vi.advanceTimersByTime(200)
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'center', behavior: 'smooth' })
    raf.mockRestore()
    delete Element.prototype.scrollIntoView
  })
})
