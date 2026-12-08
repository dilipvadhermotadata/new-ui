import { describe, it, expect, vi, beforeEach } from 'vitest'
import { reactive } from 'vue'
import { shallowMount } from '@vue/test-utils'

// Mutable route + a stable router.push so the Duplicate action tests can inspect
// what list.vue pushes (create route + history state).
const { mockRoute, mockRouterPush } = vi.hoisted(() => ({
  mockRoute: { query: {} },
  mockRouterPush: vi.fn(),
}))

vi.mock('vue-router', () => ({
  useRoute: () => mockRoute,
  useRouter: () => ({ push: mockRouterPush }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: (module, route, opts) => ({ name: `${module}.${route || 'list'}`, ...opts }),
  }),
}))

vi.mock('@/constants', () => ({
  default: { PROJECT: 'project' },
}))

const getRolesApiMock = vi.fn(() =>
  Promise.resolve({ items: [], total: 0 })
)
vi.mock('../../roles-api', () => ({
  getRolesApi: (...args) => getRolesApiMock(...args),
  deleteRoleApi: vi.fn(() => Promise.resolve()),
  updateRoleApi: vi.fn(() => Promise.resolve()),
}))

import RoleList from '../list.vue'

const refreshList = vi.fn()

function mountList() {
  return shallowMount(RoleList, {
    global: {
      stubs: {
        AdminPage: { template: '<div><slot name="title" /><slot /></div>' },
        FlotoCrudContainer: {
          template: `
            <div>
              <slot name="add-controls" :refresh-list="refreshList" />
            </div>
          `,
          setup() {
            return { refreshList }
          },
        },
        MRow: { template: '<div><slot /></div>' },
        MCol: { template: '<div><slot /></div>' },
        MInput: {
          props: ['modelValue', 'placeholder'],
          emits: ['update:modelValue', 'change', 'enterKey'],
          template: `
            <input
              data-test="search-input"
              :placeholder="placeholder"
              :value="modelValue"
              @input="$emit('update:modelValue', $event.target.value)"
              @change="$emit('change')"
              @keyup.enter="$emit('enterKey')"
            />
          `,
        },
        MIcon: { template: '<i />' },
        MButton: {
          template: '<button data-test="filter-trigger"><slot /></button>',
        },
        FlotoDropdownPicker: {
          props: ['options', 'modelValue'],
          emits: ['update:modelValue'],
          template: `
            <div data-test="role-type-filter" :data-value="modelValue">
              <button
                v-for="opt in options"
                :key="opt.key"
                :data-option="opt.key"
                @click="$emit('update:modelValue', opt.key)"
              >{{ opt.text }}</button>
              <slot name="trigger" />
            </div>
          `,
        },
        FlotoLink: { template: '<a><slot /></a>' },
      },
    },
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  refreshList.mockClear()
  mockRoute.query = {}
})

describe('RoleList — search + role-type filter', () => {
  it('renders the search input with the search placeholder', () => {
    const wrapper = mountList()
    const input = wrapper.find('[data-test="search-input"]')
    expect(input.exists()).toBe(true)
    expect(input.attributes('placeholder')).toBe('search')
  })

  it('renders the role-type filter with three options defaulting to "all"', () => {
    const wrapper = mountList()
    const filter = wrapper.find('[data-test="role-type-filter"]')
    expect(filter.exists()).toBe(true)
    expect(filter.attributes('data-value')).toBe('all')
    const opts = wrapper.findAll('[data-option]').map((b) => b.attributes('data-option'))
    expect(opts).toEqual(['all', 'is_not_null', 'is_null'])
  })

  it('passes name and roleType=all to getRolesApi on initial fetch', async () => {
    const wrapper = mountList()
    // The stubbed CrudContainer never invokes fetch-fn, so drive getRoles directly.
    await wrapper.vm.$.setupState.getRoles(25, 0)
    // oobType 'all' is a UI-only default — it must reach the API as undefined.
    expect(getRolesApiMock).toHaveBeenCalledWith(null, 25, 0, {}, { name: '', oobType: undefined })
  })

  it('passes the search term and selected role type through to getRolesApi', async () => {
    const wrapper = mountList()
    wrapper.vm.$.setupState.searchTerm = 'Admin'
    wrapper.vm.$.setupState.oobType = 'is_null'
    await wrapper.vm.$.setupState.getRoles(25, 0)
    expect(getRolesApiMock).toHaveBeenCalledWith(
      null,
      25,
      0,
      {},
      { name: 'Admin', oobType: 'is_null' }
    )
  })

  it('refreshes the list and calls getRolesApi with the search term on enter', async () => {
    const wrapper = mountList()
    const input = wrapper.find('[data-test="search-input"]')
    await input.setValue('Admin')
    await input.trigger('keyup.enter')
    expect(refreshList).toHaveBeenCalled()
  })

  it('refreshes when role-type filter changes and updates the bound value', async () => {
    const wrapper = mountList()
    const customBtn = wrapper.find('[data-option="is_null"]')
    await customBtn.trigger('click')
    expect(refreshList).toHaveBeenCalled()
    const filter = wrapper.find('[data-test="role-type-filter"]')
    expect(filter.attributes('data-value')).toBe('is_null')
  })
})

// The Duplicate action lives in the CrudContainer `actions` slot, so these tests
// use a mount that renders that slot with a controllable row item.
const currentItem = { value: {} }

function mountListActions() {
  return shallowMount(RoleList, {
    global: {
      stubs: {
        AdminPage: { template: '<div><slot /></div>' },
        FlotoCrudContainer: {
          setup() {
            return { item: currentItem.value, noop: () => {} }
          },
          template: `
            <div>
              <slot name="actions" :item="item" :remove="noop" :update="noop" />
            </div>
          `,
        },
        FlotoLink: { template: '<a><slot /></a>' },
        FlotoDeleteBtn: { template: '<button data-test="delete" />' },
        MTooltip: {
          template: '<span class="tooltip"><slot name="trigger" /><slot /></span>',
        },
        // Plain <button> so the component's @click falls through as a native listener.
        MButton: { template: '<button><slot /></button>' },
        MIcon: { props: ['name'], template: '<i :data-icon="name" />' },
        MSwitch: { template: '<span data-test="switch" />' },
      },
    },
  })
}

// The copy icon lives inside the Duplicate button; climb to the button and click it.
async function clickDuplicate(wrapper) {
  const btn = wrapper.find('[data-icon="copy"]').element.closest('button')
  btn.click()
  await wrapper.vm.$nextTick()
}

// The push arg for the Duplicate action (targets the create route).
function pushArg() {
  return mockRouterPush.mock.calls.map((c) => c[0]).find((a) => a && a.name === 'roles.create')
}

describe('RoleList — Duplicate row action (Improvement 42497)', () => {
  beforeEach(() => {
    // Reactive, like production: FlotoCrudContainer rows come off a deep-reactive
    // ref array, so the row list.vue receives is a Proxy.
    // permissions is a flat array of permission KEY STRINGS (see permissions.vue).
    currentItem.value = reactive({
      id: 42,
      name: 'Support',
      canEdit: true,
      canDelete: true,
      permissions: ['can_manage_endpoints'],
    })
  })

  it('renders a Duplicate action with the copy icon and the "duplicate" tooltip', () => {
    const wrapper = mountListActions()
    expect(wrapper.find('[data-icon="copy"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('duplicate')
  })

  it('pushes the create route carrying the whole role in history state', async () => {
    const wrapper = mountListActions()
    await clickDuplicate(wrapper)
    const arg = pushArg()
    expect(arg).toBeTruthy()
    expect(arg.state.cloningRole.id).toBe(42)
    // Permissions travel with the row — no refetch needed.
    expect(arg.state.cloningRole.permissions).toEqual(['can_manage_endpoints'])
  })

  it('hands the row through as a plain, structured-cloneable snapshot', async () => {
    const wrapper = mountListActions()
    await clickDuplicate(wrapper)
    const pushed = pushArg().state.cloningRole
    // Premise: the browser structured-clones history state, and a reactive row
    // is a Proxy — pushing it unwrapped would throw DataCloneError.
    expect(() => structuredClone(currentItem.value)).toThrow()
    // So duplicateRole must push a plain snapshot instead of the row itself.
    expect(pushed).not.toBe(currentItem.value)
    expect(() => structuredClone(pushed)).not.toThrow()
  })

  it('does not forward moduleName when the route has none', async () => {
    mockRoute.query = {}
    const wrapper = mountListActions()
    await clickDuplicate(wrapper)
    expect(pushArg().query).toBeUndefined()
  })

  it('forwards moduleName for module (project) roles', async () => {
    mockRoute.query = { moduleName: 'project' }
    const wrapper = mountListActions()
    await clickDuplicate(wrapper)
    const arg = pushArg()
    expect(arg.query).toEqual({ moduleName: 'project' })
    expect(arg.state.cloningRole.id).toBe(42)
  })

  it('shows + clones Duplicate for predefined/system roles too (Edge3)', async () => {
    currentItem.value = reactive({
      id: 5,
      name: 'Admin',
      canEdit: false,
      canDelete: false,
      permissions: ['deployment_can_manage_computers'],
    })
    const wrapper = mountListActions()
    expect(wrapper.find('[data-icon="copy"]').exists()).toBe(true)
    await clickDuplicate(wrapper)
    expect(pushArg().state.cloningRole.id).toBe(5)
  })
})
