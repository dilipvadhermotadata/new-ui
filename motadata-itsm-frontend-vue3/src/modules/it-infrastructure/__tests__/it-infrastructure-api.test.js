import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({}),
    post: vi.fn().mockResolvedValue({ objectList: [], totalCount: 0 }),
    patch: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
  },
}))

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: () => (k) => k,
  getRootPluaralTranslator: () => (k) => k,
  getModuleTranslator: () => (k) => k,
  getModulePluaralTranslator: () => (k) => k,
}))

vi.mock('@/utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
  isLoggedIn: vi.fn(() => true),
}))

vi.mock('@ui', () => ({
  errorNotification: vi.fn(),
  successNotification: vi.fn(),
}))

vi.mock('@/data/it-infrastructure', () => ({
  transformIncomingEmailConfigForServer: vi.fn((d) => ({
    ...d,
    _forServer: 'incomingEmail',
  })),
  transformIncomingEmailConfig: vi.fn((d) => ({
    ...d,
    _transformed: 'incomingEmail',
  })),
  transformOutgoingEmailConfig: vi.fn((d) => ({
    ...d,
    _transformed: 'outgoingEmail',
  })),
  transformOutgoingEmailConfigForServer: vi.fn((d) => ({
    ...d,
    _forServer: 'outgoingEmail',
  })),
  transformSupportPortalConfig: vi.fn((d) => ({
    ...d,
    _transformed: 'supportPortal',
  })),
  transformSupportPortalConfigForServer: vi.fn((d) => ({
    ...d,
    _forServer: 'supportPortal',
  })),
  transformChatConfig: vi.fn((d) => ({ ...d, _transformed: 'chat' })),
  transformChatConfigForServer: vi.fn((d) => ({
    ...d,
    _forServer: 'chat',
  })),
  transformQuestions: vi.fn((d) => ({ ...d, _transformed: 'question' })),
  transformQuestionsForServer: vi.fn((d) => ({
    ...d,
    _forServer: 'question',
  })),
  transformSupportData: vi.fn((d) => ({
    ...d,
    _transformed: 'supportData',
  })),
  transformOutfoingEmailRuleConfigForServer: vi.fn((d) => ({
    ...d,
    _forServer: 'outgoingRule',
  })),
  transformOutfoingEmailRuleConfig: vi.fn((d) => ({
    ...d,
    _transformed: 'outgoingRule',
  })),
  transformIncomingEmailRuleConfig: vi.fn((d) => ({
    ...d,
    _transformed: 'incomingRule',
  })),
  transformIncomingEmailRuleConfigForServer: vi.fn((d) => ({
    ...d,
    _forServer: 'incomingRule',
  })),
}))

vi.mock('@/data/workflow', () => ({
  transformSupportData: vi.fn((d) => ({
    ...d,
    _transformed: 'workflowSupport',
  })),
}))

import api from '@/api'
import { errorNotification, successNotification } from '@ui'
import { isLoggedIn, isPortalLogin } from '@/utils/auth'
import {
  testOutgoingEmailConfigApi,
  getQuestionsApi,
  deleteQuestionApi,
  updateQuestionApi,
  createQuestionApi,
  testIncomingEmailConfigApi,
  getIncomingEmailConfigsApi,
  createIncomingEmailConfigApi,
  getIncomingEmailConfigApi,
  updateIncomingEmailConfigApi,
  deleteIncomingEmailConfigApi,
  getSupportPortalConfigApi,
  updateSupportPortalConfigApi,
  getChatConfigApi,
  updateChatConfigApi,
  getApplicableActionTypeDataApi,
  getOutgoingEmailConfigApi,
  getOutgoingEmailConfigsApi,
  createOutgoingEmailConfigApi,
  updateOutgoingEmailConfigApi,
  deleteOutgoingEmailConfigApi,
  getOutgoingRuleEmailConfigApi,
  updateOutgoingEmailRulesApi,
  getOutgoingEmailRulesApi,
  getIncomingRuleEmailConfigApi,
  updateIncomingEmailRulesApi,
  getIncomingEmailRulesApi,
} from '../it-infrastructure-api.js'
import { transformSupportPortalConfig } from '@/data/it-infrastructure'
// Real crypto (not mocked) so the EncryptedRest tests exercise the actual decrypt path
import { getEncryptedPassword } from '@/utils/password'

const encryptedRest = (obj) => ({ data: getEncryptedPassword(JSON.stringify(obj)) })

describe('it-infrastructure-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ── testOutgoingEmailConfigApi ──
  describe('testOutgoingEmailConfigApi', () => {
    it('calls POST /email/outgoing/testconnection', async () => {
      api.post.mockResolvedValueOnce({})
      await testOutgoingEmailConfigApi({ mailAddress: 'a@b.com', id: 1 })
      expect(api.post).toHaveBeenCalledWith(
        '/email/outgoing/testconnection',
        { mailAddress: 'a@b.com', id: 1 },
        { notify: false }
      )
    })

    it('shows success notification and resolves with data on non-FAILED response', async () => {
      const response = { state: 'SUCCESS' }
      api.post.mockResolvedValueOnce(response)
      const result = await testOutgoingEmailConfigApi({ mailAddress: 'a@b.com', id: 1 })
      expect(successNotification).toHaveBeenCalledOnce()
      expect(errorNotification).not.toHaveBeenCalled()
      expect(result).toBe(response)
    })

    it('shows error notification and rejects on FAILED state', async () => {
      const response = {
        state: 'FAILED',
        errorCode: 'SMTP-001',
        errorMsg: 'Relay denied',
      }
      api.post.mockResolvedValueOnce(response)
      await expect(testOutgoingEmailConfigApi({ mailAddress: 'a@b.com', id: 1 })).rejects.toBe(
        response
      )
      expect(errorNotification).toHaveBeenCalledOnce()
      expect(errorNotification.mock.calls[0][0].description).toContain('SMTP-001')
      expect(errorNotification.mock.calls[0][0].description).toContain('Relay denied')
      expect(successNotification).not.toHaveBeenCalled()
    })

    it('falls back to connection_failed when errorMsg is missing on FAILED', async () => {
      api.post.mockResolvedValueOnce({ state: 'FAILED', errorCode: 'X' })
      await expect(testOutgoingEmailConfigApi({ id: 1 })).rejects.toBeDefined()
      expect(errorNotification.mock.calls[0][0].description).toContain('connection_failed')
    })
  })

  // ── Questions APIs ──
  describe('getQuestionsApi', () => {
    it('calls POST /security_question/search/byqual', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1, question: 'Q1' }],
        totalCount: 1,
      })
      const result = await getQuestionsApi()
      expect(api.post).toHaveBeenCalledWith('/security_question/search/byqual')
      expect(result.items).toHaveLength(1)
      expect(result.items[0]._transformed).toBe('question')
      expect(result.total).toBe(1)
    })

    it('handles empty objectList', async () => {
      api.post.mockResolvedValueOnce({ totalCount: 0 })
      const result = await getQuestionsApi()
      expect(result.items).toEqual([])
    })
  })

  describe('deleteQuestionApi', () => {
    it('calls DELETE /security_question/:id', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteQuestionApi({ id: 5 })
      expect(api.delete).toHaveBeenCalledWith('/security_question/5', expect.any(Object))
    })
  })

  describe('updateQuestionApi', () => {
    it('calls PATCH /security_question/:id with transformed data', async () => {
      api.patch.mockResolvedValueOnce({ id: 1 })
      const result = await updateQuestionApi({ id: 1, question: 'Updated?' })
      expect(api.patch).toHaveBeenCalledWith(
        '/security_question/1',
        expect.objectContaining({ _forServer: 'question' }),
        expect.any(Object)
      )
      expect(result._transformed).toBe('question')
    })
  })

  describe('createQuestionApi', () => {
    it('calls POST /security_question with transformed data', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      const result = await createQuestionApi({ question: 'New?' })
      expect(api.post).toHaveBeenCalledWith(
        '/security_question',
        expect.objectContaining({ _forServer: 'question' }),
        expect.any(Object)
      )
      expect(result._transformed).toBe('question')
    })
  })

  // ── testIncomingEmailConfigApi ──
  describe('testIncomingEmailConfigApi', () => {
    it('calls POST /email/incoming/testconnection', async () => {
      api.post.mockResolvedValueOnce({})
      await testIncomingEmailConfigApi({ id: 3 })
      expect(api.post).toHaveBeenCalledWith(
        '/email/incoming/testconnection',
        { id: 3 },
        { notify: false }
      )
    })

    it('shows success notification and resolves with data when not FAILED', async () => {
      const response = { state: 'SUCCESS' }
      api.post.mockResolvedValueOnce(response)
      const result = await testIncomingEmailConfigApi({ id: 3 })
      expect(successNotification).toHaveBeenCalledOnce()
      expect(errorNotification).not.toHaveBeenCalled()
      expect(result).toBe(response)
    })

    it('shows error notification and rejects on FAILED state', async () => {
      const response = {
        state: 'FAILED',
        errorCode: 'IMAP-007',
        errorMsg: 'Auth rejected',
      }
      api.post.mockResolvedValueOnce(response)
      await expect(testIncomingEmailConfigApi({ id: 3 })).rejects.toBe(response)
      expect(errorNotification).toHaveBeenCalledOnce()
      expect(errorNotification.mock.calls[0][0].description).toContain('IMAP-007')
      expect(errorNotification.mock.calls[0][0].description).toContain('Auth rejected')
    })
  })

  // ── Incoming Email Config APIs ──
  describe('getIncomingEmailConfigsApi', () => {
    it('calls GET email/incoming with pagination', async () => {
      api.get.mockResolvedValueOnce({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await getIncomingEmailConfigsApi(10, 0)
      expect(api.get).toHaveBeenCalledWith('email/incoming', {
        params: { offset: 0, size: 10 },
      })
      expect(result.items).toHaveLength(1)
      expect(result.items[0]._transformed).toBe('incomingEmail')
      expect(result.total).toBe(1)
    })

    it('uses default size when limit is undefined', async () => {
      api.get.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getIncomingEmailConfigsApi(undefined, 0)
      expect(api.get).toHaveBeenCalledWith('email/incoming', {
        params: { offset: 0, size: 1000 },
      })
    })
  })

  describe('createIncomingEmailConfigApi', () => {
    it('calls POST /email/incoming with transformed data', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      const result = await createIncomingEmailConfigApi({ host: 'imap.test' })
      expect(api.post).toHaveBeenCalledWith(
        '/email/incoming',
        expect.objectContaining({ _forServer: 'incomingEmail' }),
        expect.any(Object)
      )
      expect(result._transformed).toBe('incomingEmail')
    })
  })

  describe('getIncomingEmailConfigApi', () => {
    it('calls GET email/incoming/:id', async () => {
      api.get.mockResolvedValueOnce({ id: 5, host: 'imap' })
      const result = await getIncomingEmailConfigApi(5)
      expect(api.get).toHaveBeenCalledWith('email/incoming/5')
      expect(result._transformed).toBe('incomingEmail')
    })
  })

  describe('updateIncomingEmailConfigApi', () => {
    it('calls PATCH /email/incoming/:id with transformed data', async () => {
      api.patch.mockResolvedValueOnce({ id: 1 })
      const result = await updateIncomingEmailConfigApi({
        id: 1,
        host: 'updated',
      })
      expect(api.patch).toHaveBeenCalledWith(
        '/email/incoming/1',
        expect.objectContaining({ _forServer: 'incomingEmail' }),
        expect.any(Object)
      )
      expect(result._transformed).toBe('incomingEmail')
    })
  })

  describe('deleteIncomingEmailConfigApi', () => {
    it('calls DELETE /email/incoming/:id', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteIncomingEmailConfigApi(5)
      expect(api.delete).toHaveBeenCalledWith('/email/incoming/5', expect.any(Object))
    })
  })

  // ── Support Portal Config ──
  describe('getSupportPortalConfigApi', () => {
    it('calls GET /supportPortalConfig', async () => {
      api.get.mockResolvedValueOnce({ enabled: true })
      const result = await getSupportPortalConfigApi()
      expect(api.get).toHaveBeenCalledWith('/supportPortalConfig')
      expect(result._transformed).toBe('supportPortal')
    })
  })

  describe('updateSupportPortalConfigApi', () => {
    it('calls PATCH /supportPortalConfig', async () => {
      api.patch.mockResolvedValueOnce({ enabled: false })
      const result = await updateSupportPortalConfigApi({ enabled: false })
      expect(api.patch).toHaveBeenCalledWith(
        '/supportPortalConfig',
        expect.objectContaining({ _forServer: 'supportPortal' }),
        expect.any(Object)
      )
      expect(result._transformed).toBe('supportPortal')
    })
  })

  describe('supportPortalConfig — EncryptedRest responses', () => {
    it('decrypts the GET EncryptedRest payload before transforming', async () => {
      const rest = { id: 1, allowRequesterToAccessKB: true, requestAccessScopes: ['my_requests'] }
      api.get.mockResolvedValueOnce(encryptedRest(rest))
      await getSupportPortalConfigApi()
      expect(transformSupportPortalConfig).toHaveBeenCalledWith(rest)
    })

    it('decrypts the PATCH EncryptedRest response before transforming', async () => {
      const rest = { id: 1, allowSelfRegistration: false }
      api.patch.mockResolvedValueOnce(encryptedRest(rest))
      await updateSupportPortalConfigApi({ allowSelfRegistration: false })
      expect(transformSupportPortalConfig).toHaveBeenCalledWith(rest)
    })

    it('still accepts a plain (unencrypted) GET response', async () => {
      const rest = { enabled: true }
      api.get.mockResolvedValueOnce(rest)
      await getSupportPortalConfigApi()
      expect(transformSupportPortalConfig).toHaveBeenCalledWith(rest)
    })
  })

  // ── Chat Config ──
  describe('getChatConfigApi', () => {
    it('calls GET /chat/config when logged in', async () => {
      isLoggedIn.mockReturnValue(true)
      api.get.mockResolvedValueOnce({ enabled: true })
      const result = await getChatConfigApi()
      expect(api.get).toHaveBeenCalledWith('/chat/config')
      expect(result._transformed).toBe('chat')
    })

    it('calls GET /public/chat/config when not logged in', async () => {
      isLoggedIn.mockReturnValue(false)
      api.get.mockResolvedValueOnce({ enabled: true })
      const result = await getChatConfigApi()
      expect(api.get).toHaveBeenCalledWith('/public/chat/config')
      expect(result._transformed).toBe('chat')
    })

    it('calls GET /cportal/chat/config on the support portal', async () => {
      isLoggedIn.mockReturnValue(true)
      isPortalLogin.mockReturnValueOnce(true)
      api.get.mockResolvedValueOnce({ enabled: true })
      await getChatConfigApi()
      expect(api.get).toHaveBeenCalledWith('/cportal/chat/config')
    })
  })

  describe('updateChatConfigApi', () => {
    it('calls PATCH /chat/config', async () => {
      api.patch.mockResolvedValueOnce({ enabled: true })
      const result = await updateChatConfigApi({ enabled: true })
      expect(api.patch).toHaveBeenCalledWith(
        '/chat/config',
        expect.objectContaining({ _forServer: 'chat' }),
        expect.any(Object)
      )
      expect(result._transformed).toBe('chat')
    })
  })

  // ── getApplicableActionTypeDataApi ──
  describe('getApplicableActionTypeDataApi', () => {
    it('calls GET /chat/flow/supporteddata', async () => {
      api.get.mockResolvedValueOnce({ actions: [] })
      const result = await getApplicableActionTypeDataApi()
      expect(api.get).toHaveBeenCalledWith('/chat/flow/supporteddata')
    })
  })

  // ── Outgoing Email Config APIs ──
  describe('getOutgoingEmailConfigApi', () => {
    it('calls GET email/outgoing/:id', async () => {
      api.get.mockResolvedValueOnce({ id: 5 })
      const result = await getOutgoingEmailConfigApi(5)
      expect(api.get).toHaveBeenCalledWith('email/outgoing/5')
      expect(result._transformed).toBe('outgoingEmail')
    })
  })

  describe('getOutgoingEmailConfigsApi', () => {
    it('calls GET email/outgoing with pagination', async () => {
      api.get.mockResolvedValueOnce({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await getOutgoingEmailConfigsApi(10, 0)
      expect(api.get).toHaveBeenCalledWith('email/outgoing', {
        params: { offset: 0, size: 10 },
      })
      expect(result.items).toHaveLength(1)
      expect(result.items[0]._transformed).toBe('outgoingEmail')
      expect(result.total).toBe(1)
    })

    it('uses default size when limit is undefined', async () => {
      api.get.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getOutgoingEmailConfigsApi(undefined, 5)
      expect(api.get).toHaveBeenCalledWith('email/outgoing', {
        params: { offset: 5, size: 1000 },
      })
    })
  })

  describe('createOutgoingEmailConfigApi', () => {
    it('calls POST /email/outgoing', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      const result = await createOutgoingEmailConfigApi({ host: 'smtp.test' })
      expect(api.post).toHaveBeenCalledWith(
        '/email/outgoing',
        expect.objectContaining({ _forServer: 'outgoingEmail' }),
        expect.any(Object)
      )
      expect(result._transformed).toBe('outgoingEmail')
    })
  })

  describe('updateOutgoingEmailConfigApi', () => {
    it('calls PATCH /email/outgoing/:id', async () => {
      api.patch.mockResolvedValueOnce({ id: 1 })
      const result = await updateOutgoingEmailConfigApi({
        id: 1,
        host: 'updated',
      })
      expect(api.patch).toHaveBeenCalledWith(
        '/email/outgoing/1',
        expect.objectContaining({ _forServer: 'outgoingEmail' }),
        expect.any(Object)
      )
      expect(result._transformed).toBe('outgoingEmail')
    })
  })

  describe('deleteOutgoingEmailConfigApi', () => {
    it('calls DELETE /email/outgoing/:id', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteOutgoingEmailConfigApi(5)
      expect(api.delete).toHaveBeenCalledWith('/email/outgoing/5', expect.any(Object))
    })
  })

  // ── Outgoing Email Rules ──
  describe('getOutgoingRuleEmailConfigApi', () => {
    it('calls GET model/rule/supportedData', async () => {
      api.get.mockResolvedValueOnce({ rules: [] })
      const result = await getOutgoingRuleEmailConfigApi('request')
      expect(api.get).toHaveBeenCalledWith('request/rule/supportedData')
      expect(result._transformed).toBe('supportData')
    })
  })

  describe('updateOutgoingEmailRulesApi', () => {
    it('calls PATCH mailRule/model', async () => {
      api.patch.mockResolvedValueOnce({})
      await updateOutgoingEmailRulesApi('request', { rules: [] })
      expect(api.patch).toHaveBeenCalledWith(
        'mailRule/request',
        expect.objectContaining({ _forServer: 'outgoingRule' }),
        expect.any(Object)
      )
    })
  })

  describe('getOutgoingEmailRulesApi', () => {
    it('calls GET mailRule/model', async () => {
      api.get.mockResolvedValueOnce({ rules: [] })
      const result = await getOutgoingEmailRulesApi('request')
      expect(api.get).toHaveBeenCalledWith('mailRule/request')
      expect(result._transformed).toBe('outgoingRule')
    })
  })

  // ── Incoming Email Rules ──
  describe('getIncomingRuleEmailConfigApi', () => {
    it('calls GET model/incomingRule/supportedData and transforms', async () => {
      api.get.mockResolvedValueOnce({
        qualifications: [{ id: 1 }],
        actions: [{ id: 2 }],
      })
      const result = await getIncomingRuleEmailConfigApi('request')
      expect(api.get).toHaveBeenCalledWith('request/incomingRule/supportedData')
      expect(result._transformed).toBe('workflowSupport')
    })
  })

  describe('updateIncomingEmailRulesApi', () => {
    it('calls PATCH incomingMailRule/model', async () => {
      api.patch.mockResolvedValueOnce({})
      await updateIncomingEmailRulesApi('request', { rules: [] })
      expect(api.patch).toHaveBeenCalledWith(
        'incomingMailRule/request',
        expect.objectContaining({ _forServer: 'incomingRule' }),
        expect.any(Object)
      )
    })
  })

  describe('getIncomingEmailRulesApi', () => {
    it('calls GET incomingMailRule/model', async () => {
      api.get.mockResolvedValueOnce({ rules: [] })
      const result = await getIncomingEmailRulesApi('request')
      expect(api.get).toHaveBeenCalledWith('incomingMailRule/request')
      expect(result._transformed).toBe('incomingRule')
    })
  })
})
