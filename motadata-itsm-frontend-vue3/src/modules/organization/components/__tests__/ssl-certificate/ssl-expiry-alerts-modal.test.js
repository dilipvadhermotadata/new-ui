import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('../../../ssl-certificate-api', () => ({
  updateSslCertificateAlertsApi: vi.fn(() => Promise.resolve({ id: 1, updated: true })),
}))

import { updateSslCertificateAlertsApi } from '../../../ssl-certificate-api'
import ExpiryAlertsModal from '../../ssl-certificate/ssl-expiry-alerts-modal.vue'

const certificate = {
  id: 42,
  alertEmails: ['ops@example.com'],
  enabledThresholdDays: [90, 30],
}

// The global MModal stub renders only the default slot, so the footer buttons never mount.
// Declare a local stub that renders title/default/footer.
const MModalStub = {
  name: 'MModal',
  props: ['open'],
  template: '<div class="stub-MModal"><slot name="title" /><slot /><slot name="footer" /></div>',
}

const mountModal = (props = {}) =>
  mount(ExpiryAlertsModal, {
    props: { open: true, certificate, ...props },
    global: { stubs: { MModal: MModalStub } },
  })

const state = (wrapper) => wrapper.vm.$.setupState
const thresholdItem = (wrapper) => wrapper.findAllComponents({ name: 'FlotoFormItem' })[1]

describe('SslExpiryAlertsModal', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('form seeding', () => {
    it('seeds emails and thresholds from the certificate', () => {
      const { formData } = state(mountModal())
      expect(formData.alertEmails).toEqual(['ops@example.com'])
      expect(formData.enabledThresholdDays).toEqual([90, 30])
    })

    it('deep-clones so edits do not mutate the certificate prop', () => {
      const wrapper = mountModal()
      state(wrapper).formData.alertEmails.push('extra@example.com')
      state(wrapper).formData.enabledThresholdDays.push(7)
      expect(certificate.alertEmails).toEqual(['ops@example.com'])
      expect(certificate.enabledThresholdDays).toEqual([90, 30])
    })

    it('tolerates a certificate with no alerts configured yet', () => {
      const { formData } = state(mountModal({ certificate: { id: 1 } }))
      expect(formData.alertEmails).toEqual([])
      expect(formData.enabledThresholdDays).toEqual([])
    })

    it('re-seeds from the certificate each time the modal reopens', async () => {
      const wrapper = mountModal({ open: false })
      state(wrapper).formData.enabledThresholdDays = []
      await wrapper.setProps({ open: true })
      expect(state(wrapper).formData.enabledThresholdDays).toEqual([90, 30])
    })

    it('does not re-seed while the modal stays open', async () => {
      const wrapper = mountModal()
      state(wrapper).formData.enabledThresholdDays = [7]
      await wrapper.setProps({ certificate: { ...certificate, enabledThresholdDays: [90] } })
      expect(state(wrapper).formData.enabledThresholdDays).toEqual([7])
    })
  })

  describe('threshold checkboxes', () => {
    it('offers 90, 30, 7 days and on-expiry', () => {
      expect(state(mountModal()).thresholds.map((t) => t.days)).toEqual([90, 30, 7, 0])
    })

    it('renders one checkbox per threshold', () => {
      expect(mountModal().findAllComponents({ name: 'MCheckbox' })).toHaveLength(4)
    })

    it('checks exactly the thresholds already enabled', () => {
      const checked = mountModal()
        .findAllComponents({ name: 'MCheckbox' })
        .map((c) => c.attributes('checked'))
      expect(checked).toEqual(['true', 'true', 'false', 'false'])
    })

    it('adds a threshold when checked', () => {
      const wrapper = mountModal()
      state(wrapper).toggleThreshold(7, true)
      expect(state(wrapper).formData.enabledThresholdDays).toContain(7)
    })

    it('removes a threshold when unchecked', () => {
      const wrapper = mountModal()
      state(wrapper).toggleThreshold(90, false)
      expect(state(wrapper).formData.enabledThresholdDays).not.toContain(90)
      expect(state(wrapper).formData.enabledThresholdDays).toContain(30)
    })

    it('does not duplicate an already-enabled threshold', () => {
      const wrapper = mountModal()
      state(wrapper).toggleThreshold(90, true)
      expect(state(wrapper).formData.enabledThresholdDays.filter((d) => d === 90)).toHaveLength(1)
    })

    it('handles the on-expiry (0 days) threshold, which is falsy', () => {
      const wrapper = mountModal()
      state(wrapper).toggleThreshold(0, true)
      expect(state(wrapper).formData.enabledThresholdDays).toContain(0)
      state(wrapper).toggleThreshold(0, false)
      expect(state(wrapper).formData.enabledThresholdDays).not.toContain(0)
    })

    it('unchecking the last threshold is allowed — validation reports it, not the toggle', () => {
      const wrapper = mountModal({ certificate: { id: 1, enabledThresholdDays: [90] } })
      state(wrapper).toggleThreshold(90, false)
      expect(state(wrapper).formData.enabledThresholdDays).toEqual([])
    })
  })

  describe('required validation uses the standard form layer', () => {
    it('wraps the thresholds in a FlotoFormItem bound to the same ref', () => {
      const item = thresholdItem(mountModal())
      expect(item.exists()).toBe(true)
      expect(item.attributes('rules')).toBe('required|array_min_length:1')
    })

    it('gives the thresholds a real form label instead of a styled div', () => {
      const item = thresholdItem(mountModal())
      expect(item.attributes('label')).toBe('notify_me_at')
      expect(item.attributes('validation-label')).toBe('notify_me_at')
    })

    it('no longer renders the non-standard uppercase pseudo-label', () => {
      expect(mountModal().html()).not.toContain('uppercase')
    })

    it('marks the emails field required too', () => {
      const emailsItem = mountModal().findAllComponents({ name: 'FlotoFormItem' })[0]
      expect(emailsItem.attributes('rules')).toBe('required')
    })

    it('does not disable Save — submission is validated, not blocked', () => {
      const save = mountModal().findAllComponents({ name: 'MButton' })[1]
      expect(save.attributes('disabled')).toBeUndefined()
    })

    it('shows no error message before the user interacts', () => {
      expect(mountModal().find('.text-error').exists()).toBe(false)
    })
  })

  describe('save', () => {
    it('patches the certificate with its id and the edited form data', async () => {
      const wrapper = mountModal()
      state(wrapper).handleSave()
      await flushPromises()

      expect(updateSslCertificateAlertsApi).toHaveBeenCalledWith(42, {
        alertEmails: ['ops@example.com'],
        enabledThresholdDays: [90, 30],
      })
    })

    it('emits the updated certificate and closes on success', async () => {
      const wrapper = mountModal()
      state(wrapper).handleSave()
      await flushPromises()

      expect(wrapper.emitted('updated')).toEqual([[{ id: 1, updated: true }]])
      expect(wrapper.emitted('update:open')).toEqual([[false]])
    })

    it('flags processing while in flight and clears it after', async () => {
      let resolve
      updateSslCertificateAlertsApi.mockReturnValueOnce(new Promise((r) => (resolve = r)))
      const wrapper = mountModal()

      state(wrapper).handleSave()
      await flushPromises()
      expect(state(wrapper).processing).toBe(true)

      resolve({ id: 1 })
      await flushPromises()
      expect(state(wrapper).processing).toBe(false)
    })

    it('clears processing and stays open when the request fails', async () => {
      const swallow = () => {}
      process.on('unhandledRejection', swallow)
      try {
        updateSslCertificateAlertsApi.mockRejectedValueOnce(new Error('boom'))
        const wrapper = mountModal()
        state(wrapper).handleSave()
        await flushPromises()
        await flushPromises()

        expect(state(wrapper).processing).toBe(false)
        expect(wrapper.emitted('updated')).toBeUndefined()
        expect(wrapper.emitted('update:open')).toBeUndefined()
      } finally {
        process.off('unhandledRejection', swallow)
      }
    })
  })

  describe('cancel', () => {
    it('closes without saving', () => {
      const wrapper = mountModal()
      state(wrapper).handleCancel()
      expect(wrapper.emitted('update:open')).toEqual([[false]])
      expect(updateSslCertificateAlertsApi).not.toHaveBeenCalled()
    })
  })

  describe('modal wiring', () => {
    it('drives the modal with :open, not the removed AntD v3 :visible', () => {
      const modal = mountModal().findComponent({ name: 'MModal' })
      expect(modal.props('open')).toBe(true)
      expect(modal.attributes('visible')).toBeUndefined()
    })

    it('reflects a closed modal through the same prop', () => {
      const modal = mountModal({ open: false }).findComponent({ name: 'MModal' })
      expect(modal.props('open')).toBe(false)
    })
  })
})
