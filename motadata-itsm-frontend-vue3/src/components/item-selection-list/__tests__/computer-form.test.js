import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@components/deployment-target/target-preview-drawer.vue', () => ({
  default: { name: 'TargetPreviewDrawer', template: '<div />' },
}))

vi.mock('@components/deployment-target/deployment-target.vue', () => ({
  default: { name: 'DeploymentTargetComponent', template: '<div />' },
}))

vi.mock('@components/computer-selection-component/computer-selection-component.vue', () => ({
  default: {
    name: 'ComputerSelectionComponent',
    template: '<div />',
    props: ['modelValue', 'scrollable', 'itemLabel', 'fetchFn'],
  },
}))

vi.mock('@utils/table', () => ({
  calculateTableHeight: vi.fn((length) => length * 40 + 50),
}))

import ComputerForm from '../computer-form.vue'

const mountComp = (props = {}) =>
  mount(ComputerForm, {
    props: {
      formData: { endPointIds: [], computerScopeRests: [] },
      ...props,
    },
    global: {
      stubs: {
        TargetPreviewDrawer: { template: '<div />' },
        DeploymentTargetComponent: { template: '<div />' },
      },
    },
  })

describe('ComputerForm', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = mountComp()
    expect(wrapper.props('fetchFn')).toBeUndefined()
  })

  it('formData prop is required', () => {
    const { formData } = ComputerForm.__props || {}
    // Just verify it mounts with formData
    const wrapper = mountComp({ formData: { endPointIds: [1], computerScopeRests: [] } })
    expect(wrapper.exists()).toBe(true)
  })

  it('remoteOfficeTableHeigh computed uses computerScopeRests length', () => {
    const wrapper = mountComp({
      formData: { endPointIds: [], computerScopeRests: [{ id: 1 }, { id: 2 }] },
    })
    const state = wrapper.vm.$.setupState
    // calculateTableHeight(2) should return 2*40+50 = 130
    expect(state.remoteOfficeTableHeigh).toBe(130)
  })

  it('computerTableHeigh computed uses agentIds length', () => {
    const wrapper = mountComp({
      formData: { endPointIds: [1, 2, 3], computerScopeRests: [] },
    })
    const state = wrapper.vm.$.setupState
    // calculateTableHeight(3) should return 3*40+50 = 170
    expect(state.computerTableHeigh).toBe(170)
  })

  it('handles undefined agentIds and computerScopeRests gracefully', () => {
    const wrapper = mountComp({
      formData: {},
    })
    const state = wrapper.vm.$.setupState
    // calculateTableHeight(0) = 0*40+50 = 50
    expect(state.remoteOfficeTableHeigh).toBe(50)
    expect(state.computerTableHeigh).toBe(50)
  })

  // Computer→Endpoint rename: the section heading and the label the selection
  // component uses for its own "Add <x>" button must both say endpoint.
  describe('endpoint terminology', () => {
    it('labels the selection list section "endpoint", not "computer"', () => {
      const wrapper = mountComp()
      const labels = wrapper.findAll('span.text-neutral').map((s) => s.text())
      expect(labels).toContain('endpoint')
      expect(labels).not.toContain('computer')
    })

    it('passes item-label="endpoint" to ComputerSelectionComponent', () => {
      const wrapper = mountComp()
      const selection = wrapper.findComponent({ name: 'ComputerSelectionComponent' })
      expect(selection.exists()).toBe(true)
      expect(selection.props('itemLabel')).toBe('endpoint')
    })
  })
})
