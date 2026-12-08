/**
 * Integration: SMS Notification Management Flow
 * Covers: the full SMS notification management journey —
 * initial module fetch → module tab switch → filter change → enable toggle.
 * Uses mocked vue-router (faster/simpler than real router) + mocked API layer.
 * Complements the component tests by verifying the API call SEQUENCE across steps.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'

// ── 1. Mock vue-router ──
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))

// ── 2. Mock composables ──
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: (m, n, args = {}) => ({
      name: n ? `${m}.${n}` : m,
      ...(args.params ? { params: args.params } : {}),
    }),
  }),
}))

// ── 3. Mock API layer ──
const mockGetNotificationsApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
const mockToggleEnableApi = vi.fn().mockResolvedValue({})

vi.mock('../../event-notifications-api', () => ({
  getNotificationsApi: (...args) => mockGetNotificationsApi(...args),
  toggleEnableApi: (...args) => mockToggleEnableApi(...args),
}))

vi.mock('@/components/automation-filter-picker.vue', () => ({
  default: {
    name: 'AutomationFilterPicker',
    props: ['modelValue'],
    emits: ['change'],
    template: '<div class="stub-filter-picker" />',
  },
}))

// ── 4. Import after mocks ──
import SmsNotificationList from '../../components/sms-notification-list.vue'

const crudStub = {
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'updateFn', 'columns'],
  template: `<div class="stub-crud"><slot name="add-controls" :refreshList="() => {}" /></div>`,
}

const moduleTabsStub = {
  name: 'FlotoModuleTabs',
  props: ['modelValue', 'availableModules'],
  emits: ['change'],
  template: '<div class="stub-tabs" />',
}

describe('Integration: SMS Notification Management Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetNotificationsApi.mockResolvedValue({ items: [], total: 0 })
    mockToggleEnableApi.mockResolvedValue({})
  })

  const mountList = () =>
    mount(SmsNotificationList, {
      global: {
        stubs: { FlotoCrudContainer: crudStub, FlotoModuleTabs: moduleTabsStub },
      },
    })

  // ── Step 1: Component mounts ──
  describe('Step 1 — initial mount', () => {
    it('renders FlotoCrudContainer with fetchFn and updateFn', () => {
      const wrapper = mountList()
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      expect(typeof crud.props('fetchFn')).toBe('function')
      expect(typeof crud.props('updateFn')).toBe('function')
    })

    it('provides four SMS modules to FlotoModuleTabs', () => {
      const wrapper = mountList()
      const tabs = wrapper.findComponent({ name: 'FlotoModuleTabs' })
      expect(tabs.props('availableModules')).toEqual(['request', 'problem', 'change', 'release'])
    })

    it('exposes three table columns: name, enabled, actions', () => {
      const wrapper = mountList()
      const cols = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('columns')
      expect(cols.map((c) => c.key)).toEqual(['name', 'enabled', 'actions'])
    })
  })

  // ── Step 2: Fetch with default request module ──
  describe('Step 2 — initial fetch payload', () => {
    it('getNotifications uses default module "request" with empty search and null filter', async () => {
      const wrapper = mountList()
      const fetchFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
      await fetchFn(20, 0)
      expect(mockGetNotificationsApi).toHaveBeenCalledWith(
        { moduleName: 'request', name: '', filterType: null },
        20,
        0
      )
    })
  })

  // ── Step 3: Module tab switch ──
  describe('Step 3 — module tab switch', () => {
    it('switching to "problem" updates fetch payload module', async () => {
      const wrapper = mountList()
      await wrapper.findComponent({ name: 'FlotoModuleTabs' }).vm.$emit('change', 'problem')
      await nextTick()
      await wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')(20, 0)
      expect(mockGetNotificationsApi).toHaveBeenCalledWith(
        expect.objectContaining({ moduleName: 'problem' }),
        20,
        0
      )
    })

    it('re-selecting the same module keeps currentModule unchanged', async () => {
      const wrapper = mountList()
      await wrapper.findComponent({ name: 'FlotoModuleTabs' }).vm.$emit('change', 'request')
      await nextTick()
      expect(wrapper.findComponent({ name: 'FlotoModuleTabs' }).props('modelValue')).toBe('request')
    })
  })

  // ── Step 4: Filter change ──
  describe('Step 4 — filter change', () => {
    it('applying "enabled" filter is included in next fetch payload', async () => {
      const wrapper = mountList()
      await wrapper.findComponent({ name: 'AutomationFilterPicker' }).vm.$emit('change', 'enabled')
      await nextTick()
      await wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')(20, 0)
      expect(mockGetNotificationsApi).toHaveBeenCalledWith(
        expect.objectContaining({ filterType: 'enabled' }),
        20,
        0
      )
    })

    it('applying "disabled" filter is included in next fetch payload', async () => {
      const wrapper = mountList()
      await wrapper.findComponent({ name: 'AutomationFilterPicker' }).vm.$emit('change', 'disabled')
      await nextTick()
      await wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')(20, 0)
      expect(mockGetNotificationsApi).toHaveBeenCalledWith(
        expect.objectContaining({ filterType: 'disabled' }),
        20,
        0
      )
    })
  })

  // ── Step 5: Toggle enable ──
  describe('Step 5 — toggle enable', () => {
    it('updateFn calls toggleEnableApi with moduleName, id, and disabled flag', async () => {
      const wrapper = mountList()
      await wrapper
        .findComponent({ name: 'FlotoCrudContainer' })
        .props('updateFn')({ id: 7, moduleName: 'change', disabled: false })
      expect(mockToggleEnableApi).toHaveBeenCalledWith('change', 7, { disabled: false })
    })

    it('toggle returns the API response for optimistic list update', async () => {
      mockToggleEnableApi.mockResolvedValueOnce({ id: 7, moduleName: 'change', enabled: true })
      const wrapper = mountList()
      const result = await wrapper
        .findComponent({ name: 'FlotoCrudContainer' })
        .props('updateFn')({ id: 7, moduleName: 'change', disabled: false })
      expect(result).toMatchObject({ id: 7, enabled: true })
    })
  })

  // ── Full journey ──
  describe('Full journey: mount → switch module → filter → toggle', () => {
    it('completes the full management cycle with correct API call sequence', async () => {
      const wrapper = mountList()
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      const fetchFn = crud.props('fetchFn')
      const updateFn = crud.props('updateFn')

      // 1. Initial fetch (request module)
      await fetchFn(10, 0)
      expect(mockGetNotificationsApi).toHaveBeenNthCalledWith(
        1,
        { moduleName: 'request', name: '', filterType: null },
        10,
        0
      )

      // 2. Switch to "release" module
      await wrapper.findComponent({ name: 'FlotoModuleTabs' }).vm.$emit('change', 'release')
      await nextTick()
      await fetchFn(10, 0)
      expect(mockGetNotificationsApi).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({ moduleName: 'release' }),
        10,
        0
      )

      // 3. Apply enabled filter
      await wrapper.findComponent({ name: 'AutomationFilterPicker' }).vm.$emit('change', 'enabled')
      await nextTick()
      await fetchFn(10, 0)
      expect(mockGetNotificationsApi).toHaveBeenNthCalledWith(
        3,
        expect.objectContaining({ moduleName: 'release', filterType: 'enabled' }),
        10,
        0
      )

      // 4. Toggle item in the "release" module
      await updateFn({ id: 2, moduleName: 'release', disabled: true })
      expect(mockToggleEnableApi).toHaveBeenCalledWith('release', 2, { disabled: true })
    })
  })
})
