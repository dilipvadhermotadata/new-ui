import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'
import { attachmentDownloadApi } from '@/data/attachment'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('moment', () => {
  const m = () => ({ format: () => '1-1-2024_10-0-0_am' })
  return { default: m }
})
vi.mock('@/components/data-picker/credential-profile-picker.vue', () => ({
  default: { name: 'CredentialProfilePicker', template: '<span/>' },
}))
vi.mock('@/data/attachment', () => ({ attachmentDownloadApi: vi.fn(() => Promise.resolve()) }))

import PreconfiguredBuildAction from '@/modules/asset-management/components/discovery-component/preconfigured-build-action.vue'

describe('PreconfiguredBuildAction', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(PreconfiguredBuildAction, {
      props: {
        formData: { platform: 'windows', arch: 'x64' },
        fieldParamName: 'discovery',
        accesskey: 'test-key',
        isOptedAgentServerSecureCommunication: false,
      },
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('selectedMethod defaults to activationCode', () => {
    expect(wrapper.vm.selectedMethod).toBe('activationCode')
  })

  it('processing defaults to false', () => {
    expect(wrapper.vm.processing).toBe(false)
  })

  it('methodOptions has 2 options', () => {
    expect(wrapper.vm.methodOptions).toHaveLength(2)
  })

  it('printUrlForRequest includes platform and arch', () => {
    expect(wrapper.vm.printUrlForRequest).toContain('windows')
    expect(wrapper.vm.printUrlForRequest).toContain('x64')
  })

  it('handleOpen resets data and selectedMethod', () => {
    wrapper.vm.selectedMethod = 'credentialProfile'
    wrapper.vm.handleOpen()
    expect(wrapper.vm.selectedMethod).toBe('activationCode')
  })
})

describe('PreconfiguredBuildAction behaviour', () => {
  const hideSpy = vi.fn()
  const mountIt = (props = {}) =>
    mount(PreconfiguredBuildAction, {
      props: {
        formData: { platform: 'unix', arch: 'x64' },
        fieldParamName: 'disc',
        ...props,
      },
      global: {
        plugins: [createPinia()],
        stubs: {
          MPopover: {
            name: 'MPopover',
            emits: ['show'],
            methods: { hide: hideSpy },
            render() {
              return h('div', [this.$slots.trigger?.(), this.$slots.default?.()])
            },
          },
          FlotoForm: {
            name: 'FlotoForm',
            emits: ['submit'],
            render() {
              return h('form', [
                this.$slots.default?.(),
                this.$slots.submit?.({ submit: () => this.$emit('submit') }),
              ])
            },
          },
          MButton: {
            emits: ['click'],
            render() {
              return h('button', { onClick: () => this.$emit('click') }, this.$slots.default?.())
            },
          },
        },
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    attachmentDownloadApi.mockResolvedValue()
  })

  it('renders default trigger text', () => {
    expect(mountIt().text()).toContain('pre_configured_build')
  })

  it('shows radio group and hides picker for activation code when not secure', () => {
    const w = mountIt()
    expect(w.findComponent({ name: 'MRadioGroup' }).exists()).toBe(true)
    expect(w.findComponent({ name: 'CredentialProfilePicker' }).exists()).toBe(false)
  })

  it('radio group switches to credential profile and shows picker', async () => {
    const w = mountIt()
    w.findComponent({ name: 'MRadioGroup' }).vm.$emit('update:modelValue', 'credentialProfile')
    await w.vm.$nextTick()
    expect(w.findComponent({ name: 'CredentialProfilePicker' }).exists()).toBe(true)
  })

  it('secure mode hides radio, shows picker and opens with credentialProfile', async () => {
    const w = mountIt({ isOptedAgentServerSecureCommunication: true })
    expect(w.findComponent({ name: 'MRadioGroup' }).exists()).toBe(false)
    expect(w.findComponent({ name: 'CredentialProfilePicker' }).exists()).toBe(true)
    w.findComponent({ name: 'MPopover' }).vm.$emit('show')
    expect(w.vm.selectedMethod).toBe('credentialProfile')
  })

  it('credential profile id is appended to the download url', async () => {
    const w = mountIt({ isOptedAgentServerSecureCommunication: true })
    expect(w.vm.printUrlForRequest).toBe('/download/preconfigure/agentbuild/unix/x64/disc')
    w.vm.data = { credentialProfileId: 5 }
    expect(w.vm.printUrlForRequest).toBe(
      '/download/preconfigure/agentbuild/unix/x64/disc?credentialProfileId=5'
    )
  })

  it('submitting downloads, hides popover and emits trigger', async () => {
    const w = mountIt()
    await w.findAll('button')[0].trigger('click')
    await flushPromises()
    expect(attachmentDownloadApi).toHaveBeenCalledWith(
      '/download/preconfigure/agentbuild/unix/x64/disc',
      expect.stringMatching(/^unix_discovery_pre_configure_agent_build_.*\.zip$/)
    )
    expect(hideSpy).toHaveBeenCalled()
    expect(w.emitted('trigger')).toHaveLength(2)
    expect(w.vm.processing).toBe(false)
  })

  it('download failure resets processing without emitting', async () => {
    attachmentDownloadApi.mockRejectedValueOnce(new Error('x'))
    const w = mountIt()
    await w.findAll('button')[0].trigger('click')
    await flushPromises()
    expect(w.vm.processing).toBe(false)
    expect(w.emitted('trigger')).toBeUndefined()
  })

  it('cancel button hides popover and clears data', async () => {
    const w = mountIt()
    w.vm.data = { credentialProfileId: 1 }
    await w.findAll('button')[1].trigger('click')
    expect(hideSpy).toHaveBeenCalled()
    expect(w.vm.data).toEqual({})
    expect(w.emitted('trigger')).toHaveLength(1)
  })
})
