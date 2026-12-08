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

vi.mock('../it-infrastructure-api', () => ({
  getIncomingEmailConfigsApi: vi.fn(() =>
    Promise.resolve({ items: [], total: 0 })
  ),
  deleteIncomingEmailConfigApi: vi.fn(() => Promise.resolve()),
}))

vi.mock('../components/incoming-email-item.vue', () => ({
  default: { name: 'IncomingEmailItem', template: '<div />' },
}))

vi.mock('../components/incoming-email-rules-config-drawer.vue', () => ({
  default: { name: 'IncomingEmailRulesConfigDrawer', template: '<div />' },
}))

import { shallowMount } from '@vue/test-utils'
import IncomingEmailConfig from '../incoming-email-config.vue'

describe('IncomingEmailConfig', () => {
  const mountComponent = (props = {}) =>
    shallowMount(IncomingEmailConfig, {
      props: { oauthUrl: 'http://test.com', ...props },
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

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('canMultipleCreate is false when availableModules is empty', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.canMultipleCreate).toBe(false)
  })

  it('canShowEmailRulesConfig is always true', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.canShowEmailRulesConfig).toBe(true)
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
})
