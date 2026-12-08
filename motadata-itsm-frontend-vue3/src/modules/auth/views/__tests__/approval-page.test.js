import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const mockRoute = vi.hoisted(() => ({
  query: { uarToken: 'tok', approverId: '1', noteRequired: 'true' },
}))
vi.mock('vue-router', () => ({
  useRoute: () => mockRoute,
}))

vi.mock('@/state/branding/helpers', () => ({
  useBrandingComputed: () => ({ motadataCompanyLogo: { value: '/logo.png' } }),
}))

const fetchTenant = vi.fn(() => Promise.resolve())
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceMethods: () => ({ fetchTenantPreferences: fetchTenant }),
  usePreferenceComputed: () => ({ theme: { value: 'light_theme' } }),
}))

const getMock = vi.fn(() => Promise.resolve({ name: 'A', subject: 'S', status: 'approved' }))
const patchMock = vi.fn(() => Promise.resolve({ status: 'approved' }))

vi.mock('@api', () => ({
  default: {
    get: (...a) => getMock(...a),
    patch: (...a) => patchMock(...a),
  },
}))

import ApprovalPage from '../approval-page.vue'

describe('ApprovalPage', () => {
  beforeEach(() => {
    getMock.mockClear()
    patchMock.mockClear()
    fetchTenant.mockClear()
    mockRoute.query = { uarToken: 'tok', approverId: '1', noteRequired: 'true' }
  })

  it('mounts', async () => {
    const wrapper = shallowMount(ApprovalPage)
    await flushPromises()
    expect(wrapper.exists()).toBe(true)
  })

  it('companyLogo uses branding when set', () => {
    const wrapper = shallowMount(ApprovalPage)
    expect(wrapper.vm.$.setupState.companyLogo).toBe('/logo.png')
  })

  it('homeRoute returns /', () => {
    const wrapper = shallowMount(ApprovalPage)
    expect(wrapper.vm.$.setupState.homeRoute).toBe('/')
  })

  it('onMounted calls fetchTenantPrefrences and getApproval', async () => {
    shallowMount(ApprovalPage)
    await flushPromises()
    expect(fetchTenant).toHaveBeenCalled()
    expect(getMock).toHaveBeenCalled()
  })

  it('getApproval populates approvalData', async () => {
    const wrapper = shallowMount(ApprovalPage)
    await flushPromises()
    expect(wrapper.vm.$.setupState.approvalData.name).toBe('A')
  })

  it('onSubmit calls patch endpoint', async () => {
    const wrapper = shallowMount(ApprovalPage)
    await flushPromises()
    wrapper.vm.$.setupState.formData.notes = 'note'
    await wrapper.vm.$.setupState.onSubmit()
    await flushPromises()
    expect(patchMock).toHaveBeenCalled()
  })

  it('onSubmit sets message after success', async () => {
    const wrapper = shallowMount(ApprovalPage)
    await flushPromises()
    await wrapper.vm.$.setupState.onSubmit()
    await flushPromises()
    expect(wrapper.vm.$.setupState.approvalSend).toBe(true)
  })

  it('handles api error', async () => {
    getMock.mockRejectedValueOnce({ response: { data: { userMessage: 'err' } } })
    const wrapper = shallowMount(ApprovalPage)
    await flushPromises()
    expect(wrapper.vm.$.setupState.linkExpired).toBe(true)
    expect(wrapper.vm.$.setupState.errorMessage).toBe('err')
  })

  it('patch error sets linkExpired', async () => {
    patchMock.mockRejectedValueOnce({ response: { data: { userMessage: 'pe' } } })
    const wrapper = shallowMount(ApprovalPage)
    await flushPromises()
    await wrapper.vm.$.setupState.onSubmit()
    await flushPromises()
    expect(wrapper.vm.$.setupState.linkExpired).toBe(true)
  })

  describe('isNoteRequired', () => {
    it('is true when route query noteRequired is "true"', async () => {
      getMock.mockResolvedValueOnce({ name: 'A', subject: 'S', status: 'approved' })
      const wrapper = shallowMount(ApprovalPage)
      await flushPromises()
      expect(wrapper.vm.$.setupState.isNoteRequired).toBe(true)
    })

    it('is true when status is referred_back regardless of query', async () => {
      mockRoute.query = { uarToken: 'tok', approverId: '1' }
      getMock.mockResolvedValueOnce({ name: 'A', subject: 'S', status: 'referred_back' })
      const wrapper = shallowMount(ApprovalPage)
      await flushPromises()
      expect(wrapper.vm.$.setupState.isNoteRequired).toBe(true)
    })

    it('is false for approved status without noteRequired query', async () => {
      mockRoute.query = { uarToken: 'tok', approverId: '1' }
      getMock.mockResolvedValueOnce({ name: 'A', subject: 'S', status: 'approved' })
      const wrapper = shallowMount(ApprovalPage)
      await flushPromises()
      expect(wrapper.vm.$.setupState.isNoteRequired).toBe(false)
    })
  })

  describe('buttonVariant', () => {
    it('is success for approved status', async () => {
      getMock.mockResolvedValueOnce({ name: 'A', subject: 'S', status: 'approved' })
      const wrapper = shallowMount(ApprovalPage)
      await flushPromises()
      expect(wrapper.vm.$.setupState.buttonVariant).toBe('success')
    })

    it('is default for referred_back status', async () => {
      getMock.mockResolvedValueOnce({ name: 'A', subject: 'S', status: 'referred_back' })
      const wrapper = shallowMount(ApprovalPage)
      await flushPromises()
      expect(wrapper.vm.$.setupState.buttonVariant).toBe('default')
    })

    it('is error for rejected status', async () => {
      getMock.mockResolvedValueOnce({ name: 'A', subject: 'S', status: 'rejected' })
      const wrapper = shallowMount(ApprovalPage)
      await flushPromises()
      expect(wrapper.vm.$.setupState.buttonVariant).toBe('error')
    })
  })

  it('warningButtonStyle returns a style object', async () => {
    const wrapper = shallowMount(ApprovalPage)
    await flushPromises()
    expect(typeof wrapper.vm.$.setupState.warningButtonStyle).toBe('object')
  })
})
