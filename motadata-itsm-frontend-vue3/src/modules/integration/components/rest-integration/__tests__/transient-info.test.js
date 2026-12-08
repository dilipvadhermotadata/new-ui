import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ tc: (k) => k, __t: (k) => k, __tc: (k) => k })),
}))
vi.mock('@utils/copy-to-clipboard', () => ({
  copyToClipboard: vi.fn(),
}))

import TransientInfo from '../transient-info.vue'
import { copyToClipboard } from '@utils/copy-to-clipboard'

describe('TransientInfo', () => {
  const defaultProps = {
    info: { basicAuth: 'Basic dXNlcjpwYXNz', clientId: 'cid-123', clientSecret: 'csec-456' },
  }

  it('renders without errors', () => {
    expect(shallowMount(TransientInfo, { props: defaultProps }).exists()).toBe(true)
  })

  it('shows clientId and clientSecret', () => {
    const wrapper = shallowMount(TransientInfo, { props: defaultProps })
    expect(wrapper.text()).toContain('cid-123')
    expect(wrapper.text()).toContain('csec-456')
  })

  it('copiedBaseAuthorization calls copyToClipboard and sets flag', () => {
    const wrapper = shallowMount(TransientInfo, { props: defaultProps })
    wrapper.vm.$.setupState.copiedBaseAuthorization()
    expect(copyToClipboard).toHaveBeenCalledWith('Basic dXNlcjpwYXNz')
    expect(wrapper.vm.$.setupState.copyBaseAuthorization).toBe(true)
  })
})
