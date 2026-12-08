import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ tc: (k) => k })),
}))
vi.mock('@/utils/copy-to-clipboard', () => ({
  copyToClipboard: vi.fn(),
}))

import OAuthForm from '../oauth-form.vue'
import { copyToClipboard } from '@/utils/copy-to-clipboard'

describe('OAuthForm', () => {
  const defaultProps = {
    modelValue: { clientId: 'cid', clientSecret: 'csecret', authUrl: '', tokenUrl: '', scope: '' },
    oauthUrl: 'https://example.com/oauth/callback',
    scope: undefined,
  }

  function createWrapper(props = {}) {
    return shallowMount(OAuthForm, { props: { ...defaultProps, ...props } })
  }

  it('renders without errors', () => {
    expect(createWrapper().exists()).toBe(true)
  })

  it('reflects modelValue via formValue getter', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.$.setupState.formValue.clientId).toBe('cid')
  })

  it('emits update:modelValue when formValue setter is called', () => {
    const wrapper = createWrapper()
    wrapper.vm.$.setupState.formValue = { clientId: 'new-id' }
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual({ clientId: 'new-id' })
  })

  it('clickCopyRedirectURL calls copyToClipboard and sets flag', () => {
    const wrapper = createWrapper()
    wrapper.vm.$.setupState.clickCopyRedirectURL()
    expect(copyToClipboard).toHaveBeenCalledWith('https://example.com/oauth/callback')
    expect(wrapper.vm.$.setupState.copyRedirectURL).toBe(true)
  })
  describe('v-model bindings', () => {
    const findById = (wrapper, id) =>
      wrapper.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.attributes('id') === id)

    it.each([
      ['client-id-input', 'clientId', 'new-client-id'],
      ['client-secret-id-input', 'clientSecret', 'new-client-secret'],
      ['auth-url', 'authUrl', 'https://idp.example.com/authorize'],
      ['token-url', 'tokenUrl', 'https://idp.example.com/token'],
      ['scope-input', 'scope', 'read:all write:all'],
    ])('%s FlotoFormItem: update:modelValue writes formValue.%s', async (id, field, value) => {
      const wrapper = createWrapper()
      await findById(wrapper, id).vm.$emit('update:modelValue', value)
      expect(wrapper.props('modelValue')[field]).toBe(value)
    })
  })
})
