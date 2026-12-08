import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('@api', () => ({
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

vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((field, operator, value, type, source) => ({
    field,
    operator,
    value,
    type,
    source,
  })),
  buildFlatQualificationStructure: vi.fn((quals) => ({ quals })),
  transformDecisionAvailableQualification: vi.fn((q) => ({
    ...q,
    _transformed: 'decision',
  })),
  transformAvailableQualification: vi.fn((q) => ({
    ...q,
    _transformed: 'qual',
  })),
}))

vi.mock('@/data/ai-bot', () => ({
  transformChatFlow: vi.fn((d) => ({ ...d, _transformed: 'chatFlow' })),
  transformChatFlowForServer: vi.fn((d) => ({
    ...d,
    _forServer: 'chatFlow',
  })),
  transformSlackAppConfig: vi.fn((d) => ({
    ...d,
    _transformed: 'slack',
  })),
  transformSlackAppConfigForServer: vi.fn((d) => ({
    ...d,
    _forServer: 'slack',
  })),
  transformTeamsAppConfig: vi.fn((d) => ({
    ...d,
    _transformed: 'teams',
  })),
  transformTeamsAppConfigForServer: vi.fn((d) => ({
    ...d,
    _forServer: 'teams',
  })),
  transformMessagingAppWhatsappConfig: vi.fn((d) => ({
    ...d,
    _transformed: 'msgWhatsapp',
  })),
  transformMessagingAppWhatsappConfigForServer: vi.fn((d) => ({
    ...d,
    _forServer: 'msgWhatsapp',
  })),
  transformTelegramAppConfig: vi.fn((d) => ({
    ...d,
    _transformed: 'telegram',
  })),
  transformTelegramAppConfigForServer: vi.fn((d) => ({
    ...d,
    _forServer: 'telegram',
  })),
  transformMessengerAppConfig: vi.fn((d) => ({
    ...d,
    _transformed: 'messenger',
  })),
  transformMessengerAppConfigForServer: vi.fn((d) => ({
    ...d,
    _forServer: 'messenger',
  })),
  transformBrain: vi.fn((d) => ({ ...d, _transformed: 'brain' })),
  transformBrainForServer: vi.fn((d) => ({ ...d, _forServer: 'brain' })),
  transformVariable: vi.fn((d) => ({ ...d, _transformed: 'variable' })),
  transformVariableForServer: vi.fn((d) => ({
    ...d,
    _forServer: 'variable',
  })),
  transformWhatsappConfig: vi.fn((d) => ({
    ...d,
    _transformed: 'whatsapp',
  })),
  transformWhatsappConfigForServer: vi.fn((d) => ({
    ...d,
    _forServer: 'whatsapp',
  })),
  transformMessengerAppConfigSettings: vi.fn((d) => ({
    ...d,
    _transformed: 'messengerSettings',
  })),
  transformViberAppConfig: vi.fn((d) => ({
    ...d,
    _transformed: 'viber',
  })),
  transformViberAppConfigForServer: vi.fn((d) => ({
    ...d,
    _forServer: 'viber',
  })),
  transformLineAppConfig: vi.fn((d) => ({
    ...d,
    _transformed: 'line',
  })),
  transformLineAppConfigForServer: vi.fn((d) => ({
    ...d,
    _forServer: 'line',
  })),
  transformGoogleChatAppConfig: vi.fn((d) => ({
    ...d,
    _transformed: 'googleChat',
  })),
  transformGoogleChatAppConfigForServer: vi.fn((d) => ({
    ...d,
    _forServer: 'googleChat',
  })),
}))

import api from '@api'
import { encodePublicId } from '@utils/public-id-codec'
import {
  getChatFlowApi,
  getChatFlowDetailApi,
  createChatFlowApi,
  updateChatFlowApi,
  deleteChatFlowApi,
  getSlackAppConfigApi,
  updateSlackAppConfigApi,
  getViberAppConfigApi,
  updateViberAppConfigApi,
  getGoogleChatAppConfigApi,
  updateGoogleChatAppConfigApi,
  getTelegramAppConfigApi,
  updateTelegramAppConfigApi,
  getLineAppConfigApi,
  updateLineAppConfigApi,
  getMessengerAppConfigApi,
  createMessengerAppConfigApi,
  updateMessengerAppConfigApi,
  deleteMessengerAppConfigApi,
  getMessengerAppConfigSettingsApi,
  updateMessengerAppConfigSettingsApi,
  getTeamsAppConfigApi,
  updateTeamsAppConfigApi,
  getMessagingAppWatsappConfigApi,
  updateMessagingAppWhatsappConfigApi,
  getWatsappConfigApi,
  updateWhatsappConfigApi,
  searchBrainsApi,
  createBrainApi,
  updateBrainApi,
  deleteBrainApi,
  getUtilityActionSupportedActionDataApi,
  getUtilityPluginActionSupportedDataApi,
  getUtilityActionSupportedValueDataApi,
  getVariableApi,
  createVariableApi,
  updateVariableApi,
  deleteVariableApi,
  getTrainModelApi,
  getSupportedCustomFieldsApi,
  getSupportedDecisionQualApi,
  getSupportedSearchQualApi,
} from '../api/ai-bot-api.js'

describe('ai-bot-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ── getChatFlowApi ──
  describe('getChatFlowApi', () => {
    it('calls POST chat/flow/byqual with defaults', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await getChatFlowApi()
      expect(api.post).toHaveBeenCalledWith(
        'chat/flow/byqual',
        { qualDetails: undefined },
        expect.objectContaining({
          params: { offset: 0, size: 1000 },
        })
      )
      expect(result.items).toHaveLength(1)
      expect(result.items[0]._transformed).toBe('chatFlow')
      expect(result.total).toBe(1)
    })

    it('builds qualifications when filter has name', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getChatFlowApi({ name: 'test' }, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        'chat/flow/byqual',
        expect.objectContaining({
          qualDetails: expect.any(Object),
        }),
        expect.objectContaining({
          params: { offset: 0, size: 10 },
        })
      )
    })

    it('builds qualifications when filter has filterType', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getChatFlowApi({ filterType: 'web' }, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        'chat/flow/byqual',
        expect.objectContaining({
          qualDetails: expect.any(Object),
        }),
        expect.any(Object)
      )
    })

    it('builds qualifications when filter has excludedIds', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getChatFlowApi({ excludedIds: [1, 2] }, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        'chat/flow/byqual',
        expect.objectContaining({
          qualDetails: expect.any(Object),
        }),
        expect.any(Object)
      )
    })

    it('builds qualifications when filter has nonLoginFlow', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getChatFlowApi({ nonLoginFlow: true }, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        'chat/flow/byqual',
        expect.objectContaining({
          qualDetails: expect.any(Object),
        }),
        expect.any(Object)
      )
    })

    it('handles empty objectList gracefully', async () => {
      api.post.mockResolvedValueOnce({ totalCount: 0 })
      const result = await getChatFlowApi()
      expect(result.items).toEqual([])
    })

    it('uses custom limit and offset', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getChatFlowApi({}, 20, 5)
      expect(api.post).toHaveBeenCalledWith(
        'chat/flow/byqual',
        expect.any(Object),
        expect.objectContaining({
          params: { offset: 5, size: 20 },
        })
      )
    })
  })

  // ── getChatFlowDetailApi ──
  describe('getChatFlowDetailApi', () => {
    it('calls GET chat/flow/:id', async () => {
      api.get.mockResolvedValueOnce({ id: 5, name: 'Flow 5' })
      const result = await getChatFlowDetailApi(5)
      expect(api.get).toHaveBeenCalledWith('chat/flow/5')
      expect(result._transformed).toBe('chatFlow')
    })
  })

  // ── createChatFlowApi ──
  describe('createChatFlowApi', () => {
    it('calls POST chat/flow with transformed data', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      const result = await createChatFlowApi({ name: 'New Flow' })
      expect(api.post).toHaveBeenCalledWith(
        'chat/flow',
        expect.objectContaining({ _forServer: 'chatFlow' }),
        expect.any(Object)
      )
      expect(result._transformed).toBe('chatFlow')
    })
  })

  // ── updateChatFlowApi ──
  describe('updateChatFlowApi', () => {
    it('calls PATCH chat/flow/:id with transformed data', async () => {
      api.patch.mockResolvedValueOnce({ id: 1 })
      const result = await updateChatFlowApi({ id: 1, name: 'Updated' })
      expect(api.patch).toHaveBeenCalledWith(
        'chat/flow/1',
        expect.objectContaining({ _forServer: 'chatFlow' }),
        expect.any(Object)
      )
      expect(result._transformed).toBe('chatFlow')
    })
  })

  // ── deleteChatFlowApi ──
  describe('deleteChatFlowApi', () => {
    it('calls DELETE chat/flow/:id', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteChatFlowApi(5)
      expect(api.delete).toHaveBeenCalledWith('chat/flow/5', expect.any(Object))
    })
  })

  // ── Slack Config ──
  describe('getSlackAppConfigApi', () => {
    it('calls GET /slackconfig and transforms', async () => {
      api.get.mockResolvedValueOnce({ token: 'abc' })
      const result = await getSlackAppConfigApi()
      expect(api.get).toHaveBeenCalledWith('/slackconfig')
      expect(result._transformed).toBe('slack')
    })
  })

  describe('updateSlackAppConfigApi', () => {
    it('calls PATCH /slackconfig with transformed data', async () => {
      api.patch.mockResolvedValueOnce({ token: 'abc' })
      const result = await updateSlackAppConfigApi({ token: 'xyz' })
      expect(api.patch).toHaveBeenCalledWith(
        '/slackconfig',
        expect.objectContaining({ _forServer: 'slack' }),
        expect.any(Object)
      )
      expect(result._transformed).toBe('slack')
    })
  })

  // ── Viber Config ──
  describe('getViberAppConfigApi', () => {
    it('calls GET /viber/config and transforms', async () => {
      api.get.mockResolvedValueOnce({ token: 'abc' })
      const result = await getViberAppConfigApi()
      expect(api.get).toHaveBeenCalledWith('/viber/config')
      expect(result._transformed).toBe('viber')
    })
  })

  describe('updateViberAppConfigApi', () => {
    it('calls PATCH /viber/config with transformed data', async () => {
      api.patch.mockResolvedValueOnce({ token: 'abc' })
      const result = await updateViberAppConfigApi({ token: 'xyz' })
      expect(api.patch).toHaveBeenCalledWith(
        '/viber/config',
        expect.objectContaining({ _forServer: 'viber' }),
        expect.any(Object)
      )
      expect(result._transformed).toBe('viber')
    })
  })

  // ── Google Chat Config ──
  describe('getGoogleChatAppConfigApi', () => {
    it('calls GET /googlechat/config and transforms', async () => {
      api.get.mockResolvedValueOnce({ enabled: true })
      const result = await getGoogleChatAppConfigApi()
      expect(api.get).toHaveBeenCalledWith('/googlechat/config')
      expect(result._transformed).toBe('googleChat')
    })
  })

  describe('updateGoogleChatAppConfigApi', () => {
    it('calls PATCH /googlechat/config with transformed data', async () => {
      api.patch.mockResolvedValueOnce({ enabled: true })
      const result = await updateGoogleChatAppConfigApi({ enabled: false })
      expect(api.patch).toHaveBeenCalledWith(
        '/googlechat/config',
        expect.objectContaining({ _forServer: 'googleChat' }),
        expect.any(Object)
      )
      expect(result._transformed).toBe('googleChat')
    })
  })

  // ── Telegram Config ──
  describe('getTelegramAppConfigApi', () => {
    it('calls GET /telegram/config and transforms', async () => {
      api.get.mockResolvedValueOnce({ token: 'tg' })
      const result = await getTelegramAppConfigApi()
      expect(api.get).toHaveBeenCalledWith('/telegram/config')
      expect(result._transformed).toBe('telegram')
    })
  })

  describe('updateTelegramAppConfigApi', () => {
    it('calls PATCH /telegram/config with transformed data', async () => {
      api.patch.mockResolvedValueOnce({ token: 'tg' })
      const result = await updateTelegramAppConfigApi({ token: 'new' })
      expect(api.patch).toHaveBeenCalledWith(
        '/telegram/config',
        expect.objectContaining({ _forServer: 'telegram' }),
        expect.any(Object)
      )
      expect(result._transformed).toBe('telegram')
    })
  })

  // ── Line Config ──
  describe('getLineAppConfigApi', () => {
    it('calls GET /line/config and transforms', async () => {
      api.get.mockResolvedValueOnce({ token: 'line' })
      const result = await getLineAppConfigApi()
      expect(api.get).toHaveBeenCalledWith('/line/config')
      expect(result._transformed).toBe('line')
    })
  })

  describe('updateLineAppConfigApi', () => {
    it('calls PATCH /line/config with transformed data', async () => {
      api.patch.mockResolvedValueOnce({ token: 'line' })
      const result = await updateLineAppConfigApi({ token: 'new' })
      expect(api.patch).toHaveBeenCalledWith(
        '/line/config',
        expect.objectContaining({ _forServer: 'line' }),
        expect.any(Object)
      )
      expect(result._transformed).toBe('line')
    })
  })

  // ── Messenger Config ──
  describe('getMessengerAppConfigApi', () => {
    it('calls POST /messenger/config/search/byqual', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await getMessengerAppConfigApi(10, 0, { sort: 'asc' })
      expect(api.post).toHaveBeenCalledWith(
        '/messenger/config/search/byqual',
        {},
        expect.objectContaining({
          params: { offset: 0, size: 10, sort: 'asc' },
          notify: false,
        })
      )
      expect(result.items).toHaveLength(1)
      expect(result.items[0]._transformed).toBe('messenger')
      expect(result.total).toBe(1)
    })

    it('uses default size and offset', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getMessengerAppConfigApi()
      expect(api.post).toHaveBeenCalledWith(
        '/messenger/config/search/byqual',
        {},
        expect.objectContaining({
          params: expect.objectContaining({ offset: 0, size: 1000 }),
        })
      )
    })
  })

  describe('createMessengerAppConfigApi', () => {
    it('calls POST /messenger/config with transformed data', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      const result = await createMessengerAppConfigApi({ pageId: 'abc' })
      expect(api.post).toHaveBeenCalledWith(
        '/messenger/config',
        expect.objectContaining({ _forServer: 'messenger' }),
        expect.any(Object)
      )
      expect(result._transformed).toBe('messenger')
    })
  })

  describe('updateMessengerAppConfigApi', () => {
    it('calls PATCH /messenger/config/:id with transformed data', async () => {
      api.patch.mockResolvedValueOnce({ id: 1 })
      const result = await updateMessengerAppConfigApi({
        id: 1,
        pageId: 'xyz',
      })
      expect(api.patch).toHaveBeenCalledWith(
        '/messenger/config/1',
        expect.objectContaining({ _forServer: 'messenger' }),
        expect.any(Object)
      )
      expect(result._transformed).toBe('messenger')
    })
  })

  describe('deleteMessengerAppConfigApi', () => {
    it('calls DELETE /messenger/config/:id', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteMessengerAppConfigApi(5)
      expect(api.delete).toHaveBeenCalledWith('/messenger/config/5', expect.any(Object))
    })
  })

  // ── Messenger Settings ──
  describe('getMessengerAppConfigSettingsApi', () => {
    it('calls GET /messenger/setting and transforms', async () => {
      api.get.mockResolvedValueOnce({ enabled: true })
      const result = await getMessengerAppConfigSettingsApi()
      expect(api.get).toHaveBeenCalledWith('/messenger/setting')
      expect(result._transformed).toBe('messengerSettings')
    })
  })

  describe('updateMessengerAppConfigSettingsApi', () => {
    it('calls PATCH /messenger/setting', async () => {
      api.patch.mockResolvedValueOnce({ enabled: true })
      const result = await updateMessengerAppConfigSettingsApi({
        enabled: false,
      })
      expect(api.patch).toHaveBeenCalledWith(
        '/messenger/setting',
        { enabled: false },
        expect.any(Object)
      )
      expect(result._transformed).toBe('messengerSettings')
    })
  })

  // ── Teams Config ──
  describe('getTeamsAppConfigApi', () => {
    it('calls GET /teamsconfig and transforms', async () => {
      api.get.mockResolvedValueOnce({ token: 'teams' })
      const result = await getTeamsAppConfigApi()
      expect(api.get).toHaveBeenCalledWith('/teamsconfig')
      expect(result._transformed).toBe('teams')
    })
  })

  describe('updateTeamsAppConfigApi', () => {
    it('calls PATCH /teamsconfig with transformed data', async () => {
      api.patch.mockResolvedValueOnce({ token: 'teams' })
      const result = await updateTeamsAppConfigApi({ token: 'new' })
      expect(api.patch).toHaveBeenCalledWith(
        '/teamsconfig',
        expect.objectContaining({ _forServer: 'teams' }),
        expect.any(Object)
      )
      expect(result._transformed).toBe('teams')
    })
  })

  // ── Messaging App Whatsapp Config ──
  describe('getMessagingAppWatsappConfigApi', () => {
    it('calls GET /whatsapp/request/config and transforms', async () => {
      api.get.mockResolvedValueOnce({ phone: '123' })
      const result = await getMessagingAppWatsappConfigApi()
      expect(api.get).toHaveBeenCalledWith('/whatsapp/request/config')
      expect(result._transformed).toBe('msgWhatsapp')
    })
  })

  describe('updateMessagingAppWhatsappConfigApi', () => {
    it('calls PATCH /whatsapp/request/config', async () => {
      api.patch.mockResolvedValueOnce({ phone: '123' })
      const result = await updateMessagingAppWhatsappConfigApi({ phone: '456' })
      expect(api.patch).toHaveBeenCalledWith(
        '/whatsapp/request/config',
        expect.objectContaining({ _forServer: 'msgWhatsapp' }),
        expect.any(Object)
      )
      expect(result._transformed).toBe('msgWhatsapp')
    })
  })

  // ── Virtual-Agent Whatsapp Config ──
  describe('getWatsappConfigApi', () => {
    it('calls GET /whatsapp/config and transforms', async () => {
      api.get.mockResolvedValueOnce({ phone: '999' })
      const result = await getWatsappConfigApi()
      expect(api.get).toHaveBeenCalledWith('/whatsapp/config')
      expect(result._transformed).toBe('whatsapp')
    })
  })

  describe('updateWhatsappConfigApi', () => {
    it('calls PATCH /whatsapp/config', async () => {
      api.patch.mockResolvedValueOnce({ phone: '999' })
      const result = await updateWhatsappConfigApi({ phone: '111' })
      expect(api.patch).toHaveBeenCalledWith(
        '/whatsapp/config',
        expect.objectContaining({ _forServer: 'whatsapp' }),
        expect.any(Object)
      )
      expect(result._transformed).toBe('whatsapp')
    })
  })

  // ── Brain APIs ──
  describe('searchBrainsApi', () => {
    it('calls POST flowId/chat/brain/byqual', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await searchBrainsApi(10, { field: 'val' }, 20, 5)
      expect(api.post).toHaveBeenCalledWith(
        '10/chat/brain/byqual',
        { qualDetails: { field: 'val' } },
        expect.objectContaining({
          params: { offset: 5, size: 20 },
        })
      )
      expect(result.items).toHaveLength(1)
      expect(result.items[0]._transformed).toBe('brain')
      expect(result.total).toBe(1)
    })

    it('sends empty body when no qualifications', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchBrainsApi(10, null)
      expect(api.post).toHaveBeenCalledWith(
        '10/chat/brain/byqual',
        {},
        expect.objectContaining({
          params: { offset: 0, size: 2000 },
        })
      )
    })

    it('handles empty objectList', async () => {
      api.post.mockResolvedValueOnce({ totalCount: 0 })
      const result = await searchBrainsApi(10)
      expect(result.items).toEqual([])
    })
  })

  describe('createBrainApi', () => {
    it('calls POST flowId/chat/brain and merges guid', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      const result = await createBrainApi(10, {
        name: 'New Brain',
        guid: 'abc-123',
      })
      expect(api.post).toHaveBeenCalledWith(
        '10/chat/brain',
        expect.objectContaining({ _forServer: 'brain' }),
        expect.any(Object)
      )
      expect(result._transformed).toBe('brain')
    })
  })

  describe('updateBrainApi', () => {
    it('calls PATCH chat/brain/:id', async () => {
      api.patch.mockResolvedValueOnce({ id: 1 })
      const result = await updateBrainApi({ id: 1, name: 'Updated' })
      expect(api.patch).toHaveBeenCalledWith(
        'chat/brain/1',
        expect.objectContaining({ _forServer: 'brain' }),
        expect.any(Object)
      )
      expect(result._transformed).toBe('brain')
    })
  })

  describe('deleteBrainApi', () => {
    it('calls DELETE chat/brain/:id', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteBrainApi(5)
      expect(api.delete).toHaveBeenCalledWith('chat/brain/5', expect.any(Object))
    })
  })

  // ── Utility Action APIs ──
  describe('getUtilityActionSupportedActionDataApi', () => {
    it('calls GET chatbot/moduleName/supportedData/action', async () => {
      api.get.mockResolvedValueOnce({
        typeList: ['type1'],
        mappingField: ['field1'],
      })
      const result = await getUtilityActionSupportedActionDataApi('request', {
        key: 'val',
      })
      expect(api.get).toHaveBeenCalledWith(
        'chatbot/request/supportedData/action',
        expect.objectContaining({
          params: { key: 'val' },
        })
      )
      expect(result.actionTypes).toEqual(['type1'])
      expect(result.mappingField).toEqual(['field1'])
    })
  })

  describe('getUtilityPluginActionSupportedDataApi', () => {
    it('calls GET /chatbot/supportedData/plugins', async () => {
      api.get.mockResolvedValueOnce({
        typeList: ['plugin1'],
        mappingField: ['f1'],
        outputMappingField: ['o1'],
      })
      const result = await getUtilityPluginActionSupportedDataApi('my-plugin')
      expect(api.get).toHaveBeenCalledWith('/chatbot/supportedData/plugins', {
        params: { name: 'my-plugin' },
      })
      expect(result.actionTypes).toEqual(['plugin1'])
      expect(result.mappingField).toEqual(['f1'])
      expect(result.outputMappingField).toEqual(['o1'])
    })
  })

  describe('getUtilityActionSupportedValueDataApi', () => {
    it('calls GET chatbot/:id/suppportedData and maps results', async () => {
      api.get.mockResolvedValueOnce({
        objectList: [{ propKey: 'status', name: 'Status', id: 1 }],
      })
      const result = await getUtilityActionSupportedValueDataApi(42)
      expect(api.get).toHaveBeenCalledWith('chatbot/42/suppportedData')
      expect(result).toEqual([
        { propKey: 'status', name: 'Status', id: 1, key: 'status', text: 'Status' },
      ])
    })

    it('handles empty objectList', async () => {
      api.get.mockResolvedValueOnce({})
      const result = await getUtilityActionSupportedValueDataApi(42)
      expect(result).toEqual([])
    })
  })

  // ── Variable APIs ──
  describe('getVariableApi', () => {
    it('calls POST /global/variable/byqual', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await getVariableApi(10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/global/variable/byqual',
        {},
        expect.objectContaining({
          params: { offset: 0, size: 10 },
          notify: false,
        })
      )
      expect(result.items).toHaveLength(1)
      expect(result.items[0]._transformed).toBe('variable')
      expect(result.total).toBe(1)
    })

    it('uses default size and offset', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getVariableApi()
      expect(api.post).toHaveBeenCalledWith(
        '/global/variable/byqual',
        {},
        expect.objectContaining({
          params: { offset: 0, size: 1000 },
        })
      )
    })
  })

  describe('createVariableApi', () => {
    it('calls POST /global/variable', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      const result = await createVariableApi({ name: 'Var1' })
      expect(api.post).toHaveBeenCalledWith(
        '/global/variable',
        expect.objectContaining({ _forServer: 'variable' }),
        expect.any(Object)
      )
      expect(result._transformed).toBe('variable')
    })
  })

  describe('updateVariableApi', () => {
    it('calls PATCH /global/variable/:id', async () => {
      api.patch.mockResolvedValueOnce({ id: 1 })
      const result = await updateVariableApi({ id: 1, name: 'Updated' })
      expect(api.patch).toHaveBeenCalledWith(
        '/global/variable/1',
        expect.objectContaining({ _forServer: 'variable' }),
        expect.any(Object)
      )
      expect(result._transformed).toBe('variable')
    })
  })

  describe('deleteVariableApi', () => {
    it('calls DELETE /global/variable/:id', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteVariableApi(5)
      expect(api.delete).toHaveBeenCalledWith('/global/variable/5', expect.any(Object))
    })
  })

  // ── getTrainModelApi ──
  describe('getTrainModelApi', () => {
    it('calls GET /chatbot/trainnlu', async () => {
      api.get.mockResolvedValueOnce({})
      await getTrainModelApi()
      expect(api.get).toHaveBeenCalledWith('/chatbot/trainnlu', expect.any(Object))
    })
  })

  // ── getSupportedCustomFieldsApi ──
  describe('getSupportedCustomFieldsApi', () => {
    it('calls GET chatbot/moduleName/supportedData/customfield and maps', async () => {
      api.get.mockResolvedValueOnce({
        objectList: [{ id: 1, value: 'Field1' }],
      })
      const result = await getSupportedCustomFieldsApi('request', {
        serviceCatalogId: 5,
      })
      expect(api.get).toHaveBeenCalledWith(
        'chatbot/request/supportedData/customfield',
        expect.objectContaining({
          params: { serviceCatalogId: 5 },
        })
      )
      expect(result).toEqual([{ key: 1, text: 'Field1' }])
    })

    it('handles empty objectList', async () => {
      api.get.mockResolvedValueOnce({})
      const result = await getSupportedCustomFieldsApi('request')
      expect(result).toEqual([])
    })
  })

  // ── getSupportedDecisionQualApi ──
  describe('getSupportedDecisionQualApi', () => {
    it('calls GET /chatbot/:id/suppportedData and transforms', async () => {
      api.get.mockResolvedValueOnce({
        objectList: [{ id: 1, name: 'Qual1' }],
      })
      const result = await getSupportedDecisionQualApi(42)
      expect(api.get).toHaveBeenCalledWith('/chatbot/42/suppportedData')
      expect(result.qualifications).toHaveLength(1)
      expect(result.qualifications[0]._transformed).toBe('decision')
    })
  })

  // ── getSupportedSearchQualApi ──
  describe('getSupportedSearchQualApi', () => {
    it('calls GET chatbot/moduleName/supportedData/search and transforms', async () => {
      api.get.mockResolvedValueOnce({
        qualPropList: [{ id: 1, name: 'Search1' }],
      })
      const result = await getSupportedSearchQualApi('request', { key: 'val' })
      expect(api.get).toHaveBeenCalledWith(
        'chatbot/request/supportedData/search',
        expect.objectContaining({
          params: { key: 'val' },
        })
      )
      expect(result.qualifications).toHaveLength(1)
      expect(result.qualifications[0]._transformed).toBe('qual')
    })

    it('handles empty qualPropList', async () => {
      api.get.mockResolvedValueOnce({})
      const result = await getSupportedSearchQualApi('request')
      expect(result.qualifications).toEqual([])
    })
  })

  // The global mock encodes as String(id), which can't tell raw from masked ids.
  describe('masked chat flow ids', () => {
    beforeEach(() => {
      encodePublicId.mockImplementation((id) => `enc-${id}`)
    })

    afterEach(() => {
      encodePublicId.mockImplementation((id) => String(id))
    })

    it('getUtilityActionSupportedValueDataApi masks the chat flow id', async () => {
      api.get.mockResolvedValueOnce({ objectList: [] })
      await getUtilityActionSupportedValueDataApi(42)
      expect(api.get).toHaveBeenCalledWith('chatbot/enc-42/suppportedData')
    })

    it('getSupportedDecisionQualApi masks the chat flow id', async () => {
      api.get.mockResolvedValueOnce({ objectList: [] })
      await getSupportedDecisionQualApi(42)
      expect(api.get).toHaveBeenCalledWith('/chatbot/enc-42/suppportedData')
    })
  })
})
