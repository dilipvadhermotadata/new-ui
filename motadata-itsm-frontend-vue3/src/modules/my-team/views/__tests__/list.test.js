import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

// ── Hoisted mock state ──────────────────────────────────────────────────────

const mockRouter = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  resolve: vi.fn(() => ({ href: '/' })),
}))

const mockRoute = vi.hoisted(() => ({
  query: {},
  params: {},
  meta: {},
  name: 'my-team',
  path: '/my-team',
  fullPath: '/my-team',
}))

const mockOnBeforeRouteLeave = vi.hoisted(() => vi.fn())

const mockRefreshUser = vi.hoisted(() => vi.fn())

const mockGetTeamUsersApi = vi.hoisted(() => vi.fn().mockResolvedValue({ items: [], total: 0 }))

const mockFormStoreFetch = vi.hoisted(() => vi.fn().mockResolvedValue({}))

const mockUser = vi.hoisted(() => ({
  value: {
    id: 100,
    superAdminRole: false,
    allowDelegateApprovalTeam: false,
  },
}))

const mockMyAllowedModules = vi.hoisted(() => ({
  value: ['admin.users'],
}))

// ── Module mocks ────────────────────────────────────────────────────────────

vi.mock('vue-router', () => ({
  useRouter: () => mockRouter,
  useRoute: () => mockRoute,
  RouterLink: { template: '<a><slot /></a>' },
  RouterView: { name: 'RouterView', template: '<div class="router-view" />' },
  onBeforeRouteLeave: mockOnBeforeRouteLeave,
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
  }),
}))

vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: () => ({
    user: mockUser,
    isPortalLogin: { value: false },
  }),
  useAuthMethods: () => ({
    refreshUser: mockRefreshUser,
  }),
}))

vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: mockMyAllowedModules,
  }),
}))

vi.mock('@state/form/formStore', () => ({
  useFormStore: () => ({
    fetch: mockFormStoreFetch,
  }),
}))

vi.mock('@/constants', () => ({
  default: {
    MY_TEAM: 'my_team',
    USER: 'user',
  },
}))

vi.mock('../../my-team-api.js', () => ({
  getTeamUsersApi: (...args) => mockGetTeamUsersApi(...args),
}))

vi.mock('../../components/delegate-approval-drawer.vue', () => ({
  default: {
    name: 'DelegateApprovalDrawer',
    props: ['item'],
    template: '<div class="delegate-approval-drawer"><slot name="trigger" /></div>',
  },
}))

vi.mock('@components/search/sources', () => ({
  myTeamExcludeSearchParams: ['excludedParam1'],
}))

vi.mock('@modules/calendar/components/mark-leave-drawer.vue', () => ({
  default: {
    name: 'MarkLeaveDrawer',
    props: ['technicianIsDisabled', 'markLeaveDrawerInfo'],
    emits: ['cancel', 'refresh'],
    template: '<div class="mark-leave-drawer" />',
  },
}))

vi.mock('lodash/cloneDeep', () => ({
  default: (v) => JSON.parse(JSON.stringify(v)),
}))

// ── Imports (after mocks) ───────────────────────────────────────────────────

import ListView from '../list.vue'

// ── Tests for list.vue ──────────────────────────────────────────────────────

describe('MyTeam (list.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    // Default: user has admin.users permission
    mockUser.value = {
      id: 100,
      superAdminRole: false,
      allowDelegateApprovalTeam: false,
    }
    mockMyAllowedModules.value = ['admin.users']
  })

  const FlotoCrudContainerStub = {
    name: 'FlotoCrudContainer',
    props: ['asTable', 'columns', 'fetchFn', 'moduleName', 'perPage'],
    emits: ['selection-change'],
    template: `
      <div class="stub-FlotoCrudContainer">
        <slot name="add-controls" :refresh-list="() => {}" />
        <slot name="form" />
        <slot name="name" :item="{ id: 1, name: 'Test User' }" />
        <slot name="email" :item="{ id: 1, email: 'test@example.com' }" />
        <slot name="contactNo" :item="{ id: 1, contactNo: '12345' }" />
        <slot name="actions" :item="{ id: 1, userType: 'technician' }" :edit="() => {}" />
        <slot />
      </div>
    `,
  }

  const mountList = (opts = {}) =>
    shallowMount(ListView, {
      global: {
        stubs: {
          FlotoCrudContainer: FlotoCrudContainerStub,
          DelegateApprovalDrawer: {
            name: 'DelegateApprovalDrawer',
            props: ['item'],
            template: '<div class="delegate-approval-drawer"><slot name="trigger" /></div>',
          },
          MarkLeaveDrawer: {
            name: 'MarkLeaveDrawer',
            template: '<div class="mark-leave-drawer" />',
          },
        },
      },
      ...opts,
    })

  it('renders FlotoPageHeader', async () => {
    const wrapper = mountList()
    await flushPromises()
    expect(wrapper.findComponent({ name: 'FlotoPageHeader' }).exists()).toBe(true)
  })

  it('renders FlotoCrudContainer', async () => {
    const wrapper = mountList()
    await flushPromises()
    expect(wrapper.findComponent({ name: 'FlotoCrudContainer' }).exists()).toBe(true)
  })

  it('renders FlotoSearchBar when form is loaded', async () => {
    const wrapper = mountList()
    await flushPromises()
    expect(wrapper.findComponent({ name: 'FlotoSearchBar' }).exists()).toBe(true)
  })

  it('fetchMyTeam calls getTeamUsersApi with correct params', async () => {
    const wrapper = mountList()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    await state.fetchMyTeam(50, 0)
    // getAllUsers is true (admin.users in modules), so filters = {}
    expect(mockGetTeamUsersApi).toHaveBeenCalledWith({}, { quals: [] }, 50, 0)
  })

  it('getAllUsers computed returns true when admin.users permission exists', async () => {
    mockMyAllowedModules.value = ['admin.users']
    const wrapper = mountList()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.getAllUsers).toBe(true)
  })

  it('getAllUsers computed returns true when user is superAdmin', async () => {
    mockMyAllowedModules.value = []
    mockUser.value = { ...mockUser.value, superAdminRole: true }
    const wrapper = mountList()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.getAllUsers).toBe(true)
  })

  it('getAllUsers false passes manager filter with user.id', async () => {
    mockMyAllowedModules.value = []
    mockUser.value = {
      id: 100,
      superAdminRole: false,
      allowDelegateApprovalTeam: true,
    }
    const wrapper = mountList()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.getAllUsers).toBe(false)
    await state.fetchMyTeam(50, 0)
    expect(mockGetTeamUsersApi).toHaveBeenCalledWith({ id: 100 }, { quals: [] }, 50, 0)
  })

  it('redirects to 404 when no permissions', async () => {
    mockMyAllowedModules.value = []
    mockUser.value = {
      id: 100,
      superAdminRole: false,
      allowDelegateApprovalTeam: false,
    }
    mountList()
    await flushPromises()
    expect(mockRouter.replace).toHaveBeenCalledWith({ name: '404' })
  })

  it('applyCriteria updates search and refreshes list', async () => {
    const wrapper = mountList()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    const refreshList = vi.fn()
    state.applyCriteria({ quals: [{ field: 'name', value: 'test' }] }, refreshList)
    expect(refreshList).toHaveBeenCalledTimes(1)
    // After applyCriteria, fetchMyTeam should use the new criteria
    await state.fetchMyTeam(10, 0)
    expect(mockGetTeamUsersApi).toHaveBeenCalledWith(
      {},
      { quals: [{ field: 'name', value: 'test' }] },
      10,
      0
    )
  })

  it('table columns include name, email, contactNo, actions', async () => {
    const wrapper = mountList()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    const cols = state.columns
    const keys = cols.map((c) => c.key)
    expect(keys).toEqual(['name', 'email', 'contactNo', 'actions'])
  })

  it('mark leave button shown only for technicians', async () => {
    const wrapper = mountList()
    await flushPromises()
    // The actions slot receives item with userType 'technician'
    // The v-if="item.userType === 'technician'" renders the MTooltip for mark leave
    // Count MTooltip instances in the actions column - there should be 2 (delegate + leave)
    const tooltips = wrapper.findAllComponents({ name: 'MTooltip' })
    expect(tooltips.length).toBe(2)
  })

  it('mark leave button not shown for non-technicians', async () => {
    // Override the FlotoCrudContainer stub to pass non-technician item
    const NonTechStub = {
      name: 'FlotoCrudContainer',
      props: ['asTable', 'columns', 'fetchFn', 'moduleName', 'perPage'],
      template: `
        <div class="stub-FlotoCrudContainer">
          <slot name="add-controls" :refresh-list="() => {}" />
          <slot name="actions" :item="{ id: 2, userType: 'requester' }" :edit="() => {}" />
        </div>
      `,
    }
    const wrapper = shallowMount(ListView, {
      global: {
        stubs: {
          FlotoCrudContainer: NonTechStub,
          DelegateApprovalDrawer: {
            name: 'DelegateApprovalDrawer',
            props: ['item'],
            template: '<div class="delegate-approval-drawer"><slot name="trigger" /></div>',
          },
          MarkLeaveDrawer: {
            name: 'MarkLeaveDrawer',
            template: '<div class="mark-leave-drawer" />',
          },
        },
      },
    })
    await flushPromises()
    // Only 1 MTooltip for delegate approval; no mark leave tooltip for non-technician
    const tooltips = wrapper.findAllComponents({ name: 'MTooltip' })
    expect(tooltips.length).toBe(1)
  })
})

/**
 * The cell templates, the toolbar slot and the mark-leave drawer lifecycle. The
 * shared stub above renders the column slots against fixed items, so the '---'
 * fallbacks, the tooltip triggers and the drawer open/close path never ran.
 */
describe('MyTeam (list.vue) cells, toolbar and mark-leave drawer', () => {
  const crudStub = {
    name: 'FlotoCrudContainer',
    props: ['asTable', 'columns', 'fetchFn', 'moduleName', 'perPage'],
    emits: ['selection-change'],
    template: `
      <div class="crud">
        <slot name="add-controls" :refresh-list="refreshList" />
        <slot name="name" :item="item" />
        <slot name="email" :item="item" />
        <slot name="contactNo" :item="item" />
        <slot name="actions" :item="item" :edit="() => {}" />
        <slot :rows="['passed-through']" />
      </div>
    `,
    setup(_, { attrs }) {
      return { item: attrs.testItem, refreshList: attrs.testRefresh || (() => {}) }
    },
  }

  const stubsFor = () => ({
    FlotoCrudContainer: crudStub,
    FlotoPageHeader: {
      name: 'FlotoPageHeader',
      template: '<div class="hdr"><slot name="title" /></div>',
    },
    FlotoSearchBar: {
      name: 'FlotoSearchBar',
      props: [
        'allowKeywords',
        'persistCriteria',
        'allowSaveSearch',
        'moduleName',
        'excludeSearchParams',
      ],
      emits: ['change'],
      template: '<div class="sb" />',
    },
    FlotoUserAvatar: {
      name: 'FlotoUserAvatar',
      props: ['userId', 'size'],
      template: '<span class="av" />',
    },
    MTooltip: {
      name: 'MTooltip',
      template: '<div class="tt"><slot name="trigger" /><slot /></div>',
    },
    MButton: { name: 'MButton', template: '<button v-bind="$attrs"><slot /></button>' },
    MIcon: { name: 'MIcon', props: ['name'], template: '<i v-bind="$attrs" />' },
    MRow: { template: '<div><slot /></div>' },
    MCol: { template: '<div><slot /></div>' },
    DelegateApprovalDrawer: {
      name: 'DelegateApprovalDrawer',
      props: ['item'],
      template: '<div class="dad"><slot name="trigger" /></div>',
    },
    MarkLeaveDrawer: {
      name: 'MarkLeaveDrawer',
      props: ['markLeaveDrawerInfo', 'technicianIsDisabled'],
      emits: ['cancel', 'refresh'],
      template: '<div class="mld" />',
    },
  })

  const mountCells = (item = {}, attrs = {}) =>
    shallowMount(ListView, {
      attrs: { testItem: { id: 1, name: 'Test User', userType: 'technician', ...item }, ...attrs },
      global: { stubs: stubsFor() },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockUser.value = { id: 100, superAdminRole: false, allowDelegateApprovalTeam: false }
    mockMyAllowedModules.value = ['admin.users']
  })

  it('titles the page with the my_team key', async () => {
    const wrapper = mountCells()
    await flushPromises()
    expect(wrapper.find('.hdr').text()).toBe('my_team')
  })

  it('shows the member name beside their avatar', async () => {
    const wrapper = mountCells({ name: 'Ada Lovelace' })
    await flushPromises()
    expect(wrapper.findComponent({ name: 'FlotoUserAvatar' }).props('userId')).toBe(1)
    expect(wrapper.find('.crud').text()).toContain('Ada Lovelace')
  })

  it('renders email and contact number when present', async () => {
    const wrapper = mountCells({ email: 'ada@motadata.com', contactNo: '9876543210' })
    await flushPromises()
    const text = wrapper.find('.crud').text()
    expect(text).toContain('ada@motadata.com')
    expect(text).toContain('9876543210')
  })

  it('falls back to a dash for a member with no email or contact number', async () => {
    const wrapper = mountCells({ email: '', contactNo: '' })
    await flushPromises()
    const tds = wrapper.findAll('td').map((td) => td.text())
    expect(tds.filter((t) => t === '---')).toHaveLength(2)
  })

  it('offers delegate approval on every row', async () => {
    const wrapper = mountCells({ userType: 'requester' })
    await flushPromises()
    expect(wrapper.findComponent({ name: 'DelegateApprovalDrawer' }).props('item').id).toBe(1)
    expect(wrapper.find('#delegate-approval-icon').exists()).toBe(true)
  })

  it('offers mark-leave only for a technician', async () => {
    const tech = mountCells({ userType: 'technician' })
    await flushPromises()
    expect(tech.find('#leave-icon').exists()).toBe(true)

    const requester = mountCells({ userType: 'requester' })
    await flushPromises()
    expect(requester.find('#leave-icon').exists()).toBe(false)
  })

  it('opens the mark-leave drawer for the clicked technician', async () => {
    const wrapper = mountCells({ id: 55, userType: 'technician' })
    await flushPromises()
    expect(wrapper.findComponent({ name: 'MarkLeaveDrawer' }).exists()).toBe(false)

    await wrapper.find('#leave-icon').trigger('click')

    const drawer = wrapper.findComponent({ name: 'MarkLeaveDrawer' })
    expect(drawer.exists()).toBe(true)
    expect(drawer.props('markLeaveDrawerInfo')).toEqual({ technicianId: 55 })
  })

  it('closes the mark-leave drawer when it cancels', async () => {
    const wrapper = mountCells()
    await flushPromises()
    await wrapper.find('#leave-icon').trigger('click')

    await wrapper.findComponent({ name: 'MarkLeaveDrawer' }).vm.$emit('cancel')

    expect(wrapper.findComponent({ name: 'MarkLeaveDrawer' }).exists()).toBe(false)
  })

  it('refreshes the list when the mark-leave drawer asks for it', async () => {
    const wrapper = mountCells()
    await flushPromises()
    await wrapper.find('#leave-icon').trigger('click')
    const refreshSpy = vi.fn()
    wrapper.vm.$.setupState.list = { refresh: refreshSpy }

    await wrapper.findComponent({ name: 'MarkLeaveDrawer' }).vm.$emit('refresh')

    expect(refreshSpy).toHaveBeenCalledTimes(1)
  })

  it('does not throw when refresh runs before the list ref is attached', async () => {
    const wrapper = mountCells()
    await flushPromises()
    wrapper.vm.$.setupState.list = null

    expect(() => wrapper.vm.$.setupState.refresh()).not.toThrow()
  })

  it('does not throw when the list ref exposes no refresh method', async () => {
    const wrapper = mountCells()
    await flushPromises()
    wrapper.vm.$.setupState.list = {}

    expect(() => wrapper.vm.$.setupState.refresh()).not.toThrow()
  })

  it('applies search criteria emitted by the search bar', async () => {
    const refresh = vi.fn()
    const wrapper = mountCells({}, { testRefresh: refresh })
    await flushPromises()

    await wrapper
      .findComponent({ name: 'FlotoSearchBar' })
      .vm.$emit('change', { quals: [{ field: 'name', value: 'ada' }] })

    expect(refresh).toHaveBeenCalledTimes(1)
    await wrapper.vm.$.setupState.fetchMyTeam(10, 0)
    expect(mockGetTeamUsersApi).toHaveBeenCalledWith(
      {},
      { quals: [{ field: 'name', value: 'ada' }] },
      10,
      0
    )
  })

  it('excludes the configured params from the search bar', async () => {
    const wrapper = mountCells()
    await flushPromises()
    const bar = wrapper.findComponent({ name: 'FlotoSearchBar' })
    expect(bar.props('excludeSearchParams')).toEqual(['excludedParam1'])
    expect(bar.props('moduleName')).toBe('user')
    expect(bar.props('allowSaveSearch')).toBe(false)
  })

  it('lets a parent replace the whole search area through the search slot', async () => {
    const wrapper = shallowMount(ListView, {
      attrs: { testItem: { id: 1, userType: 'requester' } },
      global: { stubs: stubsFor() },
      slots: { search: '<div class="custom-search">mine</div>' },
    })
    await flushPromises()

    expect(wrapper.find('.custom-search').exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'FlotoSearchBar' }).exists()).toBe(false)
  })

  it('passes the container default slot through to its own parent', async () => {
    const wrapper = shallowMount(ListView, {
      attrs: { testItem: { id: 1, userType: 'requester' } },
      global: { stubs: stubsFor() },
      slots: { default: '<div class="passthrough">body</div>' },
    })
    await flushPromises()

    expect(wrapper.find('.passthrough').exists()).toBe(true)
  })

  it('re-emits the container selection-change event', async () => {
    const wrapper = mountCells()
    await flushPromises()

    await wrapper.findComponent({ name: 'FlotoCrudContainer' }).vm.$emit('selection-change', [1, 2])

    expect(wrapper.emitted('selection-change')[0]).toEqual([[1, 2]])
  })
})

describe('MyTeam (list.vue) with an unresolved session', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  afterEach(() => {
    mockUser.value = { id: 100, superAdminRole: false, allowDelegateApprovalTeam: false }
    mockMyAllowedModules.value = ['admin.users']
  })

  const mountBare = () =>
    shallowMount(ListView, {
      global: {
        stubs: {
          FlotoCrudContainer: { name: 'FlotoCrudContainer', template: '<div />' },
          MarkLeaveDrawer: { name: 'MarkLeaveDrawer', template: '<div />' },
        },
      },
    })

  it('denies access when the allowed-module list has not loaded yet', async () => {
    mockMyAllowedModules.value = undefined
    mockUser.value = { id: 100, superAdminRole: false, allowDelegateApprovalTeam: false }

    const wrapper = mountBare()
    await flushPromises()

    expect(wrapper.vm.$.setupState.getAllUsers).toBe(false)
    expect(mockRouter.replace).toHaveBeenCalledWith({ name: '404' })
  })

  it('still grants a super admin access without an allowed-module list', async () => {
    mockMyAllowedModules.value = undefined
    mockUser.value = { id: 100, superAdminRole: true }

    const wrapper = mountBare()
    await flushPromises()

    expect(wrapper.vm.$.setupState.getAllUsers).toBe(true)
    expect(mockRouter.replace).not.toHaveBeenCalled()
  })

  it('sends no manager filter when there is no signed-in user', async () => {
    mockUser.value = undefined
    mockMyAllowedModules.value = []

    const wrapper = mountBare()
    await flushPromises()
    // access is denied, but the fetch fn must still be callable without throwing
    await wrapper.vm.$.setupState.fetchMyTeam(10, 0)

    expect(mockGetTeamUsersApi).toHaveBeenCalledWith({}, { quals: [] }, 10, 0)
  })
})
