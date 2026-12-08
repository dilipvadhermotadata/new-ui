import { vi, describe, it, expect, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('moment', () => {
  const m = vi.fn(() => ({
    subtract: vi.fn().mockReturnThis(),
    startOf: vi.fn().mockReturnThis(),
    unix: vi.fn(() => 1000),
  }))
  m.fn = {}
  return { default: m }
})

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: { value: ['request', 'asset', 'change'] },
  }),
}))

vi.mock('@constants', () => ({
  default: {
    ASSET: 'asset',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_CONSUMABLE: 'asset_consumable',
    ASSET_NON_IT: 'asset_non_it',
  },
}))

vi.mock('../../it-infrastructure-api', () => ({
  getOutgoingRuleEmailConfigApi: vi.fn(() => Promise.resolve({ qualifications: [] })),
  getOutgoingEmailRulesApi: vi.fn(() => Promise.resolve({ outgoingMailRules: [] })),
  updateOutgoingEmailRulesApi: vi.fn(() => Promise.resolve({ outgoingMailRules: [] })),
}))

vi.mock('../../helpers/option-map', () => ({
  outgoingEmailRulesConfigModuleOptions: ['request', 'asset', 'change'],
}))

vi.mock('./outgoing-email-rules/outgoing-email-rules-input.vue', () => ({
  default: { name: 'OutgoingEmailRulesInput', template: '<div />' },
}))

import { shallowMount, mount as fullMount, flushPromises } from '@vue/test-utils'
import { slotStubs, scopedStub } from '../../__tests__/slot-stubs'
import OutgoingEmailRulesConfigDrawer from '../outgoing-email-rules-config-drawer.vue'
import {
  updateOutgoingEmailRulesApi,
  getOutgoingRuleEmailConfigApi,
  getOutgoingEmailRulesApi,
} from '../../it-infrastructure-api'

describe('OutgoingEmailRulesConfigDrawer', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(OutgoingEmailRulesConfigDrawer)
    expect(wrapper.exists()).toBe(true)
  })

  it('moduleTabList returns intersection of options and availableModules', () => {
    const wrapper = shallowMount(OutgoingEmailRulesConfigDrawer)
    const list = wrapper.vm.moduleTabList
    expect(list).toContain('request')
    expect(list).toContain('asset')
  })

  it('assetSubmodules returns the four asset submodule constants', () => {
    const wrapper = shallowMount(OutgoingEmailRulesConfigDrawer)
    expect(wrapper.vm.assetSubmodules).toHaveLength(4)
  })

  it('trigger opens drawer after timeout', () => {
    vi.useFakeTimers()
    const wrapper = shallowMount(OutgoingEmailRulesConfigDrawer)
    expect(wrapper.vm.isDrawerOpen).toBe(false)
    wrapper.vm.trigger()
    vi.advanceTimersByTime(300)
    expect(wrapper.vm.isDrawerOpen).toBe(true)
    vi.useRealTimers()
  })

  it('handleSubmit calls updateOutgoingEmailRulesApi', async () => {
    const wrapper = shallowMount(OutgoingEmailRulesConfigDrawer)
    wrapper.vm.selectedModule = 'request'
    await wrapper.vm.handleSubmit()
    expect(updateOutgoingEmailRulesApi).toHaveBeenCalled()
  })

  describe('rendered drawer', () => {
    const fns = { submit: vi.fn(), hide: vi.fn() }
    const mountFull = () =>
      fullMount(OutgoingEmailRulesConfigDrawer, {
        global: {
          stubs: {
            ...slotStubs([
              'MButton',
              'MRow',
              'MCol',
              'MTab',
              'MTabPane',
              'FlotoFixedView',
              'FlotoModuleTabs',
              'FlotoScrollView',
              'FlotoContentLoader',
              'FlotoFormItem',
              'OutgoingEmailRulesInput',
            ]),
            FlotoDrawerForm: scopedStub('FlotoDrawerForm', fns),
          },
        },
      })
    const open = async (wrapper) => {
      vi.useFakeTimers()
      await wrapper.find('a').trigger('click')
      await vi.advanceTimersByTimeAsync(250)
      vi.useRealTimers()
      await flushPromises()
    }

    beforeEach(() => {
      vi.clearAllMocks()
      Object.values(fns).forEach((f) => f.mockClear())
    })

    const drawerForm = (wrapper) => wrapper.findComponent({ name: 'FlotoDrawerForm' })
    const moduleTabs = (wrapper) => wrapper.findComponent({ name: 'FlotoModuleTabs' })

    it('opens, selects the first module tab and loads its data', async () => {
      const wrapper = mountFull()
      await open(wrapper)
      expect(drawerForm(wrapper).vm.$attrs.open).toBe(true)
      expect(moduleTabs(wrapper).props('modelValue')).toBe('request')
      expect(getOutgoingRuleEmailConfigApi).toHaveBeenCalledWith('request')
      expect(getOutgoingEmailRulesApi).toHaveBeenCalledWith('request')
      expect(wrapper.findComponent({ name: 'OutgoingEmailRulesInput' }).exists()).toBe(true)
      expect(wrapper.text()).toContain('add_module')
    })

    it('switches module via the tabs and shows asset sub tabs', async () => {
      const wrapper = mountFull()
      await open(wrapper)
      await moduleTabs(wrapper).vm.$emit('update:modelValue', 'asset')
      await flushPromises()
      expect(moduleTabs(wrapper).props('modelValue')).toBe('asset')
      expect(wrapper.findAllComponents({ name: 'MTabPane' })).toHaveLength(4)
      expect(getOutgoingEmailRulesApi).toHaveBeenLastCalledWith('asset_hardware')
      wrapper.findComponent({ name: 'MTab' }).vm.$emit('update:activeKey', 'asset_software')
      await flushPromises()
      expect(getOutgoingEmailRulesApi).toHaveBeenLastCalledWith('asset_software')
    })

    it('passes asset sub type to the rules input only for asset module', async () => {
      const wrapper = mountFull()
      await open(wrapper)
      expect(
        wrapper.findComponent({ name: 'OutgoingEmailRulesInput' }).attributes('sub-module-name')
      ).toBeUndefined()
      await moduleTabs(wrapper).vm.$emit('update:modelValue', 'asset')
      await flushPromises()
      expect(
        wrapper.findComponent({ name: 'OutgoingEmailRulesInput' }).attributes('sub-module-name')
      ).toBe('asset_hardware')
    })

    it('submits the rules for the active module and refetches', async () => {
      const wrapper = mountFull()
      await open(wrapper)
      await moduleTabs(wrapper).vm.$emit('update:modelValue', 'asset')
      await flushPromises()
      await drawerForm(wrapper).vm.$emit('submit')
      await flushPromises()
      expect(updateOutgoingEmailRulesApi).toHaveBeenCalledWith('asset_hardware', expect.any(Object))
      const buttons = wrapper.findAllComponents({ name: 'MButton' })
      const updateButton = buttons.find((b) => b.text() === 'update')
      expect(updateButton.vm.$attrs.loading).toBe(false)
      await updateButton.vm.$emit('click')
      await buttons.find((b) => b.text() === 'cancel').vm.$emit('click')
      expect(fns.hide).toHaveBeenCalled()
    })

    it('resets the selected tab on show and closes on cancel', async () => {
      const wrapper = mountFull()
      await open(wrapper)
      await moduleTabs(wrapper).vm.$emit('update:modelValue', 'change')
      expect(moduleTabs(wrapper).props('modelValue')).toBe('change')
      await drawerForm(wrapper).vm.$emit('show')
      expect(moduleTabs(wrapper).props('modelValue')).toBe('request')
      await drawerForm(wrapper).vm.$emit('cancel')
      expect(drawerForm(wrapper).vm.$attrs.open).toBe(false)
    })

    it('does not fetch while the drawer is closed', async () => {
      const wrapper = mountFull()
      await moduleTabs(wrapper).vm.$emit('update:modelValue', 'request')
      await flushPromises()
      expect(getOutgoingRuleEmailConfigApi).not.toHaveBeenCalled()
    })
  })
})
