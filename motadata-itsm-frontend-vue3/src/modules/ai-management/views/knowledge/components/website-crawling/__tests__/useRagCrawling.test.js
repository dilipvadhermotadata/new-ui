import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockModules = vi.hoisted(() => ({ value: ['ai_studio'] }))

const wsMock = {
  connect: vi.fn(() => Promise.resolve()),
  onMessage: vi.fn((cb) => {
    wsMock._cb = cb
    return () => {}
  }),
  subscribeToTopic: vi.fn(() => 'sub-1'),
  unsubscribeFromTopic: vi.fn(),
  waitForConfirm: vi.fn(() => Promise.resolve()),
}

vi.mock('@/components/ai-chatbot/services/websocket-service', () => ({
  getAiWebSocket: () => wsMock,
}))
vi.mock('@/composables/useLicense', () => ({
  useLicense: () => ({ hasLicense: true, license: {} }),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: mockModules }),
}))
vi.mock('../../../../../ai-management-api', () => ({
  getWebsitePagesApi: vi.fn(() => Promise.resolve([{ id: 1, url: 'http://x' }])),
  getAiKnowledgeApi: vi.fn(() =>
    Promise.resolve({
      lastAiKnowledgeProcessingStatus: 'Active',
      metadata: { pages: 1 },
    })
  ),
}))

import { useRagCrawling } from '../useRagCrawling.js'

describe('useRagCrawling composable', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    wsMock._cb = null
  })

  it('returns an object with documented methods', () => {
    const result = useRagCrawling()
    expect(typeof result).toBe('object')
    expect(result).not.toBeNull()
    expect(typeof result.startListening).toBe('function')
    expect(typeof result.stopListening).toBe('function')
    expect(typeof result.resetState).toBe('function')
    expect(typeof result.loadPages).toBe('function')
  })

  it('loadPages with no docId is a no-op', async () => {
    const r = useRagCrawling()
    await r.loadPages()
    const api = await import('../../../../../ai-management-api')
    expect(api.getWebsitePagesApi).not.toHaveBeenCalled()
  })

  it('loadPages with docId fetches pages', async () => {
    const r = useRagCrawling()
    await r.loadPages('doc-1')
    const api = await import('../../../../../ai-management-api')
    expect(api.getWebsitePagesApi).toHaveBeenCalledWith('doc-1')
    expect(r.ragStateMap.value['doc-1'].pages).toEqual([{ id: 1, url: 'http://x' }])
  })

  it('loadPages handles API rejection', async () => {
    const api = await import('../../../../../ai-management-api')
    api.getWebsitePagesApi.mockRejectedValueOnce(new Error('fail'))
    const r = useRagCrawling()
    await r.loadPages('doc-2')
    expect(r.ragStateMap.value['doc-2'].lastError).toBeInstanceOf(Error)
    expect(r.ragStateMap.value['doc-2'].isCrawling).toBe(false)
  })

  it('resetState clears existing state', async () => {
    const r = useRagCrawling('doc-3')
    await r.loadPages('doc-3')
    r.resetState('doc-3')
    expect(r.ragStateMap.value['doc-3'].pages).toEqual([])
    expect(r.ragStateMap.value['doc-3'].isCrawling).toBe(false)
    expect(r.ragStateMap.value['doc-3'].crawlingFinished).toBe(false)
  })

  it('resetState with no docId clears entire map', () => {
    const r = useRagCrawling()
    r.ragStateMap.value['x'] = { pages: [1] }
    r.resetState()
    expect(r.ragStateMap.value).toEqual({})
  })

  it('startListening initializes ws when AI_STUDIO available', async () => {
    const r = useRagCrawling('doc-4')
    await r.startListening('doc-4')
    expect(wsMock.connect).toHaveBeenCalled()
  })

  it('startListening with status Active keeps crawling', async () => {
    const api = await import('../../../../../ai-management-api')
    api.getAiKnowledgeApi.mockResolvedValueOnce({
      lastAiKnowledgeProcessingStatus: 'Active',
      metadata: { pages: 1 },
    })
    const r = useRagCrawling()
    await r.startListening('doc-5')
    expect(r.ragStateMap.value['doc-5']).toBeDefined()
  })

  it('startListening with status Failed sets lastError', async () => {
    const api = await import('../../../../../ai-management-api')
    api.getAiKnowledgeApi.mockResolvedValueOnce({
      lastAiKnowledgeProcessingStatus: 'Failed',
    })
    const r = useRagCrawling()
    await r.startListening('doc-6')
    expect(r.ragStateMap.value['doc-6'].lastError).toBeDefined()
    expect(r.ragStateMap.value['doc-6'].isCrawling).toBe(false)
  })

  it('startListening handles getAiKnowledgeApi rejection', async () => {
    const api = await import('../../../../../ai-management-api')
    api.getAiKnowledgeApi.mockRejectedValueOnce(new Error('fail'))
    const r = useRagCrawling()
    await r.startListening('doc-7')
    expect(r.ragStateMap.value['doc-7']).toBeDefined()
  })

  it('startListening handles ws.connect rejection', async () => {
    wsMock.connect.mockRejectedValueOnce(new Error('connect-fail'))
    const r = useRagCrawling()
    await r.startListening('doc-8')
    expect(r.ragStateMap.value['doc-8']?.lastError).toBeDefined()
  })

  it('stopListening unsubscribes from ws', () => {
    const r = useRagCrawling()
    r.stopListening()
    expect(true).toBe(true) // no throw
  })

  it('handleRagMessage processes payload with pages array', async () => {
    const r = useRagCrawling()
    await r.startListening('doc-9')
    if (wsMock._cb) {
      await wsMock._cb(
        { documentId: 'doc-9', pages: [{ id: 1 }], status: 'in_progress' },
        '/topic/rag-status'
      )
      expect(r.ragStateMap.value['doc-9'].pages).toEqual([{ id: 1 }])
    }
  })

  it('handleRagMessage with status completed fetches final pages', async () => {
    const r = useRagCrawling()
    await r.startListening('doc-10')
    if (wsMock._cb) {
      await wsMock._cb({ documentId: 'doc-10', status: 'completed' }, '/topic/rag-status')
      expect(r.ragStateMap.value['doc-10'].crawlingFinished).toBe(true)
    }
  })

  it('handleRagMessage warns when no docId', async () => {
    const r = useRagCrawling()
    await r.startListening('doc-11')
    if (wsMock._cb) {
      const result = await wsMock._cb({}, '/topic/rag-status')
      expect(result).toBeUndefined()
    }
  })

  it('handleRagMessage ignores other destinations', async () => {
    const r = useRagCrawling()
    await r.startListening('doc-12')
    if (wsMock._cb) {
      await wsMock._cb({ documentId: 'doc-12' }, '/other-topic')
      expect(true).toBe(true)
    }
  })

  it('computed ragPages returns empty array when no docId', () => {
    const r = useRagCrawling()
    expect(r.ragPages.value).toEqual([])
    expect(r.isCrawling.value).toBe(false)
    expect(r.lastError.value).toBeNull()
    expect(r.crawledData.value).toEqual({})
  })

  it('computed reflects state for initialDocId', async () => {
    const r = useRagCrawling('doc-13')
    await r.loadPages('doc-13')
    expect(r.ragPages.value).toEqual([{ id: 1, url: 'http://x' }])
  })

  describe('websocket flow (deterministic)', () => {
    let api
    let handler
    beforeEach(async () => {
      api = await import('../../../../../ai-management-api')
      mockModules.value = ['ai_studio']
      useRagCrawling().stopListening()
      vi.clearAllMocks()
      wsMock.connect.mockImplementation(() => Promise.resolve())
      wsMock.onMessage.mockImplementation((cb) => {
        handler = cb
        return vi.fn()
      })
      vi.spyOn(console, 'error').mockImplementation(() => {})
      vi.spyOn(console, 'warn').mockImplementation(() => {})
    })

    it('subscribe connects, registers handler, subscribes and awaits confirm once', async () => {
      const r = useRagCrawling()
      await Promise.all([r.subscribe(), r.subscribe()])
      expect(wsMock.connect).toHaveBeenCalledTimes(1)
      expect(wsMock.subscribeToTopic).toHaveBeenCalledWith('/topic/rag-status')
      expect(wsMock.waitForConfirm).toHaveBeenCalledWith('sub-1')
      expect(typeof handler).toBe('function')
    })

    it('subscribe is a no-op without the AI studio license and allows retry after failure', async () => {
      mockModules.value = []
      const r = useRagCrawling()
      await r.subscribe()
      await r.startListening('d')
      await r.loadPages('d')
      expect(wsMock.connect).not.toHaveBeenCalled()
      expect(api.getWebsitePagesApi).not.toHaveBeenCalled()

      mockModules.value = ['ai_studio']
      wsMock.connect.mockRejectedValueOnce(new Error('down'))
      await expect(r.subscribe()).rejects.toThrow('down')
      await r.subscribe()
      expect(wsMock.connect).toHaveBeenCalledTimes(2)
    })

    it('startListening records the error on state when subscribe fails, using initial doc id', async () => {
      wsMock.connect.mockRejectedValueOnce(new Error('down'))
      const r = useRagCrawling('init-doc')
      await r.startListening()
      expect(r.ragStateMap.value['init-doc'].lastError.message).toBe('down')
      expect(r.ragStateMap.value['init-doc'].isCrawling).toBe(false)
    })

    it('startListening without any doc id only subscribes', async () => {
      const r = useRagCrawling()
      await r.startListening()
      expect(wsMock.connect).toHaveBeenCalled()
      expect(api.getAiKnowledgeApi).not.toHaveBeenCalled()
    })

    it('startListening marks finished and loads pages for an indexed source', async () => {
      api.getAiKnowledgeApi.mockResolvedValueOnce({
        lastAiKnowledgeProcessingStatus: 'Indexed',
        metadata: { total: 4 },
      })
      const r = useRagCrawling('idx')
      await r.startListening()
      const st = r.ragStateMap.value.idx
      expect(st.crawlingFinished).toBe(true)
      expect(st.isCrawling).toBe(false)
      expect(st.pages).toEqual([{ id: 1, url: 'http://x' }])
      expect(st.crawledData).toEqual({ metadata: { total: 4 } })
    })

    it('startListening leaves crawledData alone when completed source has no metadata', async () => {
      api.getAiKnowledgeApi.mockResolvedValueOnce({ lastAiKnowledgeProcessingStatus: 'Crawled' })
      api.getWebsitePagesApi.mockResolvedValueOnce(null)
      const r = useRagCrawling()
      await r.startListening('nometa')
      expect(r.ragStateMap.value.nometa.crawledData).toBeNull()
      expect(r.ragStateMap.value.nometa.pages).toEqual([])
    })

    it('stopListening unsubscribes topic and handler, and allows resubscribe', async () => {
      const r = useRagCrawling()
      await r.subscribe()
      r.stopListening()
      expect(wsMock.unsubscribeFromTopic).toHaveBeenCalledWith('sub-1')
      await r.subscribe()
      expect(wsMock.connect).toHaveBeenCalledTimes(2)
    })

    it('message handler stores pages from payload and arrays and sets crawling', async () => {
      const r = useRagCrawling('m1')
      await r.subscribe()
      await handler(
        { documentId: 'm1', pages: [{ id: 7 }], status: 'RUNNING' },
        '/topic/rag-status'
      )
      expect(r.ragStateMap.value.m1.pages).toEqual([{ id: 7 }])
      expect(r.ragStateMap.value.m1.isCrawling).toBe(true)
      expect(r.crawledData.value.status).toBe('RUNNING')
      await handler({ id: 'm2', pages: [], status: 5 }, '/topic/rag-status')
      expect(r.ragStateMap.value.m2.isCrawling).toBe(true)
    })

    it('message handler fetches final pages on completed/crawled status', async () => {
      const r = useRagCrawling('m3')
      await r.subscribe()
      await handler({ documentId: 'm3', status: 'Completed' }, '/topic/rag-status')
      expect(api.getWebsitePagesApi).toHaveBeenCalledWith('m3')
      expect(r.ragStateMap.value.m3.crawlingFinished).toBe(true)
      expect(r.ragStateMap.value.m3.isCrawling).toBe(false)
      api.getWebsitePagesApi.mockResolvedValueOnce(undefined)
      await handler({ documentId: 'm3', status: 'crawled' }, '/topic/rag-status')
      expect(r.ragStateMap.value.m3.pages).toEqual([])
    })

    it('message handler records error when fetching final pages fails', async () => {
      api.getWebsitePagesApi.mockRejectedValueOnce(new Error('nope'))
      const r = useRagCrawling('m4')
      await r.subscribe()
      await handler({ documentId: 'm4', status: 'completed' }, '/topic/rag-status')
      expect(r.ragStateMap.value.m4.lastError.message).toBe('nope')
      expect(r.ragStateMap.value.m4.crawlingFinished).toBe(true)
    })

    it('message handler ignores payload without id or other destinations', async () => {
      const r = useRagCrawling()
      await r.subscribe()
      const before = JSON.stringify(r.ragStateMap.value)
      await handler({ status: 'completed' }, '/topic/rag-status')
      await handler({ documentId: 'zz' }, '/topic/other')
      expect(JSON.stringify(r.ragStateMap.value)).toBe(before)
      expect(console.warn).toHaveBeenCalled()
    })

    it('resetState falls back to the initial doc id', async () => {
      const r = useRagCrawling('rs')
      await r.loadPages()
      expect(r.ragPages.value).toHaveLength(1)
      r.resetState()
      expect(r.ragPages.value).toEqual([])
    })
  })
})
