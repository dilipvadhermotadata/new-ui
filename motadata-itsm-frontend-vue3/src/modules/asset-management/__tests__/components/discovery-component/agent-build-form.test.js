import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), currentRoute: { value: { params: {}, query: {}, meta: {} } } }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: vi.fn(() => ({ accessToken: { value: 'test-token' } })),
}))
vi.mock('@/utils/emitter', () => ({ default: { emit: vi.fn(), on: vi.fn(), off: vi.fn() } }))
vi.mock('@ui', () => ({ errorToast: vi.fn() }))
vi.mock('@/utils/object-difference', () => ({ getChangedProperties: vi.fn(() => ({})) }))
vi.mock('@/modules/asset-management/helpers/option-map', () => ({
  agentOsPlatformOptions: vi.fn(() => []),
  agentBuildOptions: vi.fn(() => ({ fields: [] })),
}))
vi.mock('@/modules/computer/helpers/options-map', () => ({
  architectureOptions: vi.fn(() => []),
}))
vi.mock('@/modules/asset-management/api/agent-build-api', () => ({
  updateAgentBuildApi: vi.fn(() => Promise.resolve({ build: [] })),
}))
vi.mock('@/modules/asset-management/components/discovery-component/preconfigured-build-action.vue', () => ({
  default: { name: 'PreconfiguredBuildAction', template: '<span/>' },
}))

import AgentBuildForm from '@/modules/asset-management/components/discovery-component/agent-build-form.vue'

describe('AgentBuildForm', () => {
  let wrapper
  const defaultProps = {
    formData: { platform: 'windows', arch: 'x64', discovery: [{ build: [] }] },
    untouchedData: { platform: 'windows', arch: 'x64', discovery: [{ build: [] }] },
    resetForm: vi.fn(),
    currentAgent: 'windows-x64',
  }

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(AgentBuildForm, {
      props: defaultProps,
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('computes agentBuildType as empty when collapsibleColumnSelection is false', async () => {
    await wrapper.setProps({ collapsibleColumnSelection: false })
    expect(wrapper.vm.agentBuildType).toEqual([])
  })

  it('initializes showUploadConfirmModal as false', () => {
    expect(wrapper.vm.showUploadConfirmModal).toBe(false)
  })

  it('hasExistingBuild returns false when agentType is empty', () => {
    expect(wrapper.vm.hasExistingBuild('')).toBe(false)
  })

  it('hasExistingBuild returns false when no build data', () => {
    expect(wrapper.vm.hasExistingBuild('discovery')).toBe(false)
  })

  it('cancelPendingUpload resets pending state', () => {
    wrapper.vm.pendingUploadPayload = { agentType: 'discovery' }
    wrapper.vm.cancelPendingUpload()
    expect(wrapper.vm.showUploadConfirmModal).toBe(false)
  })

  it('handleAttachmentChange returns early when payload is null', () => {
    expect(() => wrapper.vm.handleAttachmentChange(null)).not.toThrow()
  })
})
