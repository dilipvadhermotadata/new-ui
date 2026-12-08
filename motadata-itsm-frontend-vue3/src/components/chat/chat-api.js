import api from '@api'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
  transformBinaryQualForServer,
} from '@data/qualification'
import { transformUser } from '@data/user'
import { transformMessageForServer, transformMessage } from '@data/ai-bot'
import { getRootTranslator, getRootPluaralTranslator } from '@/utils/get-module-translator'
import { isLoggedIn, isPortalLogin } from '@utils/auth'
import { encodePublicId } from '@utils/public-id-codec'
import { portalPrefix } from '@utils/portal-path'

// AIDEV-NOTE: Migrated from Vue 2 - 2025-01-24
// Original: /vue2-code/src/components/chat/chat-api.js
// Changes: Direct migration, no changes needed for API functions
// Verified: All API endpoints and transformations

const __rootTc = getRootPluaralTranslator()
const __rootT = getRootTranslator()

export const transformRoom = (room) => ({
  id: room.id,
  owner: room.userId,
  status: room.status,
  isCollaboration: room.collaboration,
  user: transformUser(room.user),
  technicians: room.technicianId,
  members: [...(room.technicianId || []), room.userId],
  contextList: room.contextList || [],
  createdAt: room.createdTime,
  updatedAt: room.updatedTime,
})

export const transformUnAnswerBotResponse = (unanswerbot) => ({
  id: unanswerbot.id,
  message: unanswerbot.message,
  chatInfoIds: unanswerbot.chatInfoIds,
})

export function getRoomBetweenTechnicianApi(owner, userId) {
  return api
    .get(`/chat/info/collaboration/between/${encodePublicId(owner)}/and/${encodePublicId(userId)}`)
    .then((data) => transformRoom(data))
}

export function getChatRoomByIdApi(roomId) {
  return api.get(`/chat/info/${encodePublicId(roomId)}`).then((data) => transformRoom(data))
}

export function getChatHistoryApi(roomId, offset, size) {
  return api
    .post(
      `${isLoggedIn() ? (isPortalLogin() ? '/cportal/' : '/') : 'public/'}chat/${encodePublicId(roomId)}/details/search/byqual`,
      {},
      {
        notify: false,
        params: {
          offset,
          size,
        },
      }
    )
    .then((data) => {
      return {
        messages: (data.objectList || []).map(transformMessage),
        total: data.totalCount,
      }
    })
}

export function createMessageApi(roomId, message, fileAttachments) {
  return api
    .post(
      `${isLoggedIn() ? (isPortalLogin() ? '/cportal/' : '/') : 'public/'}chat/${encodePublicId(roomId)}/details`,
      {
        fileAttachments,
        message,
      },
      {
        notify: false,
      }
    )
    .then(transformMessage)
}

export function getRequesterChatChannelApi(requesterId) {
  return api
    .get(`/cportal/chat/info/byRequester`, { notify: false })
    .then((data) => transformRoom(data))
}

export function getGuestUserChatChannelApi(guestUserId) {
  return api
    .get(`/public/chat/info/${encodePublicId(guestUserId)}`, { notify: false })
    .then((data) => transformRoom(data))
}

export function claimChatApi(roomId, technicianId) {
  return api.get(`/chat/${encodePublicId(roomId)}/info/claimTo/${encodePublicId(technicianId)}`)
}

export function tranferChatApi(roomId, technicianId) {
  return api.get(`/chat/${encodePublicId(roomId)}/info/transferTo/${encodePublicId(technicianId)}`)
}

export function getAvailableTechniciansForChatTransferApi(roomId) {
  return api.get(`/chat/info/${roomId}/available_technicians`).then((data) => {
    return data.map(transformUser)
  })
}

export function joinChatApi(roomId) {
  return api.put(`/chat/info/${roomId}/join`).then(transformRoom)
}

export function pingChatApi(roomId) {
  return api.put(`/chat/info/${roomId}/ping`).then(transformRoom)
}

export function getAdminNTechnicianRoomsApi() {
  return api.get('/chat/info/admin/technician').then((data) => {
    return data.map((room) => transformRoom(room))
  })
}

export function getOpenChatsCountForPortalLoginApi() {
  return api.get(`/cportal/chat/info/count`, { notify: false })
}

export function getBotConversationApi() {
  return api.get('/public/chat/bot/message').then((data) => {
    return (data || []).map(transformMessage)
  })
}

export function getBotUnAnswerApi() {
  return api.get('/chat/bot/unanswer').then((data) => {
    return (data || []).map(transformUnAnswerBotResponse)
  })
}

export function deleteBotUnAnswerApi(id) {
  return api.delete(`/chat/bot/unanswer/${id}`)
}

export function sendBotUnAnswerApi(message, chatInfoIds) {
  return api.post('/chat/bot/unanswer', {
    message,
    chatInfoIds,
  })
}

export function createChatDetailsBotApi(message) {
  return api
    .post(`/public/chat/bot/message`, transformMessageForServer({ message }), {
      notify: false,
    })
    .then(transformMessage)
}

export function updateChatDetailsBotApi(id, rating) {
  return api
    .put(`/public/chat/bot/message/${id}`, { rating }, { notify: false })
    .then(transformMessage)
}

export function sendLastBotChatsApi(botMessages, guestUserId) {
  return api
    .post(`/public/chat/message/handoff`, { botMessages, guestUserId }, { notify: false })
    .then(transformRoom)
}

export function getChatStatisticApi(roomId, customerId) {
  return api.get(`/chat/info/${roomId}/${customerId}/statistic`)
}

export function getChatRoomsSearchApi(qualDetails, size, offset) {
  return api
    .post(
      `/chat/info/search/byqual`,
      { qualDetails },
      {
        notify: false,
        params: {
          offset,
          size,
        },
      }
    )
    .then((data) => {
      return {
        chatRooms: (data.objectList || []).map((room) => transformRoom(room)),
        total: data.totalCount,
      }
    })
}

export function getChatInfosByIdsApi(chatInfoIds) {
  return api.post('/chat/info/byIds', { chatInfoIds }, { notify: false }).then((data) => {
    return data.map((room) => transformRoom(room))
  })
}

export function markChatRoomAsComplete(roomId) {
  return api
    .put(`/chat/info/${roomId}/complete`, undefined, {
      notify: false,
    })
    .then(transformRoom)
}

export function markChatRoomAsInComplete(roomId) {
  return api
    .put(`/chat/info/${roomId}/incomplete`, undefined, {
      notify: false,
    })
    .then(transformRoom)
}

export function getOngoingChatApi(technicianId) {
  return api
    .post(`/chat/info/search/byqual`, {
      qualDetails: buildFlatQualificationStructure([
        buildRelationalQualificationStructure('status', 'equal', 'on_going', 'enum', 'db'),
        buildRelationalQualificationStructure(
          'technicianId',
          'any_member_or_all_members_exist',
          [technicianId],
          'long',
          'db'
        ),
        buildRelationalQualificationStructure('collaboration', 'equal', false, 'boolean', 'db'),
      ]),
    })
    .then((data) => (data.objectList || []).map(transformRoom))
}

export function getRequesterChatSessionApi() {
  return api
    .get(`cportal/chat/info/getMySession`, {
      notify: false,
    })
    .then((data) => transformRoom(data))
}

export function createRequesterChatSessionApi() {
  return api
    .get(`${isLoggedIn() ? 'cportal' : 'public'}/chat/info/createMySession`, {
      notify: false,
    })
    .then((data) => {
      return {
        channel: transformRoom(data.chatInfoRest),
        history: data.responseList,
        technicianTalking: data.technicianTalking,
      }
    })
}

export function clearOldAndCreateNewChatSessionApi() {
  return api
    .get(`${isLoggedIn() ? 'cportal' : 'public'}/chat/info/createMyNewSession`, { notify: false })
    .then((data) => {
      return {
        channel: transformRoom(data.chatInfoRest),
        history: data.responseList,
        technicianTalking: data.technicianTalking,
      }
    })
}

export function guestUserChatWithTechnicianCreateNewChatSessionApi(channelId) {
  return api
    .get(`/public/chat/info/getSession/${encodePublicId(channelId)}`, { notify: false })
    .then((data) => transformRoom(data))
}

export function createRequesterChatChannelApi(requesterId) {
  return api
    .post(
      `${portalPrefix()}/chat/info`,
      { userId: requesterId, status: 'pending' },
      { notify: false }
    )
    .then((data) => transformRoom(data))
}

export function sendMessageApi(data) {
  return api
    .post(
      `${!isLoggedIn() ? 'public' : ''}/chatbot/user${!isLoggedIn() ? '/guest' : ''}/response`,
      transformMessageForServer(data)
    )
    .then((data) => {
      return (data.objectList || []).map(transformMessage)
    })
}

export function chatPreviewSendMessageApi(data, chatflowId, additionParams = {}) {
  return api
    .post(
      `/chatbot/${encodePublicId(chatflowId)}/preview/user/response`,
      transformMessageForServer(data),
      {
        params: {
          ...additionParams,
        },
      }
    )
    .then((data) => {
      return (data.objectList || []).map(transformMessage)
    })
}

export function getChatChannelsApi(filter, limit, offset) {
  let quals = []
  if ('ids' in filter) {
    quals.push(buildRelationalQualificationStructure('id', 'in', filter.ids, 'long', 'db'))
  }
  if ('userId' in filter) {
    quals.push(buildRelationalQualificationStructure('userId', 'in', filter.userId, 'long', 'db'))
  }
  if ('userIdNotIn' in filter) {
    quals.push(
      buildRelationalQualificationStructure('userId', 'not_in', filter.userIdNotIn, 'long', 'db')
    )
  }
  if ('status' in filter) {
    quals.push(buildRelationalQualificationStructure('status', 'in', filter.status, 'enum', 'db'))
    quals.push(
      buildRelationalQualificationStructure('collaboration', 'equal', false, 'boolean', 'db')
    )
  }
  if ('startDate' in filter && 'endDate' in filter) {
    quals.push(
      buildRelationalQualificationStructure(
        'createdTime',
        'between',
        [filter.startDate, filter.endDate],
        'long',
        'db'
      )
    )
  }
  return api
    .post(
      `${portalPrefix()}/chat/info/search/byqual`,
      {
        qualDetails: buildFlatQualificationStructure([...quals]),
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformRoom),
        total: data.totalCount,
      }
    })
}

export function getChatCollaborationsApi(limit, offset) {
  return api
    .post(
      `/chat/info/search/byqual`,
      {
        qualDetails: buildFlatQualificationStructure([
          buildRelationalQualificationStructure('collaboration', 'equal', true, 'boolean', 'db'),
          transformBinaryQualForServer(
            buildRelationalQualificationStructure(
              'technicianId',
              'any_member_or_all_members_exist',
              'current_user',
              'variable',
              'db'
            ),
            buildRelationalQualificationStructure(
              'createdById',
              'equal',
              'current_user',
              'variable',
              'db'
            ),
            'or'
          ),
        ]),
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformRoom),
        total: data.totalCount,
      }
    })
}

export function updateChatRoomApi(roomId, data) {
  return api.patch(`/chat/info/${encodePublicId(roomId)}`, data, {
    message: __rootT('updated_successfully', {
      resource: __rootTc('chat', 1),
    }),
  })
}

export function getChatSupportedUsersApi() {
  return api
    .get('/chat/config/supportedUser')
    .then((data) => (data.objectList || []).map(transformUser))
}

export function getPendingCountApi() {
  return api
    .get(`${portalPrefix()}/chat/info/pendingCount`, { notify: false })
    .then((data) => data.total)
}

export function getUnAnswerBotResponseApi(limit, offset) {
  return api
    .post(
      `/unanswerbotresponse/search/byqual`,
      {},
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformUnAnswerBotResponse),
        total: data.totalCount,
      }
    })
}

export const ChatStatus = {
  PENDING: 'pending',
  IN_PROGRESS: 'in_progress',
  COMPLETE: 'complete',
}

export const MessageType = {
  TEXT: 'text',
  FILE: 'file',
  SYSTEM: 'system',
}

// AI Bot specific APIs
export function getAIBotChatHistoryApi(roomId, offset, size) {
  let apiSignature = `chatbot/${encodePublicId(roomId)}/details/search/byqual`
  if (!isLoggedIn()) {
    apiSignature = `public/${apiSignature}`
  } else if (isPortalLogin()) {
    apiSignature = `cportal/${apiSignature}`
  }

  if (apiSignature) {
    return api
      .post(
        apiSignature,
        {},
        {
          notify: false,
          params: {
            offset,
            size,
            sort_by: 'createdTime',
          },
        }
      )
      .then((data) => {
        return {
          messages: (data.objectList || []).map(transformMessage),
          total: data.totalCount,
        }
      })
  }
  return Promise.resolve()
}
