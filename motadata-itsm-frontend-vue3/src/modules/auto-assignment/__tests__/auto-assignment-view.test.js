import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const apiState = vi.hoisted(() => ({
  getAutoAssignmentApi: vi.fn(),
  updateAutoAssignmentApi: vi.fn(),
}))

const modulesState = vi.hoisted(() => ({
  getModuleRoute: vi.fn(() => '/admin'),
}))

vi.mock('../auto-assignment-api', () => ({
  getAutoAssignmentApi: (...args) => apiState.getAutoAssignmentApi(...args),
  updateAutoAssignmentApi: (...args) => apiState.updateAutoAssignmentApi(...args),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: modulesState.getModuleRoute,
  }),
}))

vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
  },
}))

vi.mock('../components/round-robin-form.vue', () => ({
  default: {
    name: 'RoundRobinForm',
    template: '<div class="rr-stub" />',
    props: ['modelValue'],
    emits: ['update:modelValue'],
  },
}))

vi.mock('../components/smart-balance-form.vue', () => ({
  default: {
    name: 'SmartBalanceForm',
    template: '<div class="sb-stub" />',
    props: ['modelValue'],
    emits: ['update:modelValue'],
  },
}))

import AutoAssignment from '../views/auto-assignment.vue'

const mountView = () =>
  mount(AutoAssignment, {
    global: {
      stubs: {
        AdminPage: { name: 'AdminPage', template: '<div class="admin-page-stub"><slot /></div>', props: ['removeScroll'] },
        FlotoFixedView: { name: 'FlotoFixedView', template: '<div class="fixed-view-stub"><slot /></div>' },
        FlotoModuleTabs: {
          name: 'FlotoModuleTabs',
          template: '<div class="tabs-stub" />',
          props: ['modelValue', 'excludedModules', 'availableModules'],
          emits: ['change'],
        },
        FlotoContentLoader: {
          name: 'FlotoContentLoader',
          template: '<div class="loader-stub"><slot /></div>',
          props: ['loading'],
        },
        FlotoForm: {
          name: 'FlotoForm',
          template: '<form @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
          props: ['layout'],
        },
        FlotoFormItem: {
          name: 'FlotoFormItem',
          template: '<div class="form-item-stub"><slot /></div>',
          props: ['label', 'id'],
        },
        FlotoLink: {
          name: 'FlotoLink',
          template: '<a class="flotolink-stub"><slot /></a>',
          props: ['to', 'asButton', 'variant', 'id'],
        },
        MRow: { name: 'MRow', template: '<div><slot /></div>' },
        MCol: { name: 'MCol', template: '<div><slot /></div>', props: ['md', 'lg', 'xxl', 'autoSize'] },
        MDivider: { name: 'MDivider', template: '<hr />' },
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
        MButton: { name: 'MButton', template: '<button><slot /></button>', props: ['type', 'id'] },
      },
    },
  })

describe('auto-assignment views/auto-assignment.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    apiState.getAutoAssignmentApi = vi.fn().mockResolvedValue({
      strategy: 'manual',
      onlyLoggedIn: false,
      roundRobin: {},
      smartBalance: {},
    })
    apiState.updateAutoAssignmentApi = vi.fn().mockResolvedValue({
      strategy: 'roundrobin',
      onlyLoggedIn: true,
      roundRobin: { excludedTechnicians: [9] },
      smartBalance: {},
    })
    modulesState.getModuleRoute = vi.fn(() => '/admin')
  })

  it('renders without errors', () => {
    const wrapper = mountView()
    expect(wrapper.exists()).toBe(true)
  })

  it('passes the four available modules to the tabs', () => {
    const wrapper = mountView()
    const tabs = wrapper.findComponent({ name: 'FlotoModuleTabs' })
    expect(tabs.props('availableModules')).toEqual(['request', 'problem', 'change', 'release'])
  })

  it('immediate watch triggers initial fetch for "request" on mount', async () => {
    mountView()
    await flushPromises()
    expect(apiState.getAutoAssignmentApi).toHaveBeenCalledTimes(1)
    expect(apiState.getAutoAssignmentApi).toHaveBeenCalledWith('request')
  })

  it('clears loading and populates formData after the initial fetch resolves', async () => {
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.vm.loading).toBe(false)
    expect(wrapper.vm.formData.strategy).toBe('manual')
  })

  describe('handleModuleChange', () => {
    it('ignores null/empty values', async () => {
      const wrapper = mountView()
      await flushPromises()
      apiState.getAutoAssignmentApi.mockClear()

      wrapper.vm.handleModuleChange(null)
      wrapper.vm.handleModuleChange('')
      await flushPromises()

      expect(apiState.getAutoAssignmentApi).not.toHaveBeenCalled()
      expect(wrapper.vm.currentModule).toBe('request')
    })

    it('ignores re-selecting the same module', async () => {
      const wrapper = mountView()
      await flushPromises()
      apiState.getAutoAssignmentApi.mockClear()

      wrapper.vm.handleModuleChange('request')
      await flushPromises()

      expect(apiState.getAutoAssignmentApi).not.toHaveBeenCalled()
    })

    it('updates currentModule and refetches when changed', async () => {
      const wrapper = mountView()
      await flushPromises()
      apiState.getAutoAssignmentApi.mockClear()

      wrapper.vm.handleModuleChange('problem')
      await flushPromises()

      expect(wrapper.vm.currentModule).toBe('problem')
      expect(apiState.getAutoAssignmentApi).toHaveBeenCalledWith('problem')
    })
  })

  describe('strategy-conditional rendering', () => {
    it('hides RoundRobinForm and SmartBalanceForm when strategy is manual', async () => {
      const wrapper = mountView()
      await flushPromises()
      expect(wrapper.find('.rr-stub').exists()).toBe(false)
      expect(wrapper.find('.sb-stub').exists()).toBe(false)
      expect(wrapper.find('.switch-stub').exists()).toBe(false)
    })

    it('shows RoundRobinForm and the onlyLoggedIn switch when strategy is roundrobin', async () => {
      apiState.getAutoAssignmentApi = vi.fn().mockResolvedValue({
        strategy: 'roundrobin',
        onlyLoggedIn: false,
        roundRobin: {},
        smartBalance: {},
      })
      const wrapper = mountView()
      await flushPromises()
      expect(wrapper.find('.rr-stub').exists()).toBe(true)
      expect(wrapper.find('.sb-stub').exists()).toBe(false)
      expect(wrapper.find('.switch-stub').exists()).toBe(true)
    })

    it('shows SmartBalanceForm and the onlyLoggedIn switch when strategy is smartbalance', async () => {
      apiState.getAutoAssignmentApi = vi.fn().mockResolvedValue({
        strategy: 'smartbalance',
        onlyLoggedIn: true,
        roundRobin: {},
        smartBalance: {},
      })
      const wrapper = mountView()
      await flushPromises()
      expect(wrapper.find('.sb-stub').exists()).toBe(true)
      expect(wrapper.find('.rr-stub').exists()).toBe(false)
      expect(wrapper.find('.switch-stub').exists()).toBe(true)
    })
  })

  describe('handleSubmit', () => {
    it('calls updateAutoAssignmentApi with currentModule and current formData', async () => {
      const wrapper = mountView()
      await flushPromises()
      wrapper.vm.formData.strategy = 'roundrobin'

      await wrapper.vm.handleSubmit()
      await flushPromises()

      expect(apiState.updateAutoAssignmentApi).toHaveBeenCalledTimes(1)
      const [moduleArg, payload] = apiState.updateAutoAssignmentApi.mock.calls[0]
      expect(moduleArg).toBe('request')
      expect(payload.strategy).toBe('roundrobin')
    })

    it('replaces formData with the response from the update', async () => {
      const wrapper = mountView()
      await flushPromises()

      await wrapper.vm.handleSubmit()
      await flushPromises()

      expect(wrapper.vm.formData.strategy).toBe('roundrobin')
      expect(wrapper.vm.formData.onlyLoggedIn).toBe(true)
      expect(wrapper.vm.formData.roundRobin).toEqual({ excludedTechnicians: [9] })
    })
  })

  describe('cancel link', () => {
    it('uses the admin route resolved via getModuleRoute', async () => {
      modulesState.getModuleRoute = vi.fn(() => '/custom-admin')
      const wrapper = mountView()
      await flushPromises()

      const link = wrapper.findComponent({ name: 'FlotoLink' })
      expect(modulesState.getModuleRoute).toHaveBeenCalledWith('admin')
      expect(link.props('to')).toBe('/custom-admin')
    })
  })

  describe('template event handlers', () => {
    it('tabs @change event calls handleModuleChange and triggers refetch', async () => {
      const wrapper = mountView()
      await flushPromises()
      apiState.getAutoAssignmentApi.mockClear()

      const tabs = wrapper.findComponent({ name: 'FlotoModuleTabs' })
      await tabs.vm.$emit('change', 'problem')
      await flushPromises()

      expect(wrapper.vm.currentModule).toBe('problem')
      expect(apiState.getAutoAssignmentApi).toHaveBeenCalledWith('problem')
    })

    it('RoundRobinForm update:modelValue updates formData.roundRobin', async () => {
      apiState.getAutoAssignmentApi = vi.fn().mockResolvedValue({
        strategy: 'roundrobin',
        onlyLoggedIn: false,
        roundRobin: { excludedTechnicians: [] },
        smartBalance: {},
      })
      const wrapper = mountView()
      await flushPromises()

      const rrForm = wrapper.findComponent({ name: 'RoundRobinForm' })
      await rrForm.vm.$emit('update:modelValue', { excludedTechnicians: [5, 6] })
      await wrapper.vm.$nextTick()

      expect(wrapper.vm.formData.roundRobin).toEqual({ excludedTechnicians: [5, 6] })
    })

    it('SmartBalanceForm update:modelValue updates formData.smartBalance', async () => {
      apiState.getAutoAssignmentApi = vi.fn().mockResolvedValue({
        strategy: 'smartbalance',
        onlyLoggedIn: false,
        roundRobin: {},
        smartBalance: { excludedTechnicians: [] },
      })
      const wrapper = mountView()
      await flushPromises()

      const sbForm = wrapper.findComponent({ name: 'SmartBalanceForm' })
      await sbForm.vm.$emit('update:modelValue', { excludedTechnicians: [7] })
      await wrapper.vm.$nextTick()

      expect(wrapper.vm.formData.smartBalance).toEqual({ excludedTechnicians: [7] })
    })

    it('MSwitch @change updates formData.onlyLoggedIn', async () => {
      apiState.getAutoAssignmentApi = vi.fn().mockResolvedValue({
        strategy: 'roundrobin',
        onlyLoggedIn: false,
        roundRobin: {},
        smartBalance: {},
      })
      const wrapper = mountView()
      await flushPromises()

      const mSwitch = wrapper.findComponent({ name: 'MSwitch' })
      await mSwitch.vm.$emit('change', true)
      await wrapper.vm.$nextTick()

      expect(wrapper.vm.formData.onlyLoggedIn).toBe(true)
    })

    it('MRadioGroup update:modelValue updates formData.strategy', async () => {
      const wrapper = mountView()
      await flushPromises()

      const radioGroup = wrapper.findComponent({ name: 'MRadioGroup' })
      await radioGroup.vm.$emit('update:modelValue', 'roundrobin')
      await wrapper.vm.$nextTick()

      expect(wrapper.vm.formData.strategy).toBe('roundrobin')
    })
  })
})
