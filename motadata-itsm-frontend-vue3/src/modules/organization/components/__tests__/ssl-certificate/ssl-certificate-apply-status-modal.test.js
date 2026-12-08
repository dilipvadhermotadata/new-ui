import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref, nextTick } from 'vue'

const poll = {
  status: ref(null),
  polling: ref(false),
  expired: ref(false),
  pollError: ref(false),
  start: vi.fn(),
  reset: vi.fn(),
}

vi.mock('../../../composables/useSslCertificateApplyStatusPoll', () => ({
  useSslCertificateApplyStatusPoll: () => poll,
}))

vi.mock('../../../composables/useSslCertificateDisplay', () => ({
  useSslCertificateDisplay: () => ({
    serviceTypeLabel: (t) => `label(${t})`,
    tagStyle: (color) => ({ background: color }),
  }),
}))

import ApplyStatusModal from '../../ssl-certificate/ssl-certificate-apply-status-modal.vue'

const MModalStub = {
  name: 'MModal',
  props: ['open', 'closable'],
  template: '<div class="stub-MModal"><slot name="title" /><slot /><slot name="footer" /></div>',
}

const mountModal = (props = {}) =>
  mount(ApplyStatusModal, {
    props: { open: true, applyUuid: 'uuid-1', ...props },
    global: { stubs: { MModal: MModalStub } },
  })

const state = (wrapper) => wrapper.vm.$.setupState

const resetPoll = () => {
  poll.status.value = null
  poll.polling.value = false
  poll.expired.value = false
  poll.pollError.value = false
}

describe('SslCertificateApplyStatusModal', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    resetPoll()
  })

  describe('polling lifecycle', () => {
    it('resets then starts polling when opened with an apply uuid', () => {
      mountModal()
      expect(poll.reset).toHaveBeenCalled()
      expect(poll.start).toHaveBeenCalledWith('uuid-1')
    })

    it('does not start polling while closed', () => {
      mountModal({ open: false })
      expect(poll.start).not.toHaveBeenCalled()
    })

    it('does not start polling without an apply uuid', () => {
      mountModal({ applyUuid: '' })
      expect(poll.start).not.toHaveBeenCalled()
    })

    it('restarts for a new apply uuid, e.g. after a retry', async () => {
      const wrapper = mountModal()
      poll.start.mockClear()
      await wrapper.setProps({ applyUuid: 'uuid-2' })
      expect(poll.start).toHaveBeenCalledWith('uuid-2')
    })

    it('emits completed once polling flips from true to false', async () => {
      poll.polling.value = true
      const wrapper = mountModal()

      poll.status.value = { state: 'success', services: [] }
      poll.polling.value = false
      await nextTick()

      expect(wrapper.emitted('completed')).toEqual([[{ state: 'success', services: [] }]])
    })

    it('does not emit completed while polling is still running', async () => {
      poll.polling.value = true
      const wrapper = mountModal()
      poll.status.value = { state: 'applying', services: [] }
      await nextTick()
      expect(wrapper.emitted('completed')).toBeUndefined()
    })

    it('emits completed on the expiry path too, so the parent still refreshes', async () => {
      poll.polling.value = true
      const wrapper = mountModal()
      poll.expired.value = true
      poll.polling.value = false
      await nextTick()
      expect(wrapper.emitted('completed')).toHaveLength(1)
    })
  })

  describe('phase', () => {
    it('is applying while polling', () => {
      poll.polling.value = true
      expect(state(mountModal()).phase).toBe('applying')
    })

    it('is result once polling stops', () => {
      poll.polling.value = false
      expect(state(mountModal()).phase).toBe('result')
    })

    it('keeps the modal non-closable while applying', () => {
      poll.polling.value = true
      expect(mountModal().findComponent({ name: 'MModal' }).props('closable')).toBe(false)
    })

    it('allows closing once the run finishes', () => {
      poll.polling.value = false
      expect(mountModal().findComponent({ name: 'MModal' }).props('closable')).toBe(true)
    })

    it('refuses to close mid-apply, so the user cannot lose the run', () => {
      poll.polling.value = true
      const wrapper = mountModal()
      state(wrapper).handleClose()
      expect(wrapper.emitted('update:open')).toBeUndefined()
    })

    it('closes once the run has finished', () => {
      poll.polling.value = false
      const wrapper = mountModal()
      state(wrapper).handleClose()
      expect(wrapper.emitted('update:open')).toEqual([[false]])
    })
  })

  describe('displayedServices', () => {
    it('passes services through untouched while still applying', () => {
      poll.status.value = {
        state: 'applying',
        services: [{ serviceType: 'web_server', status: 'applying' }],
      }
      expect(state(mountModal()).displayedServices).toEqual([
        { serviceType: 'web_server', status: 'applying' },
      ])
    })

    it('normalises a torn-write applying row to active once the overall state is success', () => {
      poll.status.value = {
        state: 'success',
        services: [
          { serviceType: 'web_server', status: 'applying' },
          { serviceType: 'rdp', status: 'pending' },
        ],
      }
      expect(state(mountModal()).displayedServices.map((s) => s.status)).toEqual([
        'active',
        'active',
      ])
    })

    it('leaves already-active rows alone on success', () => {
      poll.status.value = {
        state: 'success',
        services: [{ serviceType: 'web_server', status: 'active' }],
      }
      expect(state(mountModal()).displayedServices[0].status).toBe('active')
    })

    it('never rewrites a failed row, even on an overall success', () => {
      poll.status.value = {
        state: 'success',
        services: [{ serviceType: 'rdp', status: 'failed' }],
      }
      expect(state(mountModal()).displayedServices[0].status).toBe('failed')
    })

    it('does not normalise on a partial result — an applying row stays visible', () => {
      poll.status.value = {
        state: 'partial',
        services: [{ serviceType: 'rdp', status: 'applying' }],
      }
      expect(state(mountModal()).displayedServices[0].status).toBe('applying')
    })

    it('is empty when there is no status yet', () => {
      poll.status.value = null
      expect(state(mountModal()).displayedServices).toEqual([])
    })
  })

  describe('per-service presentation', () => {
    it.each([
      ['active', 'check-circle'],
      ['failed', 'exclamation-triangle'],
      ['applying', 'spinner'],
      ['pending', 'dot-circle'],
    ])('maps %s status to the %s icon', (status, icon) => {
      expect(state(mountModal()).serviceStatusIcon(status)).toBe(icon)
    })

    it('falls back to the pending icon for an unknown status', () => {
      expect(state(mountModal()).serviceStatusIcon('weird')).toBe('dot-circle')
    })

    it('labels each status distinctly', () => {
      const { serviceStatusLabel } = state(mountModal())
      const labels = ['active', 'failed', 'applying', 'pending'].map(serviceStatusLabel)
      expect(new Set(labels).size).toBe(4)
    })
  })

  describe('result banner', () => {
    it('shows a success alert when everything applied', () => {
      poll.status.value = { state: 'success', services: [] }
      expect(mountModal().html()).toContain('ssl_certificate_applied_successfully')
    })

    it('shows a warning, not an error, for a partial apply', () => {
      poll.status.value = { state: 'partial', services: [] }
      const html = mountModal().html()
      expect(html).toContain('ssl_certificate_apply_partial')
      expect(html).not.toContain('ssl_certificate_apply_failed')
    })

    it('shows an error alert when nothing went live', () => {
      poll.status.value = { state: 'failed', services: [] }
      expect(mountModal().html()).toContain('ssl_certificate_apply_failed')
    })

    it('surfaces the expiry notice when the apply status was evicted', () => {
      poll.expired.value = true
      expect(mountModal().html()).toContain('ssl_certificate_apply_status_expired')
    })

    it('surfaces a poll error when the status could not be reached', () => {
      poll.pollError.value = true
      expect(mountModal().html()).toContain('unable_to_check_apply_status')
    })

    it('titles the result generically when the run expired rather than claiming success', () => {
      poll.expired.value = true
      expect(state(mountModal()).resultTitle).toBe('apply_status')
    })
  })
})
