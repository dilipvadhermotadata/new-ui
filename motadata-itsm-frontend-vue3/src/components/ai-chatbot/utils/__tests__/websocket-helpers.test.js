import { describe, it, expect, vi } from 'vitest'
import { ref } from 'vue'
import { sendAgentInitToWebSocket, createInitSender } from '../websocket-helpers'

describe('websocket-helpers', () => {
  describe('sendAgentInitToWebSocket', () => {
    it('returns false when aiChat is null', async () => {
      expect(await sendAgentInitToWebSocket(null)).toBe(false)
    })

    it('returns false when selectedAgentUuid is missing', async () => {
      const aiChat = {
        selectedAgentUuid: ref(null),
        selectedType: ref('agent'),
        webSocket: { sendAgentSelection: vi.fn() },
      }
      expect(await sendAgentInitToWebSocket(aiChat)).toBe(false)
    })

    it('sends agent selection when connected', async () => {
      const sendAgentSelection = vi.fn()
      const aiChat = {
        selectedAgentUuid: ref('uuid-1'),
        selectedType: ref('agent'),
        webSocket: {
          sendAgentSelection,
          isConnected: ref(true),
          connect: vi.fn(),
        },
      }
      const result = await sendAgentInitToWebSocket(aiChat, false)
      expect(result).toBe(true)
      expect(sendAgentSelection).toHaveBeenCalledWith('uuid-1', 'agent', false)
    })

    it('connects first if not connected', async () => {
      const connectFn = vi.fn().mockResolvedValue(true)
      const sendAgentSelection = vi.fn()
      const aiChat = {
        selectedAgentUuid: ref('uuid-1'),
        selectedType: ref('team'),
        webSocket: {
          sendAgentSelection,
          isConnected: ref(false),
          connect: connectFn,
        },
      }
      await sendAgentInitToWebSocket(aiChat, true)
      expect(connectFn).toHaveBeenCalled()
      expect(sendAgentSelection).toHaveBeenCalledWith('uuid-1', 'team', true)
    })
  })

  describe('createInitSender', () => {
    it('returns a function', () => {
      const sender = createInitSender({
        aiChat: { selectedAgentUuid: ref(null), selectedType: ref(null), webSocket: null },
        getIsPortal: () => false,
      })
      expect(typeof sender).toBe('function')
    })

    it('calls sendAgentInitToWebSocket with correct params', async () => {
      const sendAgentSelection = vi.fn()
      const aiChat = {
        selectedAgentUuid: ref('uuid'),
        selectedType: ref('agent'),
        webSocket: {
          sendAgentSelection,
          isConnected: ref(true),
          connect: vi.fn(),
        },
      }
      const sender = createInitSender({ aiChat, getIsPortal: () => true })
      await sender()
      expect(sendAgentSelection).toHaveBeenCalledWith('uuid', 'agent', true)
    })
  })
})
