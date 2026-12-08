import { ref, computed } from 'vue'
import { getAiWebSocket } from '@/components/ai-chatbot/services/websocket-service'
import { getWebsitePagesApi, getAiKnowledgeApi } from '@/modules/ai-management/ai-management-api'
import { useLicenseComputed } from '@/state/license/helpers'
import constants from '@/constants'

const ragStateMap = ref({})

let wsUnsubscribe = null
let wsSubscriptionId = null
let subscribePromise = null

export function useRagCrawling(initialDocId = null) {
  const ws = getAiWebSocket()
  const { availableModules } = useLicenseComputed()

  // Idempotent: connects, subscribes, awaits SUBSCRIBED ack.
  // Subsequent callers reuse the same promise.
  const subscribe = () => {
    if (!availableModules.value.includes(constants.AI_STUDIO)) {
      return Promise.resolve()
    }
    if (subscribePromise) return subscribePromise

    subscribePromise = (async () => {
      try {
        await ws.connect()
        if (!wsUnsubscribe) {
          wsUnsubscribe = ws.onMessage(handleRagMessage)
        }
        if (!wsSubscriptionId) {
          wsSubscriptionId = ws.subscribeToTopic('/topic/rag-status')
        }
        if (wsSubscriptionId) {
          await ws.waitForConfirm(wsSubscriptionId)
        }
      } catch (error) {
        subscribePromise = null // allow retry on next call
        throw error
      }
    })()

    return subscribePromise
  }

  const ensureState = (docId) => {
    if (!docId) return
    if (!ragStateMap.value[docId]) {
      ragStateMap.value[docId] = {
        pages: [],
        crawledData: null,
        isCrawling: false,
        lastError: null,
        crawlingFinished: false,
      }
    }
    return ragStateMap.value[docId]
  }

  const handleRagMessage = async (payload, destination) => {
    if (destination === '/topic/rag-status') {
      const docId = payload?.documentId || payload?.id
      if (!docId) {
        console.warn('[useRagCrawling] No docId in payload')
        return
      }

      const state = ensureState(docId)

      state.crawledData = payload

      if (payload && Array.isArray(payload.pages)) {
        state.pages = payload.pages
      } else if (Array.isArray(payload)) {
        state.pages = payload
      }

      state.isCrawling = true

      // Status now comes as lowercase string: 'completed', 'crawled', etc.
      const normalizedStatus =
        typeof payload.status === 'string' ? payload.status.toLowerCase() : null

      if (payload && (normalizedStatus === 'completed' || normalizedStatus === 'crawled')) {
        try {
          const pages = await getWebsitePagesApi(docId)
          state.pages = pages || []
        } catch (error) {
          console.error('[useRagCrawling] Failed to fetch final pages:', error)
          state.lastError = error
        }
        state.isCrawling = false
        state.crawlingFinished = true
        return
      }
    }
  }

  const startListening = async (docId = null) => {
    if (!availableModules.value.includes(constants.AI_STUDIO)) {
      return
    }

    // Subscribe FIRST and wait for SUBSCRIBED ack so the broker has
    // registered our consumer before any caller fires a backend action
    // that emits MESSAGE frames on /topic/rag-status.
    try {
      await subscribe()
    } catch (error) {
      const id = docId || initialDocId
      if (id) {
        ensureState(id).isCrawling = false
        ensureState(id).lastError = error
      }
      return
    }

    const targetDocId = docId || initialDocId
    if (!targetDocId) return

    const state = ensureState(targetDocId)
    state.isCrawling = true
    state.lastError = null

    try {
      const knowledgeSource = await getAiKnowledgeApi(targetDocId)
      const status = knowledgeSource.lastAiKnowledgeProcessingStatus

      if (
        status === 'Indexed' ||
        status === 'Completed' ||
        status === 'Partially Indexed' ||
        status === 'Crawled'
      ) {
        state.isCrawling = false
        state.crawlingFinished = true
        const pages = await getWebsitePagesApi(targetDocId)
        state.pages = pages || []
        if (knowledgeSource.metadata) {
          state.crawledData = { metadata: knowledgeSource.metadata }
        }
      } else if (status === 'Failed') {
        state.isCrawling = false
        state.lastError = new Error('Previous crawl failed')
      } else {
        state.isCrawling = true
      }
    } catch (e) {
      console.error('[useRagCrawling] Failed to check initial status:', e)
    }
  }

  const stopListening = () => {
    if (wsSubscriptionId) {
      ws.unsubscribeFromTopic(wsSubscriptionId)
      wsSubscriptionId = null
    }
    if (wsUnsubscribe) {
      wsUnsubscribe()
      wsUnsubscribe = null
    }
    subscribePromise = null
  }

  const resetState = (docId) => {
    const targetDocId = docId || initialDocId
    if (targetDocId && ragStateMap.value[targetDocId]) {
      ragStateMap.value[targetDocId].pages = []
      ragStateMap.value[targetDocId].isCrawling = false
      ragStateMap.value[targetDocId].crawlingFinished = false
    } else if (!targetDocId) {
      ragStateMap.value = {}
    }
  }

  // Local refs/computed for the specific docId
  const currentDocId = ref(initialDocId)
  const ragPages = computed(() => {
    return currentDocId.value ? ragStateMap.value[currentDocId.value]?.pages || [] : []
  })
  const isCrawling = computed(() => {
    return currentDocId.value
      ? ragStateMap.value[currentDocId.value]?.isCrawling || false
      : false
  })
  const lastError = computed(() => {
    return currentDocId.value ? ragStateMap.value[currentDocId.value]?.lastError || null : null
  })

  const crawledData = computed(() => {
    return currentDocId.value ? ragStateMap.value[currentDocId.value]?.crawledData || {} : {}
  })

  const loadPages = async (docId) => {
    if (!availableModules.value.includes(constants.AI_STUDIO)) {
      return
    }

    const targetDocId = docId || initialDocId
    if (targetDocId) {
      const state = ensureState(targetDocId)
      state.isCrawling = true
      state.lastError = null

      try {
        const pages = await getWebsitePagesApi(targetDocId)
        state.pages = pages || []
        state.crawlingFinished = true
      } catch (error) {
        console.error('[useRagCrawling] Failed to load pages:', error)
        state.lastError = error
      } finally {
        state.isCrawling = false
      }
    }
  }

  return {
    ragPages,
    crawledData,
    currentDocumentId: currentDocId,
    isCrawling,
    lastError,
    ragStateMap,
    subscribe,
    startListening,
    stopListening,
    resetState,
    loadPages,
  }
}
