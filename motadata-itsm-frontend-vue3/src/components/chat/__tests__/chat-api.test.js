import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const { mockApi } = vi.hoisted(() => ({
  mockApi: {
    get: vi.fn().mockResolvedValue({}),
    post: vi.fn().mockResolvedValue({}),
    put: vi.fn().mockResolvedValue({}),
    patch: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
  },
}))

vi.mock('@api', () => ({ default: mockApi }))

vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((...args) => ({ args })),
  buildFlatQualificationStructure: vi.fn((arr) => arr),
  transformBinaryQualForServer: vi.fn(),
}))

vi.mock('@data/user', () => ({
  transformUser: vi.fn((u) => ({ ...u, transformed: true })),
}))

vi.mock('@data/ai-bot', () => ({
  transformMessageForServer: vi.fn((m) => ({ ...m, serverTransformed: true })),
  transformMessage: vi.fn((m) => ({ ...m, msgTransformed: true })),
}))

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: () => (k, opts) => k,
  getRootPluaralTranslator: () => (k, n) => k,
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
}))

import { encodePublicId } from '@utils/public-id-codec'
import { isLoggedIn, isPortalLogin } from '@utils/auth'

import {
  transformRoom,
  transformUnAnswerBotResponse,
  getRoomBetweenTechnicianApi,
  getChatRoomByIdApi,
  getChatHistoryApi,
  createMessageApi,
  claimChatApi,
  tranferChatApi,
  joinChatApi,
  pingChatApi,
  getAdminNTechnicianRoomsApi,
  getBotConversationApi,
  getBotUnAnswerApi,
  deleteBotUnAnswerApi,
  markChatRoomAsComplete,
  markChatRoomAsInComplete,
  ChatStatus,
  MessageType,
  getAIBotChatHistoryApi,
  getAvailableTechniciansForChatTransferApi,
  getOpenChatsCountForPortalLoginApi,
  sendBotUnAnswerApi,
  createChatDetailsBotApi,
  updateChatDetailsBotApi,
  sendLastBotChatsApi,
  getChatStatisticApi,
  getChatRoomsSearchApi,
  getChatInfosByIdsApi,
  getOngoingChatApi,
  getRequesterChatChannelApi,
  getGuestUserChatChannelApi,
  getChatChannelsApi,
  getChatCollaborationsApi,
  updateChatRoomApi,
  getChatSupportedUsersApi,
  getPendingCountApi,
  getUnAnswerBotResponseApi,
  getRequesterChatSessionApi,
  createRequesterChatSessionApi,
  clearOldAndCreateNewChatSessionApi,
  guestUserChatWithTechnicianCreateNewChatSessionApi,
  createRequesterChatChannelApi,
  sendMessageApi,
  chatPreviewSendMessageApi,
} from '../chat-api'

describe('chat-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('transformRoom', () => {
    it('transforms a room object correctly', () => {
      const room = {
        id: 1,
        userId: 10,
        status: 'on_going',
        collaboration: true,
        user: { id: 10, name: 'John' },
        technicianId: [20, 30],
        contextList: ['ctx1'],
        createdTime: 1000,
        updatedTime: 2000,
      }
      const result = transformRoom(room)
      expect(result.id).toBe(1)
      expect(result.owner).toBe(10)
      expect(result.status).toBe('on_going')
      expect(result.isCollaboration).toBe(true)
      expect(result.technicians).toEqual([20, 30])
      expect(result.members).toEqual([20, 30, 10])
      expect(result.contextList).toEqual(['ctx1'])
      expect(result.createdAt).toBe(1000)
      expect(result.updatedAt).toBe(2000)
    })

    it('handles missing technicianId', () => {
      const room = {
        id: 2,
        userId: 5,
        status: 'pending',
        collaboration: false,
        user: { id: 5 },
        technicianId: null,
        createdTime: 100,
        updatedTime: 200,
      }
      const result = transformRoom(room)
      expect(result.members).toEqual([5])
      expect(result.contextList).toEqual([])
    })
  })

  describe('transformUnAnswerBotResponse', () => {
    it('transforms unanswer bot response', () => {
      const input = { id: 1, message: 'test', chatInfoIds: [1, 2] }
      const result = transformUnAnswerBotResponse(input)
      expect(result).toEqual({ id: 1, message: 'test', chatInfoIds: [1, 2] })
    })
  })

  describe('ChatStatus', () => {
    it('has correct values', () => {
      expect(ChatStatus.PENDING).toBe('pending')
      expect(ChatStatus.IN_PROGRESS).toBe('in_progress')
      expect(ChatStatus.COMPLETE).toBe('complete')
    })
  })

  describe('MessageType', () => {
    it('has correct values', () => {
      expect(MessageType.TEXT).toBe('text')
      expect(MessageType.FILE).toBe('file')
      expect(MessageType.SYSTEM).toBe('system')
    })
  })

  describe('getRoomBetweenTechnicianApi', () => {
    it('calls correct endpoint', async () => {
      const room = {
        id: 1,
        userId: 10,
        status: 'on_going',
        collaboration: true,
        user: { id: 10 },
        technicianId: [20],
        createdTime: 0,
        updatedTime: 0,
      }
      mockApi.get.mockResolvedValueOnce(room)
      const result = await getRoomBetweenTechnicianApi(10, 20)
      expect(mockApi.get).toHaveBeenCalledWith('/chat/info/collaboration/between/10/and/20')
      expect(result.id).toBe(1)
    })

    it('transforms response when it is an empty array', async () => {
      mockApi.get.mockResolvedValueOnce({ id: 1, userId: 10, technicianId: [20], user: { id: 10 } })
      const result = await getRoomBetweenTechnicianApi(10, 20)
      expect(result.id).toBe(1)
    })
  })

  describe('getChatRoomByIdApi', () => {
    it('fetches room by id', async () => {
      const room = {
        id: 5,
        userId: 1,
        status: 'pending',
        collaboration: false,
        user: { id: 1 },
        technicianId: [],
        createdTime: 0,
        updatedTime: 0,
      }
      mockApi.get.mockResolvedValueOnce(room)
      const result = await getChatRoomByIdApi(5)
      expect(mockApi.get).toHaveBeenCalledWith('/chat/info/5')
      expect(result.id).toBe(5)
    })
  })

  describe('getChatHistoryApi', () => {
    it('fetches chat history for logged in user', async () => {
      mockApi.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getChatHistoryApi(10, 0, 20)
      expect(mockApi.post).toHaveBeenCalledWith(
        '/chat/10/details/search/byqual',
        {},
        expect.objectContaining({ params: { offset: 0, size: 20 } })
      )
      expect(result.total).toBe(1)
      expect(result.messages).toHaveLength(1)
    })
  })

  describe('createMessageApi', () => {
    it('creates a message', async () => {
      mockApi.post.mockResolvedValueOnce({ id: 1, message: 'hi' })
      await createMessageApi(10, 'hi', [])
      expect(mockApi.post).toHaveBeenCalledWith(
        '/chat/10/details',
        { fileAttachments: [], message: 'hi' },
        { notify: false }
      )
    })
  })

  describe('claimChatApi', () => {
    it('claims a chat room', async () => {
      const room = {
        id: 1,
        userId: 1,
        status: 'on_going',
        collaboration: false,
        user: { id: 1 },
        technicianId: [5],
        createdTime: 0,
        updatedTime: 0,
      }
      mockApi.get.mockResolvedValueOnce(room)
      const result = await claimChatApi(1, 5)
      expect(mockApi.get).toHaveBeenCalledWith('/chat/1/info/claimTo/5')
    })
  })

  describe('tranferChatApi', () => {
    it('transfers a chat', async () => {
      mockApi.get.mockResolvedValueOnce({})
      await tranferChatApi(1, 5)
      expect(mockApi.get).toHaveBeenCalledWith('/chat/1/info/transferTo/5')
    })
  })

  describe('joinChatApi', () => {
    it('joins a chat room', async () => {
      const room = {
        id: 1,
        userId: 1,
        status: 'on_going',
        collaboration: false,
        user: { id: 1 },
        technicianId: [],
        createdTime: 0,
        updatedTime: 0,
      }
      mockApi.put.mockResolvedValueOnce(room)
      await joinChatApi(1)
      expect(mockApi.put).toHaveBeenCalledWith('/chat/info/1/join')
    })
  })

  describe('pingChatApi', () => {
    it('pings a chat room', async () => {
      const room = {
        id: 1,
        userId: 1,
        status: 'on_going',
        collaboration: false,
        user: { id: 1 },
        technicianId: [],
        createdTime: 0,
        updatedTime: 0,
      }
      mockApi.put.mockResolvedValueOnce(room)
      await pingChatApi(1)
      expect(mockApi.put).toHaveBeenCalledWith('/chat/info/1/ping')
    })
  })

  describe('getAdminNTechnicianRoomsApi', () => {
    it('returns transformed rooms', async () => {
      mockApi.get.mockResolvedValueOnce([
        {
          id: 1,
          userId: 1,
          status: 'on_going',
          collaboration: false,
          user: { id: 1 },
          technicianId: [],
          createdTime: 0,
          updatedTime: 0,
        },
      ])
      const result = await getAdminNTechnicianRoomsApi()
      expect(result).toHaveLength(1)
      expect(result[0].id).toBe(1)
    })
  })

  describe('getBotConversationApi', () => {
    it('returns transformed messages', async () => {
      mockApi.get.mockResolvedValueOnce([{ id: 1 }])
      const result = await getBotConversationApi()
      expect(result).toHaveLength(1)
    })

    it('handles null response', async () => {
      mockApi.get.mockResolvedValueOnce(null)
      const result = await getBotConversationApi()
      expect(result).toEqual([])
    })
  })

  describe('getBotUnAnswerApi', () => {
    it('returns transformed unanswer responses', async () => {
      mockApi.get.mockResolvedValueOnce([{ id: 1, message: 'q', chatInfoIds: [] }])
      const result = await getBotUnAnswerApi()
      expect(result).toHaveLength(1)
    })
  })

  describe('deleteBotUnAnswerApi', () => {
    it('deletes unanswer by id', async () => {
      await deleteBotUnAnswerApi(5)
      expect(mockApi.delete).toHaveBeenCalledWith('/chat/bot/unanswer/5')
    })
  })

  describe('markChatRoomAsComplete', () => {
    it('marks room as complete', async () => {
      const room = {
        id: 1,
        userId: 1,
        status: 'completed',
        collaboration: false,
        user: { id: 1 },
        technicianId: [],
        createdTime: 0,
        updatedTime: 0,
      }
      mockApi.put.mockResolvedValueOnce(room)
      await markChatRoomAsComplete(1)
      expect(mockApi.put).toHaveBeenCalledWith('/chat/info/1/complete', undefined, {
        notify: false,
      })
    })
  })

  describe('markChatRoomAsInComplete', () => {
    it('marks room as incomplete', async () => {
      const room = {
        id: 1,
        userId: 1,
        status: 'on_going',
        collaboration: false,
        user: { id: 1 },
        technicianId: [],
        createdTime: 0,
        updatedTime: 0,
      }
      mockApi.put.mockResolvedValueOnce(room)
      await markChatRoomAsInComplete(1)
      expect(mockApi.put).toHaveBeenCalledWith('/chat/info/1/incomplete', undefined, {
        notify: false,
      })
    })
  })

  describe('getAIBotChatHistoryApi', () => {
    it('fetches AI bot chat history for logged in user', async () => {
      mockApi.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 5 })
      const result = await getAIBotChatHistoryApi(10, 0, 20)
      expect(mockApi.post).toHaveBeenCalledWith(
        `chatbot/${encodePublicId(10)}/details/search/byqual`,
        {},
        expect.objectContaining({
          params: { offset: 0, size: 20, sort_by: 'createdTime' },
        })
      )
      expect(result.total).toBe(5)
      expect(result.messages).toHaveLength(1)
    })
  })

  describe('getAvailableTechniciansForChatTransferApi', () => {
    it('fetches available technicians and transforms them', async () => {
      mockApi.get.mockResolvedValueOnce([
        { id: 1, name: 'Tech 1' },
        { id: 2, name: 'Tech 2' },
      ])
      const result = await getAvailableTechniciansForChatTransferApi(10)
      expect(mockApi.get).toHaveBeenCalledWith('/chat/info/10/available_technicians')
      expect(result).toHaveLength(2)
      expect(result[0]).toHaveProperty('transformed', true)
    })
  })

  describe('getOpenChatsCountForPortalLoginApi', () => {
    it('calls correct endpoint', async () => {
      mockApi.get.mockResolvedValueOnce(5)
      const result = await getOpenChatsCountForPortalLoginApi()
      expect(mockApi.get).toHaveBeenCalledWith('/cportal/chat/info/count', { notify: false })
      expect(result).toBe(5)
    })
  })

  describe('sendBotUnAnswerApi', () => {
    it('sends unanswer bot message', async () => {
      mockApi.post.mockResolvedValueOnce({})
      await sendBotUnAnswerApi('test message', [1, 2])
      expect(mockApi.post).toHaveBeenCalledWith('/chat/bot/unanswer', {
        message: 'test message',
        chatInfoIds: [1, 2],
      })
    })
  })

  describe('createChatDetailsBotApi', () => {
    it('creates chat bot details', async () => {
      mockApi.post.mockResolvedValueOnce({ id: 1, message: 'response' })
      const result = await createChatDetailsBotApi('hello')
      expect(mockApi.post).toHaveBeenCalledWith(
        '/public/chat/bot/message',
        expect.objectContaining({ serverTransformed: true }),
        { notify: false }
      )
      expect(result).toHaveProperty('msgTransformed', true)
    })
  })

  describe('updateChatDetailsBotApi', () => {
    it('updates chat bot details with rating', async () => {
      mockApi.put.mockResolvedValueOnce({ id: 1 })
      const result = await updateChatDetailsBotApi(1, 5)
      expect(mockApi.put).toHaveBeenCalledWith(
        '/public/chat/bot/message/1',
        { rating: 5 },
        { notify: false }
      )
      expect(result).toHaveProperty('msgTransformed', true)
    })
  })

  describe('sendLastBotChatsApi', () => {
    it('sends last bot chats for handoff', async () => {
      const room = {
        id: 1,
        userId: 1,
        status: 'on_going',
        collaboration: false,
        user: { id: 1 },
        technicianId: [],
        createdTime: 0,
        updatedTime: 0,
      }
      mockApi.post.mockResolvedValueOnce(room)
      const result = await sendLastBotChatsApi([{ id: 1 }], 'guest-123')
      expect(mockApi.post).toHaveBeenCalledWith(
        '/public/chat/message/handoff',
        { botMessages: [{ id: 1 }], guestUserId: 'guest-123' },
        { notify: false }
      )
      expect(result.id).toBe(1)
    })
  })

  describe('getChatStatisticApi', () => {
    it('calls correct endpoint', async () => {
      mockApi.get.mockResolvedValueOnce({ avgResponseTime: 100 })
      const result = await getChatStatisticApi(10, 5)
      expect(mockApi.get).toHaveBeenCalledWith('/chat/info/10/5/statistic')
    })
  })

  describe('getChatRoomsSearchApi', () => {
    it('searches chat rooms with qualification', async () => {
      mockApi.post.mockResolvedValueOnce({
        objectList: [
          {
            id: 1,
            userId: 1,
            status: 'on_going',
            collaboration: false,
            user: { id: 1 },
            technicianId: [],
            createdTime: 0,
            updatedTime: 0,
          },
        ],
        totalCount: 1,
      })
      const result = await getChatRoomsSearchApi([{ field: 'status' }], 10, 0)
      expect(mockApi.post).toHaveBeenCalledWith(
        '/chat/info/search/byqual',
        { qualDetails: [{ field: 'status' }] },
        expect.objectContaining({ params: { offset: 0, size: 10 } })
      )
      expect(result.chatRooms).toHaveLength(1)
      expect(result.total).toBe(1)
    })

    it('handles empty objectList', async () => {
      mockApi.post.mockResolvedValueOnce({ objectList: null, totalCount: 0 })
      const result = await getChatRoomsSearchApi([], 10, 0)
      expect(result.chatRooms).toEqual([])
      expect(result.total).toBe(0)
    })
  })

  describe('getChatInfosByIdsApi', () => {
    it('fetches rooms by ids and transforms', async () => {
      mockApi.post.mockResolvedValueOnce([
        {
          id: 1,
          userId: 1,
          status: 'on_going',
          collaboration: false,
          user: { id: 1 },
          technicianId: [],
          createdTime: 0,
          updatedTime: 0,
        },
      ])
      const result = await getChatInfosByIdsApi([1])
      expect(mockApi.post).toHaveBeenCalledWith(
        '/chat/info/byIds',
        { chatInfoIds: [1] },
        { notify: false }
      )
      expect(result).toHaveLength(1)
      expect(result[0].id).toBe(1)
    })
  })

  describe('getOngoingChatApi', () => {
    it('fetches ongoing chats for technician', async () => {
      mockApi.post.mockResolvedValueOnce({
        objectList: [
          {
            id: 1,
            userId: 1,
            status: 'on_going',
            collaboration: false,
            user: { id: 1 },
            technicianId: [5],
            createdTime: 0,
            updatedTime: 0,
          },
        ],
        totalCount: 1,
      })
      const result = await getOngoingChatApi(5)
      expect(mockApi.post).toHaveBeenCalledWith('/chat/info/search/byqual', expect.any(Object))
      expect(result).toHaveLength(1)
      expect(result[0].id).toBe(1)
    })
  })

  describe('getRequesterChatChannelApi', () => {
    it('fetches requester chat channel', async () => {
      const room = {
        id: 1,
        userId: 1,
        status: 'on_going',
        collaboration: false,
        user: { id: 1 },
        technicianId: [],
        createdTime: 0,
        updatedTime: 0,
      }
      mockApi.get.mockResolvedValueOnce(room)
      const result = await getRequesterChatChannelApi(1)
      expect(mockApi.get).toHaveBeenCalledWith('/cportal/chat/info/byRequester', { notify: false })
      expect(result.id).toBe(1)
    })
  })

  describe('getGuestUserChatChannelApi', () => {
    it('fetches guest user chat channel', async () => {
      const room = {
        id: 1,
        userId: 1,
        status: 'on_going',
        collaboration: false,
        user: { id: 1 },
        technicianId: [],
        createdTime: 0,
        updatedTime: 0,
      }
      mockApi.get.mockResolvedValueOnce(room)
      const result = await getGuestUserChatChannelApi('guest-123')
      expect(mockApi.get).toHaveBeenCalledWith('/public/chat/info/guest-123', { notify: false })
      expect(result.id).toBe(1)
    })
  })

  describe('getChatChannelsApi', () => {
    it('builds qualification for ids filter', async () => {
      mockApi.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getChatChannelsApi({ ids: [1, 2] }, 10, 0)
      expect(mockApi.post).toHaveBeenCalled()
    })

    it('builds qualification for userId filter', async () => {
      mockApi.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getChatChannelsApi({ userId: [1] }, 10, 0)
      expect(mockApi.post).toHaveBeenCalled()
    })

    it('builds qualification for status filter', async () => {
      mockApi.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getChatChannelsApi({ status: ['on_going'] }, 10, 0)
      expect(mockApi.post).toHaveBeenCalled()
    })

    it('builds qualification for date range filter', async () => {
      mockApi.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getChatChannelsApi({ startDate: 100, endDate: 200 }, 10, 0)
      expect(mockApi.post).toHaveBeenCalled()
    })

    it('builds qualification for userIdNotIn filter', async () => {
      mockApi.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getChatChannelsApi({ userIdNotIn: [3] }, 10, 0)
      expect(mockApi.post).toHaveBeenCalled()
    })

    it('uses default limit and offset', async () => {
      mockApi.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getChatChannelsApi({})
      expect(mockApi.post).toHaveBeenCalledWith(
        '/chat/info/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: { offset: 0, size: 1000 } })
      )
    })

    it('returns items and total', async () => {
      mockApi.post.mockResolvedValueOnce({
        objectList: [
          {
            id: 1,
            userId: 1,
            status: 'on_going',
            collaboration: false,
            user: { id: 1 },
            technicianId: [],
            createdTime: 0,
            updatedTime: 0,
          },
        ],
        totalCount: 1,
      })
      const result = await getChatChannelsApi({}, 10, 0)
      expect(result.items).toHaveLength(1)
      expect(result.total).toBe(1)
    })
  })

  describe('getChatCollaborationsApi', () => {
    it('fetches collaboration rooms', async () => {
      mockApi.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const result = await getChatCollaborationsApi(10, 0)
      expect(mockApi.post).toHaveBeenCalledWith(
        '/chat/info/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: { offset: 0, size: 10 } })
      )
      expect(result.items).toEqual([])
      expect(result.total).toBe(0)
    })

    it('uses default limit and offset', async () => {
      mockApi.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getChatCollaborationsApi()
      expect(mockApi.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ params: { offset: 0, size: 1000 } })
      )
    })
  })

  describe('updateChatRoomApi', () => {
    it('updates a chat room', async () => {
      mockApi.patch.mockResolvedValueOnce({ id: 1 })
      await updateChatRoomApi(1, { status: 'completed' })
      expect(mockApi.patch).toHaveBeenCalledWith(
        '/chat/info/1',
        { status: 'completed' },
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })

  describe('getChatSupportedUsersApi', () => {
    it('fetches supported users', async () => {
      mockApi.get.mockResolvedValueOnce({ objectList: [{ id: 1, name: 'User' }] })
      const result = await getChatSupportedUsersApi()
      expect(mockApi.get).toHaveBeenCalledWith('/chat/config/supportedUser')
      expect(result).toHaveLength(1)
      expect(result[0]).toHaveProperty('transformed', true)
    })

    it('handles null objectList', async () => {
      mockApi.get.mockResolvedValueOnce({ objectList: null })
      const result = await getChatSupportedUsersApi()
      expect(result).toEqual([])
    })
  })

  describe('getPendingCountApi', () => {
    it('returns pending count', async () => {
      mockApi.get.mockResolvedValueOnce({ total: 7 })
      const result = await getPendingCountApi()
      expect(mockApi.get).toHaveBeenCalledWith('/chat/info/pendingCount', { notify: false })
      expect(result).toBe(7)
    })
  })

  describe('getUnAnswerBotResponseApi', () => {
    it('fetches unanswer bot responses', async () => {
      mockApi.post.mockResolvedValueOnce({
        objectList: [{ id: 1, message: 'q', chatInfoIds: [] }],
        totalCount: 1,
      })
      const result = await getUnAnswerBotResponseApi(10, 0)
      expect(mockApi.post).toHaveBeenCalledWith(
        '/unanswerbotresponse/search/byqual',
        {},
        expect.objectContaining({ params: { offset: 0, size: 10 } })
      )
      expect(result.items).toHaveLength(1)
      expect(result.total).toBe(1)
    })

    it('uses default limit and offset', async () => {
      mockApi.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getUnAnswerBotResponseApi()
      expect(mockApi.post).toHaveBeenCalledWith(
        expect.any(String),
        {},
        expect.objectContaining({ params: { offset: 0, size: 1000 } })
      )
    })
  })

  describe('getRequesterChatSessionApi', () => {
    it('fetches requester chat session', async () => {
      const room = {
        id: 1,
        userId: 1,
        status: 'on_going',
        collaboration: false,
        user: { id: 1 },
        technicianId: [],
        createdTime: 0,
        updatedTime: 0,
      }
      mockApi.get.mockResolvedValueOnce(room)
      const result = await getRequesterChatSessionApi()
      expect(mockApi.get).toHaveBeenCalledWith('cportal/chat/info/getMySession', { notify: false })
      expect(result.id).toBe(1)
    })
  })

  describe('createRequesterChatSessionApi', () => {
    it('creates requester chat session', async () => {
      const room = {
        id: 1,
        userId: 1,
        status: 'on_going',
        collaboration: false,
        user: { id: 1 },
        technicianId: [],
        createdTime: 0,
        updatedTime: 0,
      }
      mockApi.get.mockResolvedValueOnce({
        chatInfoRest: room,
        responseList: [],
        technicianTalking: true,
      })
      const result = await createRequesterChatSessionApi()
      expect(result.channel.id).toBe(1)
      expect(result.history).toEqual([])
      expect(result.technicianTalking).toBe(true)
    })
  })

  describe('clearOldAndCreateNewChatSessionApi', () => {
    it('clears old and creates new session', async () => {
      const room = {
        id: 1,
        userId: 1,
        status: 'on_going',
        collaboration: false,
        user: { id: 1 },
        technicianId: [],
        createdTime: 0,
        updatedTime: 0,
      }
      mockApi.get.mockResolvedValueOnce({
        chatInfoRest: room,
        responseList: [],
        technicianTalking: false,
      })
      const result = await clearOldAndCreateNewChatSessionApi()
      expect(result.channel.id).toBe(1)
    })
  })

  describe('guestUserChatWithTechnicianCreateNewChatSessionApi', () => {
    it('creates guest session', async () => {
      const room = {
        id: 1,
        userId: 1,
        status: 'on_going',
        collaboration: false,
        user: { id: 1 },
        technicianId: [],
        createdTime: 0,
        updatedTime: 0,
      }
      mockApi.get.mockResolvedValueOnce(room)
      const result = await guestUserChatWithTechnicianCreateNewChatSessionApi('channel-1')
      expect(encodePublicId).toHaveBeenCalledWith('channel-1')
      expect(mockApi.get).toHaveBeenCalledWith('/public/chat/info/getSession/channel-1', {
        notify: false,
      })
      expect(result.id).toBe(1)
    })
  })

  describe('createRequesterChatChannelApi', () => {
    it('creates requester chat channel', async () => {
      const room = {
        id: 1,
        userId: 5,
        status: 'pending',
        collaboration: false,
        user: { id: 5 },
        technicianId: [],
        createdTime: 0,
        updatedTime: 0,
      }
      mockApi.post.mockResolvedValueOnce(room)
      const result = await createRequesterChatChannelApi(5)
      expect(mockApi.post).toHaveBeenCalledWith(
        '/chat/info',
        { userId: 5, status: 'pending' },
        { notify: false }
      )
      expect(result.id).toBe(1)
    })
  })

  describe('sendMessageApi', () => {
    it('sends message for logged in user', async () => {
      mockApi.post.mockResolvedValueOnce({ objectList: [{ id: 1 }] })
      const result = await sendMessageApi({ message: 'hello' })
      expect(mockApi.post).toHaveBeenCalledWith(
        '/chatbot/user/response',
        expect.objectContaining({ serverTransformed: true })
      )
      expect(result).toHaveLength(1)
    })
  })

  describe('chatPreviewSendMessageApi', () => {
    it('sends preview message', async () => {
      mockApi.post.mockResolvedValueOnce({ objectList: [{ id: 1 }] })
      const result = await chatPreviewSendMessageApi({ message: 'test' }, 'flow-1', { lang: 'en' })
      expect(mockApi.post).toHaveBeenCalledWith(
        '/chatbot/flow-1/preview/user/response',
        expect.objectContaining({ serverTransformed: true }),
        expect.objectContaining({ params: { lang: 'en' } })
      )
      expect(result).toHaveLength(1)
    })
  })

  // The global mock encodes as String(id), which can't tell raw from masked ids.
  describe('masked chat session and chat flow ids', () => {
    beforeEach(() => {
      encodePublicId.mockImplementation((id) => `enc-${id}`)
    })

    afterEach(() => {
      encodePublicId.mockImplementation((id) => String(id))
      isLoggedIn.mockReturnValue(true)
    })

    it('getChatHistoryApi masks the room id', async () => {
      mockApi.post.mockResolvedValueOnce({ objectList: [] })
      await getChatHistoryApi(10, 0, 20)
      expect(mockApi.post.mock.calls[0][0]).toBe('/chat/enc-10/details/search/byqual')
    })

    it('getChatHistoryApi masks the room id for a guest', async () => {
      isLoggedIn.mockReturnValue(false)
      mockApi.post.mockResolvedValueOnce({ objectList: [] })
      await getChatHistoryApi(10, 0, 20)
      expect(mockApi.post.mock.calls[0][0]).toBe('public/chat/enc-10/details/search/byqual')
    })

    it('createMessageApi masks the room id', async () => {
      mockApi.post.mockResolvedValueOnce({ id: 1, message: 'hi' })
      await createMessageApi(10, 'hi', [])
      expect(mockApi.post.mock.calls[0][0]).toBe('/chat/enc-10/details')
    })

    it('createMessageApi masks the room id for a guest', async () => {
      isLoggedIn.mockReturnValue(false)
      mockApi.post.mockResolvedValueOnce({ id: 1, message: 'hi' })
      await createMessageApi(10, 'hi', [])
      expect(mockApi.post.mock.calls[0][0]).toBe('public/chat/enc-10/details')
    })

    it('chat history and send use /cportal with the masked room id for a portal user', async () => {
      isPortalLogin.mockReturnValue(true)
      mockApi.post.mockResolvedValueOnce({ objectList: [] })
      mockApi.post.mockResolvedValueOnce({ id: 1, message: 'hi' })
      await getChatHistoryApi(10, 0, 20)
      await createMessageApi(10, 'hi', [])
      isPortalLogin.mockReturnValue(false)
      expect(mockApi.post.mock.calls[0][0]).toBe('/cportal/chat/enc-10/details/search/byqual')
      expect(mockApi.post.mock.calls[1][0]).toBe('/cportal/chat/enc-10/details')
    })

    it('claimChatApi masks the room and technician ids', async () => {
      mockApi.get.mockResolvedValueOnce({ id: 1, user: { id: 1 }, technicianId: [5] })
      await claimChatApi(1, 5)
      expect(mockApi.get).toHaveBeenCalledWith('/chat/enc-1/info/claimTo/enc-5')
    })

    it('tranferChatApi masks the room and technician ids', async () => {
      mockApi.get.mockResolvedValueOnce({})
      await tranferChatApi(1, 5)
      expect(mockApi.get).toHaveBeenCalledWith('/chat/enc-1/info/transferTo/enc-5')
    })

    it('chatPreviewSendMessageApi masks the chat flow id', async () => {
      mockApi.post.mockResolvedValueOnce({ objectList: [] })
      await chatPreviewSendMessageApi({ message: 'test' }, 7)
      expect(mockApi.post.mock.calls[0][0]).toBe('/chatbot/enc-7/preview/user/response')
    })

    it('getAIBotChatHistoryApi masks the room id', async () => {
      mockApi.post.mockResolvedValueOnce({ objectList: [] })
      await getAIBotChatHistoryApi(10, 0, 20)
      expect(mockApi.post.mock.calls[0][0]).toBe('chatbot/enc-10/details/search/byqual')
    })
  })
})
