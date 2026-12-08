import { vi, describe, it, expect, beforeEach } from 'vitest'

const { mockRestoreUsersApi } = vi.hoisted(() => ({
  mockRestoreUsersApi: vi.fn(() => Promise.resolve({ failed: [] })),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, p) => k, tc: (k) => k, __t: (k) => k }),
}))

vi.mock('../../users-api', () => ({
  restoreUsersApi: mockRestoreUsersApi,
}))

import { shallowMount } from '@vue/test-utils'
import RestoreBtn from '../restore-btn.vue'

describe('RestoreBtn', () => {
  let wrapper

  const defaultUser = {
    id: 1,
    name: 'Test User',
    displayName: 'Test User',
    userType: 'technician',
    userLogOnName: 'test@domain.com',
    email: 'test@example.com',
  }

  const createWrapper = (props = {}) => {
    return shallowMount(RestoreBtn, {
      props: {
        type: 'technician',
        user: defaultUser,
        ...props,
      },
      global: {
        stubs: {
          FlotoAnchorLink: { template: '<div><slot /></div>' },
          FlotoConfirmModal: {
            template: '<div><slot /><slot name="actions" /></div>',
          },
          FlotoForm: {
            template: '<div><slot /><slot name="submit" /></div>',
            methods: { validate: () => Promise.resolve() },
          },
          MRow: { template: '<div><slot /></div>' },
          MCol: { template: '<div><slot /></div>' },
          MIcon: { template: '<span />' },
          MButton: {
            template: '<button @click="$emit(\'click\')"><slot /></button>',
            emits: ['click'],
          },
          MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
          FlotoFormItem: {
            name: 'FlotoFormItem',
            props: ['modelValue', 'id', 'label', 'placeholder', 'rules', 'disabled'],
            emits: ['update:modelValue'],
            inheritAttrs: false,
            template: '<div class="stub-form-item" :data-id="$props.id"><slot /></div>',
          },
        },
      },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockRestoreUsersApi.mockResolvedValue({ failed: [] })
    wrapper = createWrapper()
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('starts with modal closed', () => {
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('starts with processing false', () => {
    expect(wrapper.vm.processing).toBe(false)
  })

  it('emits trigger event when triggerAction is called', async () => {
    await wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  describe('saveAndRestore computed', () => {
    it('is false when technician has logon name', () => {
      wrapper = createWrapper({
        user: { ...defaultUser, userType: 'technician', userLogOnName: 'logon', email: '' },
      })
      expect(wrapper.vm.saveAndRestore).toBe(false)
    })

    it('is false when technician has email', () => {
      wrapper = createWrapper({
        user: { ...defaultUser, userType: 'technician', userLogOnName: '', email: 'test@test.com' },
      })
      expect(wrapper.vm.saveAndRestore).toBe(false)
    })

    it('is true when technician has neither logon name nor email', () => {
      wrapper = createWrapper({
        user: { ...defaultUser, userType: 'technician', userLogOnName: '', email: '' },
      })
      expect(wrapper.vm.saveAndRestore).toBe(true)
    })

    it('is false for requester regardless', () => {
      wrapper = createWrapper({
        user: { ...defaultUser, userType: 'requester', userLogOnName: '', email: '' },
      })
      expect(wrapper.vm.saveAndRestore).toBe(false)
    })
  })

  describe('buttonDisabled computed', () => {
    it('is true when both email and userLogOnName are empty', () => {
      wrapper = createWrapper({
        user: { ...defaultUser, userType: 'technician', userLogOnName: '', email: '' },
      })
      wrapper.vm.formData.email = ''
      wrapper.vm.formData.userLogOnName = ''
      expect(wrapper.vm.buttonDisabled).toBe(true)
    })

    it('is false when email is provided', () => {
      wrapper = createWrapper({
        user: { ...defaultUser, userType: 'technician', userLogOnName: '', email: '' },
      })
      wrapper.vm.formData.email = 'test@test.com'
      expect(wrapper.vm.buttonDisabled).toBe(false)
    })
  })

  it('calls restoreUsersApi on handleConfirmAction (non-saveAndRestore path)', async () => {
    await wrapper.vm.handleConfirmAction()
    expect(mockRestoreUsersApi).toHaveBeenCalledWith('technician', [1], {}, true)
  })

  it('emits refresh after successful restore', async () => {
    await wrapper.vm.handleConfirmAction()
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('emits bulk-update-error when failed items exist', async () => {
    mockRestoreUsersApi.mockResolvedValue({ failed: [{ id: 1, message: 'err' }] })
    await wrapper.vm.handleConfirmAction()
    expect(wrapper.emitted('bulk-update-error')).toBeTruthy()
  })
  describe('v-model bindings', () => {
    const findById = (w, id) =>
      w.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.props('id') === id)

    // saveAndRestore (and therefore the form) is a computed: a technician with
    // neither a logon name nor an email.
    const restorableUser = { id: 1, name: 'No Contact', userType: 'technician' }

    it('email FlotoFormItem: update:modelValue writes formData.email', async () => {
      const w = createWrapper({ user: restorableUser })
      await findById(w, 'email').vm.$emit('update:modelValue', 'new@example.com')
      expect(w.vm.formData.email).toBe('new@example.com')
    })

    it('logon-name FlotoFormItem: update:modelValue writes formData.userLogOnName', async () => {
      const w = createWrapper({ user: restorableUser })
      await findById(w, 'logon-name').vm.$emit('update:modelValue', 'new.logon@domain.com')
      expect(w.vm.formData.userLogOnName).toBe('new.logon@domain.com')
    })

    it('either field being filled clears buttonDisabled', async () => {
      const w = createWrapper({ user: restorableUser })
      expect(w.vm.buttonDisabled).toBe(true)
      await findById(w, 'email').vm.$emit('update:modelValue', 'a@b.c')
      expect(w.vm.buttonDisabled).toBe(false)
    })
  })
})
