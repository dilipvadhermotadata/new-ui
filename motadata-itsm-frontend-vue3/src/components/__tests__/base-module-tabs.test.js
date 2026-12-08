import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: vi.fn((k) => k),
    tc: vi.fn((k) => k),
  }),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: {
      value: ['request', 'problem', 'change', 'release', 'asset', 'cmdb', 'contract', 'purchase', 'project', 'task'],
    },
  }),
}))

vi.mock('@/constants', () => ({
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
    ASSET_FIELD_TRANSITION_HISTORY: 'asset_field_transition_history',
    CI_FIELD_TRANSITION_HISTORY: 'ci_field_transition_history',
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
    USER_SURVEY: 'user_survey',
    AUTO_TICKET_CREATE: 'auto_ticket_create',
    AUTO_TASK_CREATE: 'auto_task_create',
  },
}))

import FlotoModuleTabs from '../_base-module-tabs.vue'

describe('FlotoModuleTabs', () => {
  const MTabStub = {
    name: 'MTab',
    template: '<div class="stub-MTab"><slot /></div>',
    props: ['value'],
    emits: ['change'],
  }

  const MTabPaneStub = {
    name: 'MTabPane',
    template: '<div class="stub-MTabPane"><slot /></div>',
    props: ['tab'],
  }

  const mountComponent = (props = {}) => {
    return shallowMount(FlotoModuleTabs, {
      props: {
        modelValue: 'request',
        ...props,
      },
      global: {
        stubs: {
          MTab: MTabStub,
          MTabPane: MTabPaneStub,
        },
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders MTab component', () => {
    const wrapper = mountComponent()
    expect(wrapper.findComponent(MTabStub).exists()).toBe(true)
  })

  it('passes modelValue to MTab', () => {
    const wrapper = mountComponent({ modelValue: 'problem' })
    const tab = wrapper.findComponent(MTabStub)
    expect(tab.props('value')).toBe('problem')
  })

  it('emits update:modelValue on tab change', async () => {
    const wrapper = mountComponent()
    const tab = wrapper.findComponent(MTabStub)
    await tab.vm.$emit('change', 'change')
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual(['change'])
  })

  it('emits change on tab change', async () => {
    const wrapper = mountComponent()
    const tab = wrapper.findComponent(MTabStub)
    await tab.vm.$emit('change', 'change')
    expect(wrapper.emitted('change')).toBeTruthy()
    expect(wrapper.emitted('change')[0]).toEqual(['change'])
  })

  it('filters modules by license availability', () => {
    const wrapper = mountComponent({
      availableModules: ['request', 'problem', 'change'],
    })
    const tabPanes = wrapper.findAllComponents(MTabPaneStub)
    // Should only show modules that are both in availableModules prop AND in license
    const tabTexts = tabPanes.map((tp) => tp.props('tab'))
    expect(tabTexts).toContain('request')
    expect(tabTexts).toContain('problem')
    expect(tabTexts).toContain('change')
    expect(tabTexts).not.toContain('release')
  })

  it('excludes modules in excludedModules prop', () => {
    const wrapper = mountComponent({
      excludedModules: ['problem'],
      availableModules: ['request', 'problem', 'change'],
    })
    const tabPanes = wrapper.findAllComponents(MTabPaneStub)
    const tabTexts = tabPanes.map((tp) => tp.props('tab'))
    expect(tabTexts).not.toContain('problem')
  })

  it('applies noClick style when noClick is true', () => {
    const wrapper = mountComponent({ noClick: true })
    expect(wrapper.element.style.pointerEvents).toBe('none')
  })

  it('affixed initializes to false', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.affixed).toBe(false)
  })

  it('modules includes request when available in license', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    const moduleNames = state.modules.map((m) => m.moduleName)
    expect(moduleNames).toContain('request')
  })

  it('modules does not include user by default (excluded)', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    const moduleNames = state.modules.map((m) => m.moduleName)
    expect(moduleNames).not.toContain('user')
  })

  it('additionalModules are appended to modules list', () => {
    const extras = [{ moduleName: 'custom', text: 'Custom' }]
    const wrapper = mountComponent({ additionalModules: extras })
    const state = wrapper.vm.$.setupState
    const moduleNames = state.modules.map((m) => m.moduleName)
    expect(moduleNames).toContain('custom')
  })

  it('hasServiceCatalog is false when no service_catalog in availableModules', () => {
    const wrapper = mountComponent({ availableModules: ['request', 'problem'] })
    expect(wrapper.vm.$.setupState.hasServiceCatalog).toBe(false)
  })

  it('hasServiceCatalog is true when service_catalog is in availableModules', () => {
    const wrapper = mountComponent({ availableModules: ['request', 'service_catalog'] })
    expect(wrapper.vm.$.setupState.hasServiceCatalog).toBe(true)
  })

  it('no pointerEvents style when noClick is false', () => {
    const wrapper = mountComponent({ noClick: false })
    expect(wrapper.element.style.pointerEvents).toBe('')
  })
})
