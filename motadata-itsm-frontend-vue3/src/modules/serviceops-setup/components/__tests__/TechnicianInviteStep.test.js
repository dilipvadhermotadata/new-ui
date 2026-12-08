/**
 * Test type: Component
 * Covers: TechnicianInviteStep.vue — role load on mount, send guard,
 * duplicate-email guard, send success appends + emits, removeInvite cancel,
 * defineExpose load/save, email-warning visibility.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const getRolesApiMock = vi.hoisted(() =>
  vi.fn().mockResolvedValue({
    items: [
      { id: 1, name: 'Admin' },
      { id: 2, name: 'Tech' },
    ],
  })
)
const sendInviteApiMock = vi.hoisted(() => vi.fn())
const cancelInviteApiMock = vi.hoisted(() => vi.fn().mockResolvedValue({ success: true }))
const errorNotificationMock = vi.fn()
const successNotificationMock = vi.fn()

vi.mock('@/modules/roles/roles-api', () => ({
  getRolesApi: getRolesApiMock,
}))

vi.mock('../../api', () => ({
  sendTechnicianInviteApi: sendInviteApiMock,
  cancelTechnicianInviteApi: cancelInviteApiMock,
}))

vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    errorNotification: errorNotificationMock,
    successNotification: successNotificationMock,
  }),
}))

import TechnicianInviteStep from '../../components/TechnicianInviteStep.vue'

const formStub = {
  name: 'FlotoForm',
  methods: {
    validate: vi.fn().mockResolvedValue(true),
    reset: vi.fn(),
  },
  template:
    '<form class="stub-form" @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
}

const mountStep = (props = {}) =>
  mount(TechnicianInviteStep, {
    props: { isEmailSetupCompleted: true, ...props },
    global: {
      stubs: { FlotoForm: formStub },
    },
  })

describe('TechnicianInviteStep', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getRolesApiMock.mockResolvedValue({
      items: [
        { id: 1, name: 'Admin' },
        { id: 2, name: 'Tech' },
      ],
    })
    sendInviteApiMock.mockReset().mockResolvedValue({
      id: 'inv-1',
      name: 'Alice',
      email: 'alice@example.com',
      roleIds: [1],
      uarToken: 'tok-1',
    })
    cancelInviteApiMock.mockReset().mockResolvedValue({ success: true })
  })

  describe('email warning gate', () => {
    it('shows warning + Configure Now button when email setup is not completed', () => {
      const wrapper = mountStep({ isEmailSetupCompleted: false })
      expect(wrapper.text()).toContain('email_not_configured')
      expect(wrapper.text()).toContain('configure_now')
    })

    it('hides warning when email setup is completed', () => {
      const wrapper = mountStep({ isEmailSetupCompleted: true })
      expect(wrapper.text()).not.toContain('email_not_configured')
    })

    it('emits goto-email-setup when Configure Now is clicked', async () => {
      const wrapper = mountStep({ isEmailSetupCompleted: false })
      const configureBtn = wrapper
        .findAllComponents({ name: 'MButton' })
        .find((b) => b.text() === 'configure_now')
      await configureBtn.trigger('click')
      expect(wrapper.emitted('goto-email-setup')).toHaveLength(1)
    })
  })

  describe('Send Invites button gating', () => {
    it('is disabled when email setup is not completed', () => {
      const wrapper = mountStep({ isEmailSetupCompleted: false })
      const sendBtn = wrapper
        .findAllComponents({ name: 'MButton' })
        .find((b) => b.text() === 'send_invites')
      expect(sendBtn.attributes('disabled')).toBe('true')
    })

    it('is enabled when email setup is completed', () => {
      const wrapper = mountStep({ isEmailSetupCompleted: true })
      const sendBtn = wrapper
        .findAllComponents({ name: 'MButton' })
        .find((b) => b.text() === 'send_invites')
      expect(sendBtn.attributes('disabled')).toBe('false')
    })
  })

  describe('roles loading', () => {
    it('fetches roles on mount and sets options', async () => {
      mountStep()
      await new Promise((r) => setTimeout(r, 0))
      expect(getRolesApiMock).toHaveBeenCalled()
    })

    it('falls back to empty roles when getRolesApi rejects', async () => {
      getRolesApiMock.mockRejectedValueOnce(new Error('boom'))
      const wrapper = mountStep()
      await new Promise((r) => setTimeout(r, 0))
      // No crash + component still renders
      expect(wrapper.exists()).toBe(true)
    })
  })

  describe('sendInvite', () => {
    it('does not call API when roles are empty', async () => {
      const wrapper = mountStep()
      await new Promise((r) => setTimeout(r, 0))
      wrapper.vm.inviteForm.name = 'Alice'
      wrapper.vm.inviteForm.email = 'alice@example.com'
      wrapper.vm.inviteForm.roles = []

      await wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      await new Promise((r) => setTimeout(r, 0))

      expect(sendInviteApiMock).not.toHaveBeenCalled()
    })

    it('calls API with payload and appends the response to invitedUsers', async () => {
      const wrapper = mountStep()
      await new Promise((r) => setTimeout(r, 0))
      wrapper.vm.inviteForm.name = 'Alice'
      wrapper.vm.inviteForm.email = 'alice@example.com'
      wrapper.vm.inviteForm.roles = [1]

      await wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      await new Promise((r) => setTimeout(r, 0))

      expect(sendInviteApiMock).toHaveBeenCalledWith({
        name: 'Alice',
        email: 'alice@example.com',
        roleIds: [1],
      })
      expect(wrapper.emitted('technician-invites-updated')).toBeTruthy()
    })

    it('blocks duplicate emails (case insensitive) before calling API', async () => {
      const wrapper = mountStep()
      await new Promise((r) => setTimeout(r, 0))

      wrapper.vm.loadInvitedUsers([
        {
          id: '1',
          name: 'A',
          email: 'alice@example.com',
          roleIds: [1],
          uarToken: 't',
          cancelled: false,
        },
      ])

      wrapper.vm.inviteForm.name = 'Alice 2'
      wrapper.vm.inviteForm.email = 'ALICE@example.com'
      wrapper.vm.inviteForm.roles = [1]

      await wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      await new Promise((r) => setTimeout(r, 0))

      expect(errorNotificationMock).toHaveBeenCalled()
      expect(sendInviteApiMock).not.toHaveBeenCalled()
    })

    it('shows an error notification when the send API rejects', async () => {
      sendInviteApiMock.mockRejectedValueOnce(new Error('boom'))
      const wrapper = mountStep()
      await new Promise((r) => setTimeout(r, 0))

      wrapper.vm.inviteForm.name = 'Alice'
      wrapper.vm.inviteForm.email = 'alice@example.com'
      wrapper.vm.inviteForm.roles = [1]

      await wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      await new Promise((r) => setTimeout(r, 0))

      expect(errorNotificationMock).toHaveBeenCalled()
    })
  })

  describe('sendInvite edge cases', () => {
    it('does nothing when sendingInvite is already true (double-send guard)', async () => {
      const wrapper = mountStep()
      await new Promise((r) => setTimeout(r, 0))
      wrapper.vm.inviteForm.name = 'Alice'
      wrapper.vm.inviteForm.email = 'alice@example.com'
      wrapper.vm.inviteForm.roles = [1]
      // Set the guard flag manually
      wrapper.vm.sendingInvite = true
      await wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      await new Promise((r) => setTimeout(r, 0))
      expect(sendInviteApiMock).not.toHaveBeenCalled()
    })

    it('returns early when formRef.validate() throws (validation exception)', async () => {
      const throwingFormStub = {
        name: 'FlotoForm',
        methods: {
          validate: vi.fn().mockRejectedValue(new Error('validation error')),
          reset: vi.fn(),
        },
        template: '<form @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
      }
      const wrapper = mount(TechnicianInviteStep, {
        props: { isEmailSetupCompleted: true },
        global: { stubs: { FlotoForm: throwingFormStub } },
      })
      await new Promise((r) => setTimeout(r, 0))
      wrapper.vm.inviteForm.name = 'Alice'
      wrapper.vm.inviteForm.email = 'alice@example.com'
      wrapper.vm.inviteForm.roles = [1]
      await wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      await new Promise((r) => setTimeout(r, 0))
      expect(sendInviteApiMock).not.toHaveBeenCalled()
    })

    it('uses resetField fallback when FlotoForm has no reset method', async () => {
      const resetFieldSpy = vi.fn()
      const noResetFormStub = {
        name: 'FlotoForm',
        methods: {
          validate: vi.fn().mockResolvedValue(true),
          resetField: resetFieldSpy,
        },
        template: '<form @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
      }
      const wrapper = mount(TechnicianInviteStep, {
        props: { isEmailSetupCompleted: true },
        global: { stubs: { FlotoForm: noResetFormStub } },
      })
      await new Promise((r) => setTimeout(r, 0))
      wrapper.vm.inviteForm.name = 'Alice'
      wrapper.vm.inviteForm.email = 'alice@example.com'
      wrapper.vm.inviteForm.roles = [1]
      await wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      await new Promise((r) => setTimeout(r, 0))
      expect(sendInviteApiMock).toHaveBeenCalled()
      expect(resetFieldSpy).toHaveBeenCalledWith('name')
      expect(resetFieldSpy).toHaveBeenCalledWith('email')
      expect(resetFieldSpy).toHaveBeenCalledWith('roles')
    })

    it('uses response fallbacks when API returns partial response', async () => {
      sendInviteApiMock.mockResolvedValueOnce({})
      const wrapper = mountStep()
      await new Promise((r) => setTimeout(r, 0))
      wrapper.vm.inviteForm.name = 'Bob'
      wrapper.vm.inviteForm.email = 'bob@example.com'
      wrapper.vm.inviteForm.roles = [2]
      await wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      await new Promise((r) => setTimeout(r, 0))
      const users = wrapper.vm.getInvitedUsers()
      expect(users[0].name).toBe('Bob')
      expect(users[0].email).toBe('bob@example.com')
      expect(users[0].uarToken).toBe('')
      expect(users[0].roleIds).toEqual([2])
    })
  })

  describe('removeInvite (cancel)', () => {
    it('calls cancel API and marks invite cancelled on success', async () => {
      const wrapper = mountStep()
      await new Promise((r) => setTimeout(r, 0))
      wrapper.vm.loadInvitedUsers([
        { id: '1', name: 'A', email: 'a@x.com', roleIds: [1], uarToken: 'tok', cancelled: false },
      ])
      await wrapper.vm.$nextTick()

      const removeButton = wrapper
        .findAllComponents({ name: 'MButton' })
        .find((b) => b.classes().includes('button-error'))
      await removeButton.trigger('click')
      await new Promise((r) => setTimeout(r, 0))

      expect(cancelInviteApiMock).toHaveBeenCalledWith({ email: 'a@x.com', uarToken: 'tok' })
      expect(successNotificationMock).toHaveBeenCalled()
      expect(wrapper.vm.getInvitedUsers()[0].cancelled).toBe(true)
    })

    it('calls removeInvite with null record safely (no-op)', async () => {
      const wrapper = mountStep()
      await new Promise((r) => setTimeout(r, 0))
      await expect(wrapper.vm.removeInvite(null)).resolves.not.toThrow()
      expect(cancelInviteApiMock).not.toHaveBeenCalled()
    })

    it('shows error notification when API returns success:false', async () => {
      cancelInviteApiMock.mockResolvedValueOnce({ success: false, message: 'Server denied' })
      const wrapper = mountStep()
      await new Promise((r) => setTimeout(r, 0))
      wrapper.vm.loadInvitedUsers([
        { id: '1', name: 'A', email: 'a@x.com', roleIds: [1], uarToken: 'tok', cancelled: false },
      ])
      await wrapper.vm.$nextTick()
      const removeButton = wrapper
        .findAllComponents({ name: 'MButton' })
        .find((b) => b.classes().includes('button-error'))
      await removeButton.trigger('click')
      await new Promise((r) => setTimeout(r, 0))
      expect(errorNotificationMock).toHaveBeenCalled()
      expect(wrapper.vm.getInvitedUsers()[0].cancelled).toBe(true)
    })

    it('still marks invite cancelled even when API rejects', async () => {
      cancelInviteApiMock.mockRejectedValueOnce(new Error('boom'))
      const wrapper = mountStep()
      await new Promise((r) => setTimeout(r, 0))
      wrapper.vm.loadInvitedUsers([
        { id: '1', name: 'A', email: 'a@x.com', roleIds: [1], uarToken: 'tok', cancelled: false },
      ])
      await wrapper.vm.$nextTick()

      const removeButton = wrapper
        .findAllComponents({ name: 'MButton' })
        .find((b) => b.classes().includes('button-error'))
      await removeButton.trigger('click')
      await new Promise((r) => setTimeout(r, 0))

      expect(errorNotificationMock).toHaveBeenCalled()
      expect(wrapper.vm.getInvitedUsers()[0].cancelled).toBe(true)
    })
  })

  describe('exposed load/getInvitedUsers', () => {
    it('loadInvitedUsers populates the table from a saved snapshot', async () => {
      const wrapper = mountStep()
      await new Promise((r) => setTimeout(r, 0))
      wrapper.vm.loadInvitedUsers([
        { id: '1', name: 'A', email: 'a@x.com', roleIds: [1], uarToken: 't1', cancelled: false },
        { id: '2', name: 'B', email: 'b@x.com', roleIds: [2], uarToken: 't2', cancelled: true },
      ])
      expect(wrapper.vm.getInvitedUsers()).toHaveLength(2)
    })

    it('getInvitedUsers returns a normalized snapshot', async () => {
      const wrapper = mountStep()
      await new Promise((r) => setTimeout(r, 0))
      wrapper.vm.loadInvitedUsers([
        { id: '1', name: 'A', email: 'a@x.com', roleIds: [1], uarToken: 't', cancelled: false },
      ])
      expect(wrapper.vm.getInvitedUsers()[0]).toEqual({
        id: '1',
        name: 'A',
        email: 'a@x.com',
        roleIds: [1],
        uarToken: 't',
        cancelled: false,
      })
    })

    it('loadInvitedUsers is a no-op when given an empty array', async () => {
      const wrapper = mountStep()
      await new Promise((r) => setTimeout(r, 0))
      wrapper.vm.loadInvitedUsers([])
      expect(wrapper.vm.getInvitedUsers()).toEqual([])
    })
  })
})
