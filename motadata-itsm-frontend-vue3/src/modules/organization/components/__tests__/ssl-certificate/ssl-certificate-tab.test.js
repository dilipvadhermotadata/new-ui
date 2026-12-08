import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('../../../ssl-certificate-api', () => ({
  getSslCertificateApi: vi.fn(),
  retrySslCertificateApi: vi.fn(),
}))

import { getSslCertificateApi, retrySslCertificateApi } from '../../../ssl-certificate-api'
import SslCertificateTab from '../../ssl-certificate/ssl-certificate-tab.vue'

const certificate = { id: 1, subjectCommonName: '*.example.com' }
const appliedTo = [{ serviceType: 'web_server', status: 'active', appliedAt: 10 }]

const mountTab = () => mount(SslCertificateTab)
const setup = (wrapper) => wrapper.vm.$.setupState
const state = (wrapper) => setup(wrapper).state

describe('SslCertificateTab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getSslCertificateApi.mockResolvedValue({ certificate, appliedTo })
    retrySslCertificateApi.mockResolvedValue({ applyUuid: 'retry-uuid' })
  })

  describe('initial load', () => {
    it('fetches the certificate on mount', async () => {
      mountTab()
      await flushPromises()
      expect(getSslCertificateApi).toHaveBeenCalledTimes(1)
    })

    it('shows the skeleton during the first load only', async () => {
      const wrapper = mountTab()
      expect(state(wrapper).loading).toBe(true)
      await flushPromises()
      expect(state(wrapper).loading).toBe(false)
    })

    it('populates certificate and appliedTo', async () => {
      const wrapper = mountTab()
      await flushPromises()
      expect(state(wrapper).certificate).toEqual(certificate)
      expect(state(wrapper).appliedTo).toEqual(appliedTo)
    })

    it('clears the skeleton even when the request fails', async () => {
      const swallow = () => {}
      process.on('unhandledRejection', swallow)
      try {
        getSslCertificateApi.mockRejectedValueOnce(new Error('boom'))
        const wrapper = mountTab()
        await flushPromises()
        await flushPromises()
        expect(state(wrapper).loading).toBe(false)
      } finally {
        process.off('unhandledRejection', swallow)
      }
    })
  })

  describe('empty vs configured', () => {
    it('renders the empty state when no certificate is configured', async () => {
      getSslCertificateApi.mockResolvedValueOnce({ certificate: null, appliedTo: [] })
      const wrapper = mountTab()
      await flushPromises()

      expect(wrapper.findComponent({ name: 'SslCertificateEmptyState' }).exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'SslCertificateDetail' }).exists()).toBe(false)
    })

    it('renders the detail panel once a certificate exists', async () => {
      const wrapper = mountTab()
      await flushPromises()

      expect(wrapper.findComponent({ name: 'SslCertificateDetail' }).exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'SslCertificateEmptyState' }).exists()).toBe(false)
    })

    it('does not mount the expiry alerts modal without a certificate', async () => {
      getSslCertificateApi.mockResolvedValueOnce({ certificate: null, appliedTo: [] })
      const wrapper = mountTab()
      await flushPromises()
      expect(wrapper.findComponent({ name: 'SslExpiryAlertsModal' }).exists()).toBe(false)
    })
  })

  describe('background refresh keeps the skeleton down', () => {
    // Flipping `loading` would unmount the apply-status modal and restart polling,
    // which re-fires `completed` and loops. The refresh after an apply must be silent.
    it('does not raise the skeleton when refreshing after an apply completes', async () => {
      const wrapper = mountTab()
      await flushPromises()

      setup(wrapper).handleApplyStatusCompleted()
      expect(state(wrapper).loading).toBe(false)
      await flushPromises()
      expect(state(wrapper).loading).toBe(false)
    })

    it('still refetches on that silent refresh', async () => {
      const wrapper = mountTab()
      await flushPromises()
      getSslCertificateApi.mockClear()

      setup(wrapper).handleApplyStatusCompleted()
      await flushPromises()
      expect(getSslCertificateApi).toHaveBeenCalledTimes(1)
    })

    it('leaves the apply-status modal mounted across the refresh', async () => {
      const wrapper = mountTab()
      await flushPromises()

      setup(wrapper).handleApplied({ applyUuid: 'uuid-9' })
      await flushPromises()
      setup(wrapper).handleApplyStatusCompleted()
      await flushPromises()

      expect(wrapper.findComponent({ name: 'SslCertificateApplyStatusModal' }).exists()).toBe(true)
    })
  })

  describe('apply flow', () => {
    it('opens the status modal with the returned apply uuid', async () => {
      const wrapper = mountTab()
      await flushPromises()

      setup(wrapper).handleApplied({ applyUuid: 'uuid-9' })
      expect(state(wrapper).activeApplyUuid).toBe('uuid-9')
      expect(state(wrapper).isApplyStatusModalOpen).toBe(true)
    })
  })

  describe('retry flow', () => {
    it('marks the service as retrying, then clears it', async () => {
      let resolve
      retrySslCertificateApi.mockReturnValueOnce(new Promise((r) => (resolve = r)))
      const wrapper = mountTab()
      await flushPromises()

      setup(wrapper).handleRetry('rdp')
      expect(state(wrapper).retryingServiceType).toBe('rdp')

      resolve({ applyUuid: 'retry-uuid' })
      await flushPromises()
      expect(state(wrapper).retryingServiceType).toBe('')
    })

    it('calls the retry endpoint with the service type', async () => {
      const wrapper = mountTab()
      await flushPromises()

      setup(wrapper).handleRetry('web_server')
      await flushPromises()
      expect(retrySslCertificateApi).toHaveBeenCalledWith('web_server')
    })

    it('opens the status modal for the retry run', async () => {
      const wrapper = mountTab()
      await flushPromises()

      setup(wrapper).handleRetry('rdp')
      await flushPromises()

      expect(state(wrapper).activeApplyUuid).toBe('retry-uuid')
      expect(state(wrapper).isApplyStatusModalOpen).toBe(true)
    })

    it('clears the retrying flag when the retry request fails', async () => {
      const swallow = () => {}
      process.on('unhandledRejection', swallow)
      try {
        retrySslCertificateApi.mockRejectedValueOnce(new Error('boom'))
        const wrapper = mountTab()
        await flushPromises()

        setup(wrapper).handleRetry('rdp')
        await flushPromises()
        await flushPromises()

        expect(state(wrapper).retryingServiceType).toBe('')
        expect(state(wrapper).isApplyStatusModalOpen).toBe(false)
      } finally {
        process.off('unhandledRejection', swallow)
      }
    })
  })

  describe('expiry alerts', () => {
    it('swaps in the updated certificate without refetching', async () => {
      const wrapper = mountTab()
      await flushPromises()
      getSslCertificateApi.mockClear()

      setup(wrapper).handleAlertsUpdated({ id: 1, alertEmails: ['new@example.com'] })
      expect(state(wrapper).certificate.alertEmails).toEqual(['new@example.com'])
      expect(getSslCertificateApi).not.toHaveBeenCalled()
    })
  })

  describe('drawers and modals', () => {
    it('starts with every overlay closed', async () => {
      const wrapper = mountTab()
      await flushPromises()
      const s = state(wrapper)
      expect(s.isUploadModalOpen).toBe(false)
      expect(s.isApplyStatusModalOpen).toBe(false)
      expect(s.isExpiryAlertsOpen).toBe(false)
      expect(s.isAuditDrawerOpen).toBe(false)
    })

    it('renders the audit log drawer', async () => {
      const wrapper = mountTab()
      await flushPromises()
      expect(wrapper.findComponent({ name: 'SslAuditLogDrawer' }).exists()).toBe(true)
    })
  })
})
