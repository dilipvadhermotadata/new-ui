import { vi, describe, it, expect } from 'vitest'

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

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: vi.fn(() => ({ name: 'test-route' })),
  }),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: { value: [] },
  }),
}))

vi.mock('../../it-infrastructure-api', () => ({
  getOutgoingEmailConfigsApi: vi.fn(() =>
    Promise.resolve({ items: [], total: 0 })
  ),
  deleteOutgoingEmailConfigApi: vi.fn(() => Promise.resolve()),
}))

vi.mock('../../helpers/option-map', () => ({
  outgoingEmailRulesConfigModuleOptions: ['request', 'problem'],
  securityTypeOptions: vi.fn(() => []),
  protocolOptions: vi.fn(() => []),
}))

vi.mock('./outgoing-email-item.vue', () => ({
  default: { name: 'OutgoingEmailItem', template: '<div />' },
}))

vi.mock('./outgoing-email-rules-config-drawer.vue', () => ({
  default: { name: 'OutgoingEmailRulesConfigDrawer', template: '<div />' },
}))

import { shallowMount } from '@vue/test-utils'
import OutgoingEmailConfig from '../outgoing-email-config.vue'
import { getOutgoingEmailConfigsApi } from '../../it-infrastructure-api'

describe('OutgoingEmailConfig', () => {
  const mountComponent = (availableModules = []) => {
    return shallowMount(OutgoingEmailConfig, {
      props: { oauthUrl: 'http://test.com' },
      global: {
        stubs: {
          FlotoCrudContainer: {
            name: 'FlotoCrudContainer',
            template: '<div><slot /></div>',
            setup() {
              return { refresh: vi.fn() }
            },
          },
        },
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('canMultipleCreate is false when availableModules is empty', () => {
    const wrapper = mountComponent([])
    expect(wrapper.vm.canMultipleCreate).toBe(false)
  })

  it('canShowEmailRulesConfig is false when no matching modules', () => {
    const wrapper = mountComponent([])
    expect(wrapper.vm.canShowEmailRulesConfig).toBe(false)
  })

  it('refresh increments renderCount', () => {
    const wrapper = mountComponent()
    const initial = wrapper.vm.renderCount
    wrapper.vm.refresh()
    expect(wrapper.vm.renderCount).toBe(initial + 1)
  })

  it('handleRemove calls remove and increments renderCount', async () => {
    const wrapper = mountComponent()
    const remove = vi.fn(() => Promise.resolve())
    const before = wrapper.vm.renderCount
    await wrapper.vm.handleRemove({ id: 1 }, remove)
    expect(remove).toHaveBeenCalledWith({ id: 1 })
    expect(wrapper.vm.renderCount).toBe(before + 1)
  })

  it('showOutgoingEmailButton returns canMultipleCreate when items is empty', () => {
    const wrapper = mountComponent()
    // canMultipleCreate is false (no customMultipleEmailConfig in availableModules)
    expect(wrapper.vm.showOutgoingEmailButton([])).toBe(false)
  })

  it('getOutgoingEmailConfigs calls API with limit and offset', () => {
    const wrapper = mountComponent()
    wrapper.vm.getOutgoingEmailConfigs(20, 0)
    expect(getOutgoingEmailConfigsApi).toHaveBeenCalledWith(20, 0)
  })
})
