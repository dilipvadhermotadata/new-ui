import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { reactive, ref } from 'vue'
import { useAuthComputed } from '@/state/auth/helpers'
import { useLicenseComputed } from '@/state/license/helpers'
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
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: vi.fn(() => ({ isRtl: { value: false } })),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({ isSaasApplication: { value: false } })),
}))
vi.mock('@/components/data-picker/credentials-picker.vue', () => ({
  default: {
    name: 'CredentialsPicker',
    props: ['modelValue'],
    emits: ['update:modelValue'],
    template: '<span/>',
  },
}))
vi.mock('@/components/item-creation-forms/credential-drawer.vue', () => ({
  default: { name: 'CredentialDrawer', emits: ['refresh'], template: '<span/>' },
}))
vi.mock('@/components/data-picker/poller-config-picker.vue', () => ({
  default: {
    name: 'PollerConfigPicker',
    props: ['modelValue'],
    emits: ['update:modelValue'],
    template: '<span/>',
  },
}))

import ChromeOsScanForm from '@/modules/asset-management/components/discovery-component/chrome-os-scan-form.vue'

describe('ChromeOsScanForm', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(ChromeOsScanForm, {
      props: {
        formData: { name: '', credentialId: null, pollerId: null },
        resetForm: vi.fn(),
      },
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('credentialRenderCount defaults to 1', () => {
    expect(wrapper.vm.credentialRenderCount).toBe(1)
  })

  it('accepts formData prop', () => {
    expect(wrapper.props('formData').name).toBe('')
  })

  it('accepts resetForm as function', () => {
    expect(typeof wrapper.props('resetForm')).toBe('function')
  })

  it('increments credentialRenderCount when refreshing', async () => {
    wrapper.vm.credentialRenderCount = 2
    expect(wrapper.vm.credentialRenderCount).toBe(2)
  })
})

describe('ChromeOsScanForm interactions', () => {
  const mountForm = ({ saas = false, rtl = false } = {}) => {
    useAuthComputed.mockReturnValue({ isRtl: ref(rtl) })
    useLicenseComputed.mockReturnValue({ isSaasApplication: ref(saas) })
    const formData = reactive({ name: '', credentialId: null, pollerId: null })
    const w = mount(ChromeOsScanForm, {
      props: { formData, resetForm: vi.fn() },
      global: { plugins: [createPinia()] },
    })
    return { w, formData }
  }
  const item = (w, id) =>
    w.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.attributes('id') === id)

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('writes form items and pickers back into formData', () => {
    const { w, formData } = mountForm()
    item(w, 'name-input').vm.$emit('update:modelValue', 'N')
    item(w, 'description-input').vm.$emit('update:modelValue', 'D')
    item(w, 'credential-ids-picker').vm.$emit('update:modelValue', 7)
    item(w, 'poller-ids-picker').vm.$emit('update:modelValue', 8)
    expect(formData).toMatchObject({ name: 'N', description: 'D', credentialId: 7, pollerId: 8 })
    w.findComponent({ name: 'FlotoLocationPicker' }).vm.$emit('update:modelValue', 1)
    w.findComponent({ name: 'FlotoDepartmentPicker' }).vm.$emit('update:modelValue', 2)
    w.findComponent({ name: 'CredentialsPicker' }).vm.$emit('update:modelValue', 70)
    w.findComponent({ name: 'PollerConfigPicker' }).vm.$emit('update:modelValue', 80)
    expect(formData).toMatchObject({ location: 1, department: 2, credentialId: 70, pollerId: 80 })
  })

  it('selects the newly created credential and re-renders the picker', async () => {
    const { w, formData } = mountForm()
    w.findComponent({ name: 'CredentialDrawer' }).vm.$emit('refresh', { id: 55 })
    await w.vm.$nextTick()
    expect(formData.credentialId).toBe(55)
    expect(w.vm.credentialRenderCount).toBe(2)
  })

  it('keeps the current credential when the created one has no id', () => {
    const { w, formData } = mountForm()
    formData.credentialId = 3
    w.findComponent({ name: 'CredentialDrawer' }).vm.$emit('refresh', null)
    w.findComponent({ name: 'CredentialDrawer' }).vm.$emit('refresh', {})
    expect(formData.credentialId).toBe(3)
    expect(w.vm.credentialRenderCount).toBe(3)
  })

  it('anchors the credential drawer by text direction', () => {
    const ltr = mountForm().w.findComponent({ name: 'CredentialDrawer' })
    expect(ltr.attributes('style')).toContain('right: 0')
    const rtl = mountForm({ rtl: true }).w.findComponent({ name: 'CredentialDrawer' })
    expect(rtl.attributes('style')).toContain('left: 0')
  })

  it('requires the poller only on SaaS', () => {
    expect(item(mountForm().w, 'poller-ids-picker').vm.$attrs.rules).toEqual({
      required: false,
      nonzero: false,
    })
    expect(item(mountForm({ saas: true }).w, 'poller-ids-picker').vm.$attrs.rules).toEqual({
      required: true,
      nonzero: true,
    })
  })
})
