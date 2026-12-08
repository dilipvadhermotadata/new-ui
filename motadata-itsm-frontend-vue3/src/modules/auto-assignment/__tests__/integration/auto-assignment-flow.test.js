import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

// ── Router ──
const mockReplace = vi.fn()
const mockRoute = vi.hoisted(() => ({ fullPath: '/admin/auto-assignment' }))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: mockReplace, back: vi.fn() }),
  useRoute: () => mockRoute,
}))

// ── API ──
const apiState = vi.hoisted(() => ({
  getAutoAssignmentApi: vi.fn(),
  updateAutoAssignmentApi: vi.fn(),
}))

vi.mock('../../auto-assignment-api', () => ({
  getAutoAssignmentApi: (...args) => apiState.getAutoAssignmentApi(...args),
  updateAutoAssignmentApi: (...args) => apiState.updateAutoAssignmentApi(...args),
}))

// ── Store / composable dependencies ──
const preferenceState = vi.hoisted(() => ({
  myAllowedModules: ['admin.automation', 'admin'],
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: { value: preferenceState.myAllowedModules },
  }),
}))

const modulesStoreState = vi.hoisted(() => ({ setCurrentModule: vi.fn() }))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    setCurrentModule: modulesStoreState.setCurrentModule,
    getModuleRoute: vi.fn(() => '/admin'),
  }),
}))

vi.mock('@/state/technician', () => ({
  useTechnicianMethods: () => ({ fetchTechnicians: vi.fn().mockResolvedValue(undefined) }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: vi.fn(() => '/admin') }),
}))

vi.mock('@/constants', () => ({
  default: { REQUEST: 'request', PROBLEM: 'problem', CHANGE: 'change', RELEASE: 'release' },
}))

vi.mock('../../components/round-robin-form.vue', () => ({
  default: {
    name: 'RoundRobinForm',
    template: '<div class="rr-stub" />',
    props: ['modelValue'],
    emits: ['update:modelValue'],
  },
}))

vi.mock('../../components/smart-balance-form.vue', () => ({
  default: {
    name: 'SmartBalanceForm',
    template: '<div class="sb-stub" />',
    props: ['modelValue'],
    emits: ['update:modelValue'],
  },
}))

import Main from '../../views/main.vue'
import AutoAssignment from '../../views/auto-assignment.vue'

const commonStubs = {
  AdminPage: { name: 'AdminPage', template: '<div><slot /></div>', props: ['removeScroll'] },
  FlotoFixedView: { template: '<div><slot /></div>' },
  FlotoModuleTabs: {
    name: 'FlotoModuleTabs',
    template: '<div class="tabs-stub" />',
    props: ['modelValue', 'excludedModules', 'availableModules'],
    emits: ['change'],
  },
  FlotoContentLoader: { template: '<div><slot /></div>', props: ['loading'] },
  FlotoForm: {
    name: 'FlotoForm',
    template: '<form @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
    props: ['layout'],
  },
  FlotoFormItem: { template: '<div><slot /></div>', props: ['label', 'id'] },
  FlotoLink: { name: 'FlotoLink', template: '<a><slot /></a>', props: ['to', 'asButton', 'variant'] },
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>', props: ['md', 'lg', 'xxl', 'autoSize'] },
  MDivider: { template: '<hr />' },
  MRadioGroup: {
    name: 'MRadioGroup',
    template: '<div class="radio-group-stub" />',
    props: ['modelValue', 'options'],
    emits: ['update:modelValue'],
  },
  MSwitch: {
    name: 'MSwitch',
    template: '<button class="switch-stub" />',
    props: ['checked', 'size'],
    emits: ['change'],
  },
  MButton: { name: 'MButton', template: '<button type="submit"><slot /></button>', props: ['type'] },
}

const mountMain = () =>
  mount(Main, {
    global: {
      stubs: {
        FlotoModule: { template: '<div><slot /></div>' },
        RouterView: { template: '<div class="router-view-stub" />' },
      },
    },
  })

const mountAssignment = () => mount(AutoAssignment, { global: { stubs: commonStubs } })

describe('auto-assignment — integration flows', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    preferenceState.myAllowedModules = ['admin.automation', 'admin']
    modulesStoreState.setCurrentModule = vi.fn()
    apiState.getAutoAssignmentApi = vi.fn().mockResolvedValue({
      strategy: 'manual',
      onlyLoggedIn: false,
      roundRobin: {},
      smartBalance: {},
    })
    apiState.updateAutoAssignmentApi = vi.fn().mockResolvedValue({
      strategy: 'roundrobin',
      onlyLoggedIn: true,
      roundRobin: { excludedTechnicians: [1, 2] },
      smartBalance: {},
    })
  })

  describe('Permission gate flow', () => {
    it('redirects to 404 when user lacks admin.automation permission', () => {
      preferenceState.myAllowedModules = ['admin']
      mountMain()
      expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
    })

    it('grants access and sets current module when permission exists', async () => {
      mountMain()
      await flushPromises()
      expect(mockReplace).not.toHaveBeenCalled()
      expect(modulesStoreState.setCurrentModule).toHaveBeenCalledWith('auto-assignment')
    })
  })

  describe('Load and configure flow', () => {
    it('fetches settings for the default "request" module on mount', async () => {
      mountAssignment()
      await flushPromises()
      expect(apiState.getAutoAssignmentApi).toHaveBeenCalledWith('request')
    })

    it('populates form with fetched strategy and marks loading done', async () => {
      const wrapper = mountAssignment()
      await flushPromises()
      expect(wrapper.vm.loading).toBe(false)
      expect(wrapper.vm.formData.strategy).toBe('manual')
    })

    it('full configure flow: change strategy → submit → form reflects server response', async () => {
      const wrapper = mountAssignment()
      await flushPromises()

      // User selects roundrobin strategy
      const radioGroup = wrapper.findComponent({ name: 'MRadioGroup' })
      await radioGroup.vm.$emit('update:modelValue', 'roundrobin')
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.formData.strategy).toBe('roundrobin')

      // User submits
      await wrapper.vm.handleSubmit()
      await flushPromises()

      expect(apiState.updateAutoAssignmentApi).toHaveBeenCalledWith(
        'request',
        expect.objectContaining({ strategy: 'roundrobin' })
      )
      // Form reflects server response
      expect(wrapper.vm.formData.strategy).toBe('roundrobin')
      expect(wrapper.vm.formData.onlyLoggedIn).toBe(true)
      expect(wrapper.vm.formData.roundRobin).toEqual({ excludedTechnicians: [1, 2] })
    })
  })

  describe('Module switch flow', () => {
    it('switching tabs fetches settings for the new module', async () => {
      apiState.getAutoAssignmentApi
        .mockResolvedValueOnce({ strategy: 'manual', onlyLoggedIn: false, roundRobin: {}, smartBalance: {} })
        .mockResolvedValueOnce({ strategy: 'smartbalance', onlyLoggedIn: false, roundRobin: {}, smartBalance: {} })

      const wrapper = mountAssignment()
      await flushPromises()
      expect(wrapper.vm.currentModule).toBe('request')

      const tabs = wrapper.findComponent({ name: 'FlotoModuleTabs' })
      await tabs.vm.$emit('change', 'problem')
      await flushPromises()

      expect(wrapper.vm.currentModule).toBe('problem')
      expect(apiState.getAutoAssignmentApi).toHaveBeenCalledTimes(2)
      expect(apiState.getAutoAssignmentApi).toHaveBeenLastCalledWith('problem')
      expect(wrapper.vm.formData.strategy).toBe('smartbalance')
    })

    it('switching to the already-selected module does NOT trigger a re-fetch', async () => {
      const wrapper = mountAssignment()
      await flushPromises()
      apiState.getAutoAssignmentApi.mockClear()

      const tabs = wrapper.findComponent({ name: 'FlotoModuleTabs' })
      await tabs.vm.$emit('change', 'request')
      await flushPromises()

      expect(apiState.getAutoAssignmentApi).not.toHaveBeenCalled()
    })

    it('submit after module switch uses the switched module name', async () => {
      const wrapper = mountAssignment()
      await flushPromises()

      const tabs = wrapper.findComponent({ name: 'FlotoModuleTabs' })
      await tabs.vm.$emit('change', 'change')
      await flushPromises()

      await wrapper.vm.handleSubmit()
      await flushPromises()

      expect(apiState.updateAutoAssignmentApi).toHaveBeenCalledWith('change', expect.any(Object))
    })
  })
})
