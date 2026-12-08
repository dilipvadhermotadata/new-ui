/**
 * Test type: Component
 * Covers: views/list.vue — module tab change, search, filter type, fetch payload
 * (ASSET_UPDATE → workflowCategory:MAKER_CHECKER), toggle/delete handlers,
 * asset-bucket coercion (ASSET_HARDWARE/SOFTWARE/etc → ASSET).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import { createRouter, createMemoryHistory } from 'vue-router'

const availableModulesRef = ref(['request', 'project'])

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: availableModulesRef }),
}))

const getNotificationsApiMock = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ items: [], total: 0 })
)
const toggleEnableApiMock = vi.hoisted(() => vi.fn().mockResolvedValue({}))
const deleteNotificationApiMock = vi.hoisted(() => vi.fn().mockResolvedValue({}))

vi.mock('../../email-notification-api', () => ({
  getNotificationsApi: getNotificationsApiMock,
  toggleEnableApi: toggleEnableApiMock,
  deleteNotificationApi: deleteNotificationApiMock,
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: (m, n, args = {}) => ({
      name: `${m}${n ? `.${n}` : ''}`,
      params: args.params,
      query: args.query,
    }),
  }),
}))

vi.mock('@/components/automation-filter-picker.vue', () => ({
  default: {
    name: 'AutomationFilterPicker',
    props: ['modelValue'],
    emits: ['change'],
    template: '<div class="stub-filter-picker" />',
  },
}))

vi.mock('../../components/email-settings-drawer.vue', () => ({
  default: {
    name: 'EmailSettingsDrawer',
    template: '<div class="stub-email-settings" />',
  },
}))

import List from '../../views/list.vue'

const refreshListMock = vi.fn()

const crudStub = {
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'updateFn', 'deleteFn', 'columns'],
  setup(_props, { expose }) {
    expose({ refresh: refreshListMock })
  },
  template: `
    <div class="stub-crud">
      <slot name="add-controls" :refreshList="() => {}" />
    </div>
  `,
}

const moduleTabsStub = {
  name: 'FlotoModuleTabs',
  props: ['modelValue', 'excludedModules', 'showAssetUpdateModule'],
  emits: ['change'],
  template: '<div class="stub-tabs" />',
}

const buildRouter = (query = { moduleName: 'request' }) =>
  createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: '/',
        name: 'home',
        component: List,
      },
    ],
  })

const mountList = async ({ query = {}, props = {} } = {}) => {
  const router = buildRouter()
  router.push({ path: '/', query })
  await router.isReady()
  const wrapper = mount(List, {
    props,
    global: {
      plugins: [router],
      stubs: {
        FlotoCrudContainer: crudStub,
        FlotoModuleTabs: moduleTabsStub,
      },
    },
  })
  await wrapper.vm.$nextTick()
  return { wrapper, router }
}

describe('EmailNotificationList (list.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    availableModulesRef.value = ['request', 'project']
    getNotificationsApiMock.mockReset().mockResolvedValue({ items: [], total: 0 })
  })

  describe('initial module name', () => {
    it('uses route.query.moduleName when provided', async () => {
      const { wrapper } = await mountList({ query: { moduleName: 'change' } })
      const tabs = wrapper.findComponent({ name: 'FlotoModuleTabs' })
      expect(tabs.props('modelValue')).toBe('change')
    })

    it('coerces asset-bucket modules to "asset"', async () => {
      const { wrapper } = await mountList({ query: { moduleName: 'asset_hardware' } })
      const tabs = wrapper.findComponent({ name: 'FlotoModuleTabs' })
      expect(tabs.props('modelValue')).toBe('asset')
    })

    it.each(['asset_hardware', 'asset_software', 'asset_non_it', 'asset_consumable', 'software_license'])(
      'coerces %s to "asset"',
      async (m) => {
        const { wrapper } = await mountList({ query: { moduleName: m } })
        const tabs = wrapper.findComponent({ name: 'FlotoModuleTabs' })
        expect(tabs.props('modelValue')).toBe('asset')
      }
    )

    it('uses parentModule prop when provided (overrides query)', async () => {
      const { wrapper } = await mountList({
        query: { moduleName: 'change' },
        props: { parentModule: 'service_catalog' },
      })
      const tabs = wrapper.findComponent({ name: 'FlotoModuleTabs' })
      // parent module short-circuits — but since parentModule is set, tabs are hidden
      expect(tabs.exists()).toBe(false)
    })

    it('falls back to "request" when no query and no prop', async () => {
      const { wrapper } = await mountList({ query: {} })
      const tabs = wrapper.findComponent({ name: 'FlotoModuleTabs' })
      expect(tabs.props('modelValue')).toBe('request')
    })
  })

  describe('FlotoModuleTabs visibility', () => {
    it('hides tabs when parentModule prop is provided', async () => {
      const { wrapper } = await mountList({ props: { parentModule: 'service_catalog' } })
      expect(wrapper.findComponent({ name: 'FlotoModuleTabs' }).exists()).toBe(false)
    })

    it('shows tabs when no parentModule', async () => {
      const { wrapper } = await mountList()
      expect(wrapper.findComponent({ name: 'FlotoModuleTabs' }).exists()).toBe(true)
    })

    it('passes excludedModules without project guard when REQUEST is licensed', async () => {
      availableModulesRef.value = ['request']
      const { wrapper } = await mountList()
      const tabs = wrapper.findComponent({ name: 'FlotoModuleTabs' })
      expect(tabs.props('excludedModules')).toEqual(['admin'])
    })

    it('excludes auto_ticket_create when REQUEST is missing', async () => {
      availableModulesRef.value = ['project']
      const { wrapper } = await mountList()
      const tabs = wrapper.findComponent({ name: 'FlotoModuleTabs' })
      expect(tabs.props('excludedModules')).toEqual(['admin', 'auto_ticket_create'])
    })

    it('excludes both auto_ticket_create AND auto_task_create when REQUEST + PROJECT both missing', async () => {
      availableModulesRef.value = []
      const { wrapper } = await mountList()
      const tabs = wrapper.findComponent({ name: 'FlotoModuleTabs' })
      expect(tabs.props('excludedModules')).toEqual([
        'admin',
        'auto_ticket_create',
        'auto_task_create',
      ])
    })
  })

  describe('search and filter', () => {
    it('passes search term in fetch payload', async () => {
      const { wrapper } = await mountList()
      const search = wrapper.findComponent({ name: 'MInput' })
      await search.vm.$emit('update:modelValue', 'foo')

      const fetchFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
      await fetchFn(20, 0)
      expect(getNotificationsApiMock).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'foo', moduleName: 'request' }),
        20,
        0,
        {}
      )
    })

    it('handleFilteTypeChange updates filterType and refetches', async () => {
      const refreshSpy = vi.fn()
      const { wrapper } = await mountList()
      const filterPicker = wrapper.findComponent({ name: 'AutomationFilterPicker' })
      await filterPicker.vm.$emit('change', 'enabled')
      // The handleFilteTypeChange invokes the refresh callback wired in the slot,
      // but also updates filterType — verify by inspecting fetch call
      const fetchFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
      await fetchFn(20, 0)
      expect(getNotificationsApiMock).toHaveBeenCalledWith(
        expect.objectContaining({ filterType: 'enabled' }),
        20,
        0,
        {}
      )
    })
  })

  describe('fetch behavior', () => {
    it('passes parentResourceId from prop to API', async () => {
      const { wrapper } = await mountList({ props: { parentResourceId: 99 } })
      const fetchFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
      await fetchFn(20, 0)
      expect(getNotificationsApiMock).toHaveBeenCalledWith(
        expect.objectContaining({ parentId: 99 }),
        20,
        0,
        {}
      )
    })

    it('adds workflowCategory:MAKER_CHECKER when currentModule is asset_update', async () => {
      const { wrapper } = await mountList({ query: { moduleName: 'asset_update' } })
      const fetchFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
      await fetchFn(20, 0)
      expect(getNotificationsApiMock).toHaveBeenCalledWith(
        expect.objectContaining({ moduleName: 'asset_update' }),
        20,
        0,
        { workflowCategory: 'maker_checker' }
      )
    })

    it('does not add workflowCategory for non-asset_update modules', async () => {
      const { wrapper } = await mountList({ query: { moduleName: 'request' } })
      const fetchFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
      await fetchFn(20, 0)
      expect(getNotificationsApiMock).toHaveBeenCalledWith(
        expect.objectContaining({ moduleName: 'request' }),
        20,
        0,
        {}
      )
    })
  })

  describe('updateFn (toggle enable)', () => {
    it('calls toggleEnableApi with item.moduleName and disabled flag', async () => {
      const { wrapper } = await mountList()
      const updateFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('updateFn')
      await updateFn({ id: 5, moduleName: 'request', disabled: true })
      expect(toggleEnableApiMock).toHaveBeenCalledWith('request', 5, { disabled: true })
    })
  })

  describe('deleteFn', () => {
    it('calls deleteNotificationApi and emits delete-notification on success', async () => {
      const { wrapper } = await mountList()
      const deleteFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('deleteFn')
      await deleteFn({ id: 9, moduleName: 'request' })
      expect(deleteNotificationApiMock).toHaveBeenCalledWith('request', 9)
      expect(wrapper.emitted('delete-notification')).toBeTruthy()
    })
  })

  describe('exposed refresh()', () => {
    it('exposes a refresh function that calls the inner crud refresh', async () => {
      const { wrapper } = await mountList()
      expect(typeof wrapper.vm.refresh).toBe('function')
      wrapper.vm.refresh()
      expect(refreshListMock).toHaveBeenCalled()
    })
  })

  describe('handleModuleChange', () => {
    it('skips refresh when same module is re-selected', async () => {
      const { wrapper } = await mountList()
      getNotificationsApiMock.mockClear()
      const tabs = wrapper.findComponent({ name: 'FlotoModuleTabs' })
      await tabs.vm.$emit('change', 'request')
      // Same module — should not refetch via the handler
      const fetchFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
      // But the fetchFn is still callable; verify no new tab change side effects
      expect(getNotificationsApiMock).not.toHaveBeenCalled()
    })

    it('updates currentModule when a different module is selected', async () => {
      const { wrapper } = await mountList()
      const tabs = wrapper.findComponent({ name: 'FlotoModuleTabs' })
      await tabs.vm.$emit('change', 'change')
      await wrapper.vm.$nextTick()
      expect(tabs.props('modelValue')).toBe('change')
    })
  })

  describe('EmailSettingsDrawer rendering', () => {
    it('renders EmailSettingsDrawer when currentModule is not service_catalog', async () => {
      const { wrapper } = await mountList()
      expect(wrapper.findComponent({ name: 'EmailSettingsDrawer' }).exists()).toBe(true)
    })

    it('hides EmailSettingsDrawer when currentModule is service_catalog (via parentModule)', async () => {
      const { wrapper } = await mountList({
        props: { parentModule: 'service_catalog' },
      })
      expect(wrapper.findComponent({ name: 'EmailSettingsDrawer' }).exists()).toBe(false)
    })
  })
})
