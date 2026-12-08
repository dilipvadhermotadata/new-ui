import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const mockAccessToken = ref('test-token')
vi.mock('@/state/auth', () => ({
  useAuthComputed: vi.fn(() => ({
    accessToken: mockAccessToken,
  })),
}))

import Print from '../../action-menu-items/print.vue'

describe('Print', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockAccessToken.value = 'test-token'
  })

  const defaultProps = {
    moduleName: 'purchase',
    resource: { id: 5, name: 'PO-001', printTemplateId: 42 },
  }

  const mountComponent = (props = {}) => {
    return shallowMount(Print, { props: { ...defaultProps, ...props } })
  }

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('computes printUrl with accessToken', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.printUrl).toBe(
      '/analytics/download/print/template/purchase/5?templateId=42'
    )
  })

  it('returns undefined printUrl when accessToken is falsy', () => {
    mockAccessToken.value = null
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.printUrl).toBeUndefined()
  })

  it('printUrl uses the correct moduleName prop', () => {
    const wrapper = mountComponent({ moduleName: 'asset' })
    const state = wrapper.vm.$.setupState
    expect(state.printUrl).toContain('/asset/')
  })

  it('printUrl includes resource id and printTemplateId', () => {
    const wrapper = mountComponent({
      resource: { id: 99, name: 'PO-099', printTemplateId: 7 },
    })
    const state = wrapper.vm.$.setupState
    expect(state.printUrl).toContain('/99')
    expect(state.printUrl).toContain('templateId=7')
  })
})
