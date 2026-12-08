import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: vi.fn((k) => k), tc: vi.fn((k) => k) }),
}))

const DEFAULT_LICENSED_MODULES = ['request', 'problem', 'change', 'release', 'asset', 'cmdb']
const licensedModules = vi.hoisted(() => ({ value: [] }))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: licensedModules,
  }),
  useLicenseMethods: () => ({
    fetchLicense: vi.fn().mockResolvedValue({}),
    updateLicense: vi.fn(),
  }),
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    ASSET: 'asset',
    ASSET_UPDATE: 'asset_update',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    CMDB: 'cmdb',
    ASSET_MOVEMENT: 'asset_movement',
    CONTRACT: 'contract',
    PURCHASE: 'purchase',
    PATCH: 'patch',
    DEPLOYMENT: 'deployment',
    REMOTE_DEPLOYMENT: 'remote_deployment',
    VULN: 'vuln',
    KNOWLEDGE: 'knowledge',
    TASK: 'task',
    SOFTWARE_LICENSE: 'software_license',
    AGENT: 'agent',
    USER: 'user',
    USER_LEAVE: 'user_leave',
    PROJECT: 'project',
    ADMIN: 'admin',
    SERVICE_CATALOG: 'service_catalog',
    ASSET_FIELD_TRANSITION_HISTORY: 'asset_field_transition_history',
    CI_FIELD_TRANSITION_HISTORY: 'ci_field_transition_history',
    USER_SURVEY: 'user_survey',
    AUTO_TICKET_CREATE: 'auto_ticket_create',
    AUTO_TASK_CREATE: 'auto_task_create',
  },
}))

import FlotoModuleSelector from '../_base-module-selector.vue'

describe('FlotoModuleSelector', () => {
  beforeEach(() => {
    licensedModules.value = [...DEFAULT_LICENSED_MODULES]
  })

  const MRadioGroupStub = {
    name: 'MRadioGroup',
    template: '<div class="stub-MRadioGroup"><slot /></div>',
    props: ['modelValue', 'options', 'disabled', 'asButton'],
    emits: ['change', 'update:modelValue'],
  }

  const mountComponent = (props = {}, options = {}) => {
    return shallowMount(FlotoModuleSelector, {
      props: {
        modelValue: 'request',
        ...props,
      },
      global: {
        stubs: {
          MRadioGroup: MRadioGroupStub,
          ...(options.stubs || {}),
        },
      },
      ...options,
    })
  }

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders MRadioGroup when asDropdown is false (default)', () => {
    const wrapper = mountComponent()
    expect(wrapper.findComponent(MRadioGroupStub).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'FlotoDropdownPicker' }).exists()).toBe(false)
  })

  it('renders FlotoDropdownPicker when asDropdown is true', () => {
    const wrapper = mountComponent({ asDropdown: true })
    expect(wrapper.findComponent({ name: 'FlotoDropdownPicker' }).exists()).toBe(true)
    expect(wrapper.findComponent(MRadioGroupStub).exists()).toBe(false)
  })

  it('passes disabled prop', () => {
    const wrapper = mountComponent({ disabled: true })
    const radioGroup = wrapper.findComponent(MRadioGroupStub)
    expect(radioGroup.exists()).toBe(true)
    expect(radioGroup.props('disabled')).toBe(true)
  })

  it('emits update:model-value on changeModule when confirm is false', async () => {
    const wrapper = mountComponent({ confirm: false })
    const radioGroup = wrapper.findComponent(MRadioGroupStub)
    await radioGroup.vm.$emit('change', 'problem')
    expect(wrapper.emitted('update:model-value')).toBeTruthy()
    expect(wrapper.emitted('update:model-value')[0]).toEqual(['problem'])
  })

  it('shows confirm modal when confirm prop is true', async () => {
    const wrapper = mountComponent({ confirm: true })
    const radioGroup = wrapper.findComponent(MRadioGroupStub)
    await radioGroup.vm.$emit('change', 'problem')
    const confirmModal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
    expect(confirmModal.exists()).toBe(true)
    expect(confirmModal.attributes('open')).toBeDefined()
  })

  it('uses custom options when options prop provided', () => {
    const customOptions = [
      { text: 'Custom A', value: 'a', key: 'a' },
      { text: 'Custom B', value: 'b', key: 'b' },
    ]
    const wrapper = mountComponent({ options: customOptions })
    const radioGroup = wrapper.findComponent(MRadioGroupStub)
    expect(radioGroup.props('options')).toEqual(customOptions)
  })

  it('showConfirmModuleChangeModal initializes to false', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.showConfirmModuleChangeModal).toBe(false)
  })

  it('cancelChangeModule resets currentModule to modelValue', async () => {
    const wrapper = mountComponent({ modelValue: 'request', confirm: true })
    const state = wrapper.vm.$.setupState
    state.currentModule = 'problem'
    state.showConfirmModuleChangeModal = true
    state.cancelChangeModule()
    expect(state.currentModule).toBe('request')
    expect(state.showConfirmModuleChangeModal).toBe(false)
  })

  it('changeModule emits update:model-value with currentModule when no arg passed', async () => {
    const wrapper = mountComponent({ confirm: false })
    const state = wrapper.vm.$.setupState
    state.currentModule = 'change'
    state.changeModule()
    expect(wrapper.emitted('update:model-value')).toBeTruthy()
    expect(wrapper.emitted('update:model-value')[0]).toEqual(['change'])
  })

  it('moduleOptions includes request from license', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    const keys = state.moduleOptions.map((o) => o.key)
    expect(keys).toContain('request')
  })

  it('selectedModule returns matching option', () => {
    const wrapper = mountComponent({ modelValue: 'request' })
    const state = wrapper.vm.$.setupState
    expect(state.selectedModule).toBeDefined()
    expect(state.selectedModule.key).toBe('request')
  })

  it('showAllOption adds all option to moduleOptions', () => {
    const wrapper = mountComponent({ showAllOption: true })
    const state = wrapper.vm.$.setupState
    const keys = state.moduleOptions.map((o) => o.key)
    expect(keys).toContain('all')
  })

  it('additionalModules are appended to moduleOptions', () => {
    const extra = [{ text: 'Extra', value: 'extra', key: 'extra' }]
    const wrapper = mountComponent({ additionalModules: extra })
    const state = wrapper.vm.$.setupState
    const keys = state.moduleOptions.map((o) => o.key)
    expect(keys).toContain('extra')
  })

  it('watches modelValue changes and updates currentModule', async () => {
    const wrapper = mountComponent({ modelValue: 'request' })
    await wrapper.setProps({ modelValue: 'problem' })
    expect(wrapper.vm.$.setupState.currentModule).toBe('problem')
  })

  it('currentModule initializes from modelValue prop', () => {
    const wrapper = mountComponent({ modelValue: 'change' })
    expect(wrapper.vm.$.setupState.currentModule).toBe('change')
  })

  it('moduleOptions includes problem when available in license', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    const keys = state.moduleOptions.map((o) => o.key)
    expect(keys).toContain('problem')
  })

  it('includes agent when only the patch license is applied', () => {
    licensedModules.value = ['patch']
    const wrapper = mountComponent({ availableModules: ['patch', 'agent'] })
    const keys = wrapper.vm.$.setupState.moduleOptions.map((o) => o.key)
    expect(keys).toEqual(['patch', 'agent'])
  })

  it('excludes agent when none of asset/cmdb/deployment/patch is licensed', () => {
    licensedModules.value = ['request']
    const wrapper = mountComponent({ availableModules: ['request', 'agent'] })
    const keys = wrapper.vm.$.setupState.moduleOptions.map((o) => o.key)
    expect(keys).not.toContain('agent')
  })
})
