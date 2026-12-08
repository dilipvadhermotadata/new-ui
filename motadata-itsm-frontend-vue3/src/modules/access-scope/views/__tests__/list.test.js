import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const {
  getAccessScopesApi,
  setAccessScopeEnabledApi,
  setAccessScopeDefaultApi,
  deleteAccessScopeApi,
  getModuleRoute,
  crudRefresh,
  refreshList,
} = vi.hoisted(() => ({
  getAccessScopesApi: vi.fn(),
  setAccessScopeEnabledApi: vi.fn(),
  setAccessScopeDefaultApi: vi.fn(),
  deleteAccessScopeApi: vi.fn(),
  getModuleRoute: vi.fn((_, action, opts) => ({ name: action || 'list', ...(opts || {}) })),
  crudRefresh: vi.fn(),
  refreshList: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, p) => (p ? `${k}:${JSON.stringify(p)}` : k),
    tc: (k, count) => (count === undefined ? k : `${k}#${count}`),
  }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute }),
}))

vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))

vi.mock('../../access-scope-api.js', () => ({
  getAccessScopesApi,
  setAccessScopeEnabledApi,
  setAccessScopeDefaultApi,
  deleteAccessScopeApi,
}))

import List from '../list.vue'

// The global stub offers neither refresh() nor the add-controls slot the toolbar lives in.
const FlotoCrudContainerStub = {
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'deleteFn', 'columns', 'asTable', 'prependNewItem'],
  // Renders the toolbar slot plus one row's action cell, which is where the per-scope
  // duplicate/edit/delete controls live.
  template:
    '<div class="stub-crud"><slot name="add-controls" v-bind="{ refreshList }" />' +
    '<slot name="actions" v-bind="{ item: row, remove }" /></div>',
  setup(_, { expose }) {
    expose({ refresh: crudRefresh })
    return { refreshList, remove: vi.fn(), row: { id: 7, name: 'Ops', canDelete: true } }
  },
}

// AdminPage's global stub renders no slot, so nothing inside the page would mount.
const AdminPageStub = { name: 'AdminPage', template: '<div class="stub-AdminPage"><slot /></div>' }

const mountList = () =>
  mount(List, {
    global: { stubs: { AdminPage: AdminPageStub, FlotoCrudContainer: FlotoCrudContainerStub } },
  })

const state = (wrapper) => wrapper.vm.$.setupState
const scope = (overrides = {}) => ({
  id: 7,
  name: 'Ops',
  coveredModules: ['request'],
  technicianCount: 0,
  groupCount: 0,
  ...overrides,
})

describe('views/list.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getAccessScopesApi.mockResolvedValue({ items: [], total: 0 })
    setAccessScopeEnabledApi.mockResolvedValue({})
    setAccessScopeDefaultApi.mockResolvedValue({})
    deleteAccessScopeApi.mockResolvedValue({})
  })

  it('renders without errors', () => {
    expect(mountList().exists()).toBe(true)
  })

  describe('table columns', () => {
    it('exposes the eight scope columns in order', () => {
      expect(state(mountList()).tableColumns.map((c) => c.key)).toEqual([
        'name',
        'description',
        'modulesCovered',
        'heldBy',
        'defaultScope',
        'enabled',
        'createdTime',
        'actions',
      ])
    })

    it('hands the columns to the crud container', () => {
      const wrapper = mountList()

      expect(wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('columns')).toHaveLength(8)
    })

    // A scope covers many modules now, so there is no per-module tab or column.
    it('offers no module tab column', () => {
      expect(state(mountList()).tableColumns.map((c) => c.key)).not.toContain('moduleName')
    })
  })

  describe('filtering', () => {
    it('offers all, enabled and disabled', () => {
      expect(state(mountList()).filterOptions.map((o) => o.key)).toEqual([
        'all',
        'enabled',
        'disabled',
      ])
    })

    it('starts unfiltered', () => {
      expect(state(mountList()).filterType).toBeUndefined()
    })

    it('treats "all" as no filter and refreshes', () => {
      const wrapper = mountList()
      const refresh = vi.fn()

      state(wrapper).handleFilterChange('all', refresh)

      expect(state(wrapper).filterType).toBeUndefined()
      expect(refresh).toHaveBeenCalled()
    })

    it.each(['enabled', 'disabled'])('keeps %s as the active filter', (key) => {
      const wrapper = mountList()

      state(wrapper).handleFilterChange(key, vi.fn())

      expect(state(wrapper).filterType).toBe(key)
    })
  })

  describe('fetchAccessScopes', () => {
    it('passes limit and offset straight through', async () => {
      const wrapper = mountList()

      await state(wrapper).fetchAccessScopes(25, 50)

      expect(getAccessScopesApi).toHaveBeenCalledWith(
        { name: undefined, filterType: undefined },
        25,
        50
      )
    })

    it('sends the search term once there is one', async () => {
      const wrapper = mountList()
      state(wrapper).searchTerm = 'ops'

      await state(wrapper).fetchAccessScopes(10, 0)

      expect(getAccessScopesApi).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'ops' }),
        10,
        0
      )
    })

    // Enter searches; an emptied box has no Enter to wait for.
    it('reloads the list once the search box is cleared, not while typing', async () => {
      const wrapper = mountList()
      state(wrapper).searchTerm = 'ops'
      await wrapper.vm.$nextTick()
      expect(crudRefresh).not.toHaveBeenCalled()

      state(wrapper).searchTerm = ''
      await wrapper.vm.$nextTick()
      expect(crudRefresh).toHaveBeenCalledTimes(1)
    })

    it('sends an empty search as undefined, not as an empty string', async () => {
      const wrapper = mountList()
      state(wrapper).searchTerm = ''

      await state(wrapper).fetchAccessScopes(10, 0)

      expect(getAccessScopesApi).toHaveBeenCalledWith(
        expect.objectContaining({ name: undefined }),
        10,
        0
      )
    })

    it('sends the active filter', async () => {
      const wrapper = mountList()
      state(wrapper).handleFilterChange('disabled', vi.fn())

      await state(wrapper).fetchAccessScopes(10, 0)

      expect(getAccessScopesApi).toHaveBeenCalledWith(
        expect.objectContaining({ filterType: 'disabled' }),
        10,
        0
      )
    })
  })

  describe('coveredModuleNames', () => {
    it('translates each module key and joins them', () => {
      const wrapper = mountList()

      expect(
        state(wrapper).coveredModuleNames(scope({ coveredModules: ['request', 'cmdb'] }))
      ).toBe('request, cmdb')
    })

    it('returns an empty string when the scope covers nothing', () => {
      expect(state(mountList()).coveredModuleNames(scope({ coveredModules: [] }))).toBe('')
    })
  })

  // One key per count ("{count} Technician | {count} Technicians"), so a translation can place
  // the number where its language wants it.
  describe('heldByText', () => {
    it('reports both halves when both hold something', () => {
      expect(state(mountList()).heldByText(scope({ technicianCount: 2, groupCount: 3 }))).toBe(
        'technician_count#2, technician_group_count#3'
      )
    })

    // "0 Technician Group" is noise in a column read at a glance.
    it('omits the half that holds nothing', () => {
      const wrapper = mountList()

      expect(state(wrapper).heldByText(scope({ technicianCount: 2 }))).toBe('technician_count#2')
      expect(state(wrapper).heldByText(scope({ groupCount: 3 }))).toBe('technician_group_count#3')
    })

    it('falls back to a dash when nobody holds the scope', () => {
      expect(state(mountList()).heldByText(scope())).toBe('---')
    })
  })

  // Same as Roles: the default is moved by switching another scope on, never switched off.
  describe('default column', () => {
    const MTooltipStub = {
      name: 'MTooltip',
      props: ['disabled'],
      template: '<div><slot name="trigger" /><span class="tip"><slot /></span></div>',
    }
    const MSwitchStub = {
      name: 'MSwitch',
      props: ['checked', 'disabled'],
      emits: ['change'],
      template: '<div />',
    }
    const mountDefaultCell = (row) =>
      mount(List, {
        global: {
          stubs: {
            AdminPage: AdminPageStub,
            MTooltip: MTooltipStub,
            MSwitch: MSwitchStub,
            FlotoCrudContainer: {
              name: 'FlotoCrudContainer',
              setup(_, { expose }) {
                expose({ refresh: crudRefresh })
                return { row }
              },
              template: '<div><slot name="defaultScope" v-bind="{ item: row }" /></div>',
            },
          },
        },
      })

    it('locks the current default and hides its tooltip', () => {
      const wrapper = mountDefaultCell(scope({ defaultScope: true }))

      expect(wrapper.findComponent(MSwitchStub).props()).toMatchObject({
        checked: true,
        disabled: true,
      })
      expect(wrapper.findComponent(MTooltipStub).props('disabled')).toBe(true)
    })

    it('offers "Set As Default" on another scope and moves the default on click', async () => {
      const wrapper = mountDefaultCell(scope({ defaultScope: false }))
      const toggle = wrapper.findComponent(MSwitchStub)

      expect(toggle.props('disabled')).toBe(false)
      expect(wrapper.findComponent(MTooltipStub).props('disabled')).toBe(false)
      expect(wrapper.find('.tip').text()).toBe('set_as_default')

      toggle.vm.$emit('change', true)
      await flushPromises()

      expect(setAccessScopeDefaultApi).toHaveBeenCalledWith(7, true)
      expect(crudRefresh).toHaveBeenCalled()
    })
  })

  describe('toggles', () => {
    it('enables a scope and refreshes the list', async () => {
      const wrapper = mountList()

      state(wrapper).toggleEnabled(scope(), true)
      await flushPromises()

      expect(setAccessScopeEnabledApi).toHaveBeenCalledWith(7, true)
      expect(crudRefresh).toHaveBeenCalled()
    })

    it('disables a scope', async () => {
      const wrapper = mountList()

      state(wrapper).toggleEnabled(scope(), false)
      await flushPromises()

      expect(setAccessScopeEnabledApi).toHaveBeenCalledWith(7, false)
    })

    it('marks a scope default and refreshes the list', async () => {
      const wrapper = mountList()

      state(wrapper).setDefault(scope())
      await flushPromises()

      expect(setAccessScopeDefaultApi).toHaveBeenCalledWith(7, true)
      expect(crudRefresh).toHaveBeenCalled()
    })

    // The server refuses to disable a scope technicians still hold, so a failed toggle must
    // leave the row alone rather than refreshing to a half-applied state.
    it('does not refresh when the server refuses', async () => {
      const swallow = () => {}
      process.on('unhandledRejection', swallow)
      try {
        const wrapper = mountList()
        setAccessScopeEnabledApi.mockRejectedValueOnce(new Error('in use'))

        state(wrapper).toggleEnabled(scope(), false)
        await flushPromises()

        expect(crudRefresh).not.toHaveBeenCalled()
      } finally {
        process.off('unhandledRejection', swallow)
      }
    })
  })

  describe('deleteAccessScope', () => {
    it('deletes by id', async () => {
      const wrapper = mountList()

      await state(wrapper).deleteAccessScope(scope())

      expect(deleteAccessScopeApi).toHaveBeenCalledWith(7)
    })

    it('is wired to the crud container, which owns the confirm and the reload', () => {
      const wrapper = mountList()

      expect(typeof wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('deleteFn')).toBe(
        'function'
      )
    })
  })

  describe('routes', () => {
    it('builds the edit route from the scope id', () => {
      expect(state(mountList()).editRoute(scope())).toMatchObject({
        name: 'edit',
        params: { id: 7 },
      })
      expect(getModuleRoute).toHaveBeenCalledWith('access-scope', 'edit', {
        params: { id: 7 },
      })
    })

    it('passes the clone id through router state, not the URL', () => {
      mountList()

      expect(getModuleRoute).toHaveBeenCalledWith('access-scope', 'create', {
        state: { cloningId: 7 },
      })
    })
  })
})
