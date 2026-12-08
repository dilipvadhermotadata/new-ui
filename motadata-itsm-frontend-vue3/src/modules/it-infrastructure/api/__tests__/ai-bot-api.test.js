import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))
vi.mock('@/utils/get-module-translator', () => ({
  getModuleTranslator: () => (k) => k,
  getModulePluaralTranslator: () => (k) => k,
  getRootTranslator: () => (k) => k,
  getRootPluaralTranslator: () => (k) => k,
}))
vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(() => ({})),
  buildFlatQualificationStructure: vi.fn(() => ({})),
  transformDecisionAvailableQualification: vi.fn((d) => d),
  transformAvailableQualification: vi.fn((d) => d),
}))
vi.mock('@/data/ai-bot', () => ({
  transformChatFlow: vi.fn((d) => d),
  transformChatFlowForServer: vi.fn((d) => d),
  transformSlackAppConfig: vi.fn((d) => d),
  transformSlackAppConfigForServer: vi.fn((d) => d),
  transformTeamsAppConfig: vi.fn((d) => d),
  transformTeamsAppConfigForServer: vi.fn((d) => d),
  transformMessagingAppWhatsappConfig: vi.fn((d) => d),
  transformMessagingAppWhatsappConfigForServer: vi.fn((d) => d),
  transformTelegramAppConfig: vi.fn((d) => d),
  transformTelegramAppConfigForServer: vi.fn((d) => d),
  transformMessengerAppConfig: vi.fn((d) => d),
  transformMessengerAppConfigForServer: vi.fn((d) => d),
  transformBrain: vi.fn((d) => d),
  transformBrainForServer: vi.fn((d) => d),
  transformVariable: vi.fn((d) => d),
  transformVariableForServer: vi.fn((d) => d),
  transformWhatsappConfig: vi.fn((d) => d),
  transformWhatsappConfigForServer: vi.fn((d) => d),
  transformMessengerAppConfigSettings: vi.fn((d) => d),
  transformViberAppConfig: vi.fn((d) => d),
  transformViberAppConfigForServer: vi.fn((d) => d),
  transformLineAppConfig: vi.fn((d) => d),
  transformLineAppConfigForServer: vi.fn((d) => d),
  transformGoogleChatAppConfig: vi.fn((d) => d),
  transformGoogleChatAppConfigForServer: vi.fn((d) => d),
}))

import api from '@api'
import {
  getChatFlowApi,
  getChatFlowDetailApi,
  createChatFlowApi,
  updateChatFlowApi,
  deleteChatFlowApi,
  getSlackAppConfigApi,
  updateSlackAppConfigApi,
  getTeamsAppConfigApi,
  updateTeamsAppConfigApi,
  getTelegramAppConfigApi,
  updateTelegramAppConfigApi,
  getMessengerAppConfigApi,
  createMessengerAppConfigApi,
  deleteMessengerAppConfigApi,
  getWatsappConfigApi,
  updateWhatsappConfigApi,
  getVariableApi,
  createVariableApi,
  updateVariableApi,
  deleteVariableApi,
  getTrainModelApi,
} from '../ai-bot-api'

beforeEach(() => vi.clearAllMocks())

describe('ai-bot-api', () => {
  it('getChatFlowApi posts to chat/flow/byqual', async () => {
    api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
    const result = await getChatFlowApi({}, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      expect.stringContaining('chat/flow/byqual'),
      expect.any(Object),
      expect.any(Object)
    )
    expect(result).toHaveProperty('items')
    expect(result).toHaveProperty('total')
  })

  it('getChatFlowDetailApi gets by id', async () => {
    api.get.mockResolvedValue({ id: 1 })
    await getChatFlowDetailApi(1)
    expect(api.get).toHaveBeenCalledWith(expect.stringContaining('1'))
  })

  it('createChatFlowApi posts to chat/flow', async () => {
    api.post.mockResolvedValue({ id: 1 })
    await createChatFlowApi({ name: 'flow' })
    expect(api.post).toHaveBeenCalledWith(expect.stringContaining('chat/flow'), expect.any(Object), expect.any(Object))
  })

  it('updateChatFlowApi patches by id', async () => {
    api.patch.mockResolvedValue({ id: 2 })
    await updateChatFlowApi({ id: 2, name: 'updated' })
    expect(api.patch).toHaveBeenCalledWith(expect.stringContaining('2'), expect.any(Object), expect.any(Object))
  })

  it('deleteChatFlowApi deletes by id', async () => {
    api.delete.mockResolvedValue({})
    await deleteChatFlowApi(3)
    expect(api.delete).toHaveBeenCalledWith(expect.stringContaining('3'), expect.any(Object))
  })

  it('getSlackAppConfigApi gets /slack/config', async () => {
    api.get.mockResolvedValue({})
    await getSlackAppConfigApi()
    expect(api.get).toHaveBeenCalledWith(expect.stringContaining('slack'))
  })

  it('updateSlackAppConfigApi patches slack config', async () => {
    api.patch.mockResolvedValue({})
    await updateSlackAppConfigApi({ token: 'abc' })
    expect(api.patch).toHaveBeenCalledWith(expect.stringContaining('slack'), expect.any(Object), expect.any(Object))
  })

  it('getTeamsAppConfigApi gets teams config', async () => {
    api.get.mockResolvedValue({})
    await getTeamsAppConfigApi()
    expect(api.get).toHaveBeenCalledWith(expect.stringContaining('teams'))
  })

  it('getTelegramAppConfigApi gets telegram config', async () => {
    api.get.mockResolvedValue({})
    await getTelegramAppConfigApi()
    expect(api.get).toHaveBeenCalledWith(expect.stringContaining('telegram'))
  })

  it('getMessengerAppConfigApi posts to search endpoint', async () => {
    api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
    const result = await getMessengerAppConfigApi(10, 0, {})
    expect(api.post).toHaveBeenCalled()
    expect(result).toHaveProperty('items')
  })

  it('createMessengerAppConfigApi posts to messenger endpoint', async () => {
    api.post.mockResolvedValue({ id: 1 })
    await createMessengerAppConfigApi({ name: 'bot' })
    expect(api.post).toHaveBeenCalledWith(expect.stringContaining('messenger'), expect.any(Object), expect.any(Object))
  })

  it('deleteMessengerAppConfigApi deletes by id', async () => {
    api.delete.mockResolvedValue({})
    await deleteMessengerAppConfigApi(5)
    expect(api.delete).toHaveBeenCalledWith(expect.stringContaining('5'), expect.any(Object))
  })

  it('getWatsappConfigApi gets /whatsapp/config', async () => {
    api.get.mockResolvedValue({})
    await getWatsappConfigApi()
    expect(api.get).toHaveBeenCalledWith(expect.stringContaining('whatsapp/config'))
  })

  it('getVariableApi posts to /global/variable/byqual', async () => {
    api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
    const result = await getVariableApi(10, 0)
    expect(api.post).toHaveBeenCalledWith('/global/variable/byqual', expect.any(Object), expect.any(Object))
    expect(result).toHaveProperty('items')
  })

  it('createVariableApi posts to /global/variable', async () => {
    api.post.mockResolvedValue({ id: 1 })
    await createVariableApi({ name: 'var1' })
    expect(api.post).toHaveBeenCalledWith('/global/variable', expect.any(Object), expect.any(Object))
  })

  it('deleteVariableApi deletes by id', async () => {
    api.delete.mockResolvedValue({})
    await deleteVariableApi(7)
    expect(api.delete).toHaveBeenCalledWith('/global/variable/7', expect.any(Object))
  })

  it('getTrainModelApi gets /chatbot/trainnlu', async () => {
    api.get.mockResolvedValue({})
    await getTrainModelApi()
    expect(api.get).toHaveBeenCalledWith('/chatbot/trainnlu', expect.any(Object))
  })
})
