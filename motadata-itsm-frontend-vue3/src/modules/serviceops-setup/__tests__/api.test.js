/**
 * Test type: Unit
 * Covers: every export of api.js — HTTP method/URL/payload/response transform,
 * including the catch-fallback in getProductWizardApi.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import api from '@api'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => `t:${key}`),
}))

vi.mock('@/data/serviceops-setup', () => ({
  transformProductWizard: vi.fn((d) => ({ wizard: d ?? null })),
  transformProductWizardForServer: vi.fn((d) => ({ server: d })),
  transformTechnicianInvite: vi.fn((d) => ({ invite: d })),
  transformTechnicianInviteForServer: vi.fn((d) => ({ serverInvite: d })),
}))

import {
  getProductWizardApi,
  updateProductWizardApi,
  sendTechnicianInviteApi,
  cancelTechnicianInviteApi,
} from '../api.js'
import {
  transformProductWizard,
  transformProductWizardForServer,
  transformTechnicianInvite,
  transformTechnicianInviteForServer,
} from '@/data/serviceops-setup'

describe('serviceops-setup API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getProductWizardApi', () => {
    it('GETs /tenant-setup/product-wizard with notify:false', async () => {
      api.get.mockResolvedValueOnce({ data: { foo: 'bar' } })
      await getProductWizardApi()
      expect(api.get).toHaveBeenCalledWith('/tenant-setup/product-wizard', { notify: false })
    })

    it('passes data.data through transformProductWizard', async () => {
      api.get.mockResolvedValueOnce({ data: { 'step-1-welcome': { status: 'completed' } } })
      const res = await getProductWizardApi()
      expect(transformProductWizard).toHaveBeenCalledWith({
        'step-1-welcome': { status: 'completed' },
      })
      expect(res).toEqual({ wizard: { 'step-1-welcome': { status: 'completed' } } })
    })

    it('falls back to transformProductWizard() on error (no arg)', async () => {
      api.get.mockRejectedValueOnce(new Error('network'))
      const res = await getProductWizardApi()
      expect(transformProductWizard).toHaveBeenCalledWith()
      expect(res).toEqual({ wizard: null })
    })
  })

  describe('updateProductWizardApi', () => {
    it('POSTs to /tenant-setup/product-wizard with transformed payload and success message', async () => {
      api.post.mockResolvedValueOnce({})
      await updateProductWizardApi({ 'step-2-branding': { status: 'completed' } })
      expect(transformProductWizardForServer).toHaveBeenCalledWith({
        'step-2-branding': { status: 'completed' },
      })
      expect(api.post).toHaveBeenCalledWith(
        '/tenant-setup/product-wizard',
        { data: { server: { 'step-2-branding': { status: 'completed' } } } },
        expect.objectContaining({
          notify: false,
          message: expect.stringContaining('setup_progress_saved_successfully'),
        })
      )
    })
  })

  describe('sendTechnicianInviteApi', () => {
    it('POSTs to /tenant-setup/technician-invite/send with server-transformed payload', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await sendTechnicianInviteApi({ name: 'Alice', email: 'a@example.com' })
      expect(transformTechnicianInviteForServer).toHaveBeenCalledWith({
        name: 'Alice',
        email: 'a@example.com',
      })
      expect(api.post).toHaveBeenCalledWith(
        '/tenant-setup/technician-invite/send',
        { serverInvite: { name: 'Alice', email: 'a@example.com' } },
        expect.objectContaining({
          notify: true,
          message: expect.stringContaining('invitation_sent_successfully'),
        })
      )
    })

    it('transforms the response through transformTechnicianInvite', async () => {
      api.post.mockResolvedValueOnce({ id: 9, name: 'A' })
      const res = await sendTechnicianInviteApi({ email: 'a@x.com' })
      expect(transformTechnicianInvite).toHaveBeenCalledWith({ id: 9, name: 'A' })
      expect(res).toEqual({ invite: { id: 9, name: 'A' } })
    })
  })

  describe('cancelTechnicianInviteApi', () => {
    it('POSTs to /tenant-setup/technician-invite/cancel with notify:false', async () => {
      api.post.mockResolvedValueOnce({})
      await cancelTechnicianInviteApi({ email: 'a@x.com', uarToken: 'tok' })
      expect(transformTechnicianInviteForServer).toHaveBeenCalledWith({
        email: 'a@x.com',
        uarToken: 'tok',
      })
      expect(api.post).toHaveBeenCalledWith(
        '/tenant-setup/technician-invite/cancel',
        { serverInvite: { email: 'a@x.com', uarToken: 'tok' } },
        expect.objectContaining({
          notify: false,
          message: expect.stringContaining('invitation_cancelled_successfully'),
        })
      )
    })
  })
})
