import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('@data/ai-chat', () => ({
  parseSSEEvent: vi.fn((data) => {
    try {
      return JSON.parse(data)
    } catch {
      return null
    }
  }),
}))

import { parseSSEEvent } from '@data/ai-chat'
import { createSSEStream, createEventSourceStream } from '../sse-service'

// Helper to create a mock ReadableStream reader that yields text chunks
function createMockReader(chunks) {
  let index = 0
  return {
    read: vi.fn(async () => {
      if (index < chunks.length) {
        return { done: false, value: new TextEncoder().encode(chunks[index++]) }
      }
      return { done: true, value: undefined }
    }),
    releaseLock: vi.fn(),
  }
}

// Helper to create a mock fetch response with a readable body
function createMockResponse(reader, status = 200, statusText = 'OK') {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText,
    body: {
      getReader: () => reader,
    },
  }
}

describe('sse-service', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    delete global.fetch
    delete global.EventSource
  })

  // ===========================================================================
  // createSSEStream
  // ===========================================================================
  describe('createSSEStream', () => {
    // --- Return value ---
    it('returns an object with abort, isPaused, and pause properties', () => {
      global.fetch = vi.fn(() => new Promise(() => {}))
      const controller = createSSEStream({
        url: '/test',
        body: { message: 'hi', stream: true },
        onEvent: vi.fn(),
      })
      expect(controller).toHaveProperty('abort')
      expect(typeof controller.abort).toBe('function')
      expect(controller).toHaveProperty('isPaused', false)
      expect(controller).toHaveProperty('pause')
      expect(typeof controller.pause).toBe('function')
      controller.abort()
    })

    // --- Fetch call ---
    it('calls fetch with POST method and the given URL', () => {
      global.fetch = vi.fn(() => new Promise(() => {}))
      createSSEStream({
        url: '/api/chat',
        body: { message: 'hello', stream: true },
        onEvent: vi.fn(),
      })
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/chat',
        expect.objectContaining({ method: 'POST' })
      )
    })

    it('passes custom headers to fetch', () => {
      global.fetch = vi.fn(() => new Promise(() => {}))
      createSSEStream({
        url: '/api/chat',
        body: { message: 'hello', stream: true },
        headers: { Authorization: 'Bearer token123' },
        onEvent: vi.fn(),
      })
      const fetchArgs = global.fetch.mock.calls[0][1]
      expect(fetchArgs.headers).toEqual(
        expect.objectContaining({ Authorization: 'Bearer token123' })
      )
    })

    // --- FormData construction ---
    it('builds FormData with message and stream fields', () => {
      global.fetch = vi.fn(() => new Promise(() => {}))
      createSSEStream({
        url: '/api/chat',
        body: { message: 'test message', stream: true },
        onEvent: vi.fn(),
      })
      const formData = global.fetch.mock.calls[0][1].body
      expect(formData).toBeInstanceOf(FormData)
      expect(formData.get('message')).toBe('test message')
      expect(formData.get('stream')).toBe('true')
    })

    it('sets stream to false when body.stream is false', () => {
      global.fetch = vi.fn(() => new Promise(() => {}))
      createSSEStream({
        url: '/api/chat',
        body: { message: 'test', stream: false },
        onEvent: vi.fn(),
      })
      const formData = global.fetch.mock.calls[0][1].body
      expect(formData.get('stream')).toBe('false')
    })

    it('uses empty string when message is not provided', () => {
      global.fetch = vi.fn(() => new Promise(() => {}))
      createSSEStream({
        url: '/api/chat',
        body: { stream: true },
        onEvent: vi.fn(),
      })
      const formData = global.fetch.mock.calls[0][1].body
      expect(formData.get('message')).toBe('')
    })

    it('appends session_id to FormData when provided', () => {
      global.fetch = vi.fn(() => new Promise(() => {}))
      createSSEStream({
        url: '/api/chat',
        body: { message: 'hi', stream: true, session_id: 'sess-abc' },
        onEvent: vi.fn(),
      })
      const formData = global.fetch.mock.calls[0][1].body
      expect(formData.get('session_id')).toBe('sess-abc')
    })

    it('does not append session_id when not provided', () => {
      global.fetch = vi.fn(() => new Promise(() => {}))
      createSSEStream({
        url: '/api/chat',
        body: { message: 'hi', stream: true },
        onEvent: vi.fn(),
      })
      const formData = global.fetch.mock.calls[0][1].body
      expect(formData.get('session_id')).toBeNull()
    })

    it('appends context as JSON string in dependencies field', () => {
      global.fetch = vi.fn(() => new Promise(() => {}))
      const context = { page: 'tickets', ticketId: 42 }
      createSSEStream({
        url: '/api/chat',
        body: { message: 'hi', stream: true, context },
        onEvent: vi.fn(),
      })
      const formData = global.fetch.mock.calls[0][1].body
      expect(formData.get('dependencies')).toBe(JSON.stringify(context))
    })

    it('does not append dependencies when context is empty object', () => {
      global.fetch = vi.fn(() => new Promise(() => {}))
      createSSEStream({
        url: '/api/chat',
        body: { message: 'hi', stream: true, context: {} },
        onEvent: vi.fn(),
      })
      const formData = global.fetch.mock.calls[0][1].body
      expect(formData.get('dependencies')).toBeNull()
    })

    it('does not append dependencies when context is not provided', () => {
      global.fetch = vi.fn(() => new Promise(() => {}))
      createSSEStream({
        url: '/api/chat',
        body: { message: 'hi', stream: true },
        onEvent: vi.fn(),
      })
      const formData = global.fetch.mock.calls[0][1].body
      expect(formData.get('dependencies')).toBeNull()
    })

    it('appends each file in files array to FormData', () => {
      global.fetch = vi.fn(() => new Promise(() => {}))
      const file1 = new File(['content1'], 'file1.txt', { type: 'text/plain' })
      const file2 = new File(['content2'], 'file2.txt', { type: 'text/plain' })
      createSSEStream({
        url: '/api/chat',
        body: { message: 'hi', stream: true, files: [file1, file2] },
        onEvent: vi.fn(),
      })
      const formData = global.fetch.mock.calls[0][1].body
      const files = formData.getAll('files')
      expect(files).toHaveLength(2)
    })

    it('does not append files when files is not provided', () => {
      global.fetch = vi.fn(() => new Promise(() => {}))
      createSSEStream({
        url: '/api/chat',
        body: { message: 'hi', stream: true },
        onEvent: vi.fn(),
      })
      const formData = global.fetch.mock.calls[0][1].body
      expect(formData.getAll('files')).toHaveLength(0)
    })

    // --- Stream processing ---
    it('reads stream chunks and calls onEvent for each parsed SSE data line', async () => {
      const onEvent = vi.fn()
      const reader = createMockReader([
        'data: {"type":"RunStarted","data":{}}\n',
        'data: {"type":"RunContent","data":{"content":"hello"}}\n',
      ])
      global.fetch = vi.fn().mockResolvedValue(createMockResponse(reader))

      createSSEStream({
        url: '/api/chat',
        body: { message: 'hi', stream: true },
        onEvent,
      })

      // Wait for async stream processing
      await vi.waitFor(() => {
        expect(onEvent).toHaveBeenCalledTimes(2)
      })
      expect(onEvent).toHaveBeenCalledWith({ type: 'RunStarted', data: {} })
      expect(onEvent).toHaveBeenCalledWith({ type: 'RunContent', data: { content: 'hello' } })
    })

    it('handles multiple SSE lines in a single chunk', async () => {
      const onEvent = vi.fn()
      const reader = createMockReader([
        'data: {"type":"a"}\ndata: {"type":"b"}\ndata: {"type":"c"}\n',
      ])
      global.fetch = vi.fn().mockResolvedValue(createMockResponse(reader))

      createSSEStream({
        url: '/api/chat',
        body: { message: 'hi', stream: true },
        onEvent,
      })

      await vi.waitFor(() => {
        expect(onEvent).toHaveBeenCalledTimes(3)
      })
    })

    it('buffers incomplete lines across chunks', async () => {
      const onEvent = vi.fn()
      // First chunk ends mid-line, second chunk completes it
      const reader = createMockReader([
        'data: {"type":"Run',
        'Started"}\n',
      ])
      global.fetch = vi.fn().mockResolvedValue(createMockResponse(reader))

      createSSEStream({
        url: '/api/chat',
        body: { message: 'hi', stream: true },
        onEvent,
      })

      await vi.waitFor(() => {
        expect(onEvent).toHaveBeenCalledTimes(1)
      })
      expect(onEvent).toHaveBeenCalledWith({ type: 'RunStarted' })
    })

    it('processes remaining buffer when stream ends', async () => {
      const onEvent = vi.fn()
      // Data without trailing newline -- it stays in buffer until done=true
      const reader = createMockReader([
        'data: {"type":"final"}',
      ])
      global.fetch = vi.fn().mockResolvedValue(createMockResponse(reader))

      createSSEStream({
        url: '/api/chat',
        body: { message: 'hi', stream: true },
        onEvent,
      })

      await vi.waitFor(() => {
        expect(onEvent).toHaveBeenCalledTimes(1)
      })
      expect(onEvent).toHaveBeenCalledWith({ type: 'final' })
    })

    // --- SSE line processing (via processSSELine) ---
    it('skips empty lines', async () => {
      const onEvent = vi.fn()
      const reader = createMockReader([
        '\n\n\ndata: {"type":"ok"}\n\n\n',
      ])
      global.fetch = vi.fn().mockResolvedValue(createMockResponse(reader))

      createSSEStream({
        url: '/api/chat',
        body: { message: 'hi', stream: true },
        onEvent,
      })

      await vi.waitFor(() => {
        expect(onEvent).toHaveBeenCalledTimes(1)
      })
      expect(onEvent).toHaveBeenCalledWith({ type: 'ok' })
    })

    it('skips comment lines starting with colon', async () => {
      const onEvent = vi.fn()
      const reader = createMockReader([
        ': this is a comment\n: another comment\ndata: {"type":"real"}\n',
      ])
      global.fetch = vi.fn().mockResolvedValue(createMockResponse(reader))

      createSSEStream({
        url: '/api/chat',
        body: { message: 'hi', stream: true },
        onEvent,
      })

      await vi.waitFor(() => {
        expect(onEvent).toHaveBeenCalledTimes(1)
      })
      expect(onEvent).toHaveBeenCalledWith({ type: 'real' })
    })

    it('skips [DONE] marker in data lines', async () => {
      const onEvent = vi.fn()
      const reader = createMockReader([
        'data: {"type":"content"}\ndata: [DONE]\n',
      ])
      global.fetch = vi.fn().mockResolvedValue(createMockResponse(reader))

      createSSEStream({
        url: '/api/chat',
        body: { message: 'hi', stream: true },
        onEvent,
      })

      await vi.waitFor(() => {
        expect(onEvent).toHaveBeenCalledTimes(1)
      })
      // Only the first event should be passed, not the [DONE]
      expect(onEvent).toHaveBeenCalledWith({ type: 'content' })
    })

    it('skips event: prefix lines without calling onEvent', async () => {
      const onEvent = vi.fn()
      const reader = createMockReader([
        'event: message\ndata: {"type":"ok"}\n',
      ])
      global.fetch = vi.fn().mockResolvedValue(createMockResponse(reader))

      createSSEStream({
        url: '/api/chat',
        body: { message: 'hi', stream: true },
        onEvent,
      })

      await vi.waitFor(() => {
        expect(onEvent).toHaveBeenCalledTimes(1)
      })
      expect(onEvent).toHaveBeenCalledWith({ type: 'ok' })
    })

    it('handles raw JSON lines without data: prefix', async () => {
      const onEvent = vi.fn()
      const reader = createMockReader([
        '{"type":"rawJson","value":1}\n',
      ])
      global.fetch = vi.fn().mockResolvedValue(createMockResponse(reader))

      createSSEStream({
        url: '/api/chat',
        body: { message: 'hi', stream: true },
        onEvent,
      })

      await vi.waitFor(() => {
        expect(onEvent).toHaveBeenCalledTimes(1)
      })
      expect(onEvent).toHaveBeenCalledWith({ type: 'rawJson', value: 1 })
    })

    it('does not call onEvent for unparseable raw lines', async () => {
      const onEvent = vi.fn()
      const reader = createMockReader([
        'this is not json\ndata: {"type":"valid"}\n',
      ])
      global.fetch = vi.fn().mockResolvedValue(createMockResponse(reader))

      createSSEStream({
        url: '/api/chat',
        body: { message: 'hi', stream: true },
        onEvent,
      })

      await vi.waitFor(() => {
        expect(onEvent).toHaveBeenCalledTimes(1)
      })
      expect(onEvent).toHaveBeenCalledWith({ type: 'valid' })
    })

    it('does not call onEvent when parseSSEEvent returns null for data line', async () => {
      const onEvent = vi.fn()
      parseSSEEvent.mockReturnValueOnce(null)
      const reader = createMockReader([
        'data: not-valid-json\n',
      ])
      global.fetch = vi.fn().mockResolvedValue(createMockResponse(reader))

      createSSEStream({
        url: '/api/chat',
        body: { message: 'hi', stream: true },
        onEvent,
      })

      // Give it time to process
      await new Promise((r) => setTimeout(r, 50))
      expect(onEvent).not.toHaveBeenCalled()
    })

    // --- onComplete ---
    it('calls onComplete when stream finishes', async () => {
      const onComplete = vi.fn()
      const reader = createMockReader([
        'data: {"type":"content"}\n',
      ])
      global.fetch = vi.fn().mockResolvedValue(createMockResponse(reader))

      createSSEStream({
        url: '/api/chat',
        body: { message: 'hi', stream: true },
        onEvent: vi.fn(),
        onComplete,
      })

      await vi.waitFor(() => {
        expect(onComplete).toHaveBeenCalledTimes(1)
      })
    })

    it('calls onComplete when stream is aborted', async () => {
      const onComplete = vi.fn()
      // Create a reader that blocks on the first read until abort is called
      let resolveRead
      const reader = {
        read: vi.fn(() => new Promise((resolve) => { resolveRead = resolve })),
        releaseLock: vi.fn(),
      }
      global.fetch = vi.fn().mockResolvedValue(createMockResponse(reader))

      const controller = createSSEStream({
        url: '/api/chat',
        body: { message: 'hi', stream: true },
        onEvent: vi.fn(),
        onComplete,
      })

      // Wait a tick for fetchSSE to start
      await new Promise((r) => setTimeout(r, 10))

      // Abort the stream
      controller.abort()
      // Resolve the pending read so processStream can proceed
      resolveRead({ done: false, value: new TextEncoder().encode('data: {"type":"ignored"}\n') })

      await vi.waitFor(() => {
        expect(onComplete).toHaveBeenCalledTimes(1)
      })
    })

    // --- abort ---
    it('stops processing events after abort is called', async () => {
      const onEvent = vi.fn()
      let readCount = 0
      let resolvers = []

      const reader = {
        read: vi.fn(() => {
          return new Promise((resolve) => {
            resolvers.push(resolve)
          })
        }),
        releaseLock: vi.fn(),
      }
      global.fetch = vi.fn().mockResolvedValue(createMockResponse(reader))

      const controller = createSSEStream({
        url: '/api/chat',
        body: { message: 'hi', stream: true },
        onEvent,
      })

      await new Promise((r) => setTimeout(r, 10))

      // First read returns data
      resolvers[0]({ done: false, value: new TextEncoder().encode('data: {"type":"first"}\n') })
      await new Promise((r) => setTimeout(r, 10))
      expect(onEvent).toHaveBeenCalledTimes(1)

      // Abort before second read completes
      controller.abort()
      resolvers[1]({ done: false, value: new TextEncoder().encode('data: {"type":"second"}\n') })

      await new Promise((r) => setTimeout(r, 50))
      // The second event should not be processed
      expect(onEvent).toHaveBeenCalledTimes(1)
    })

    // --- Error handling ---
    it('calls onError when fetch rejects', async () => {
      const onError = vi.fn()
      const fetchError = new Error('Network failure')
      global.fetch = vi.fn().mockRejectedValue(fetchError)

      createSSEStream({
        url: '/api/chat',
        body: { message: 'hi', stream: true },
        onEvent: vi.fn(),
        onError,
      })

      await vi.waitFor(() => {
        expect(onError).toHaveBeenCalledWith(fetchError)
      })
    })

    it('calls onError when response is not ok', async () => {
      const onError = vi.fn()
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        body: null,
      })

      createSSEStream({
        url: '/api/chat',
        body: { message: 'hi', stream: true },
        onEvent: vi.fn(),
        onError,
      })

      await vi.waitFor(() => {
        expect(onError).toHaveBeenCalledTimes(1)
      })
      expect(onError.mock.calls[0][0].message).toContain('SSE connection failed: 500')
    })

    it('calls onError when response has no body', async () => {
      const onError = vi.fn()
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        statusText: 'OK',
        body: null,
      })

      createSSEStream({
        url: '/api/chat',
        body: { message: 'hi', stream: true },
        onEvent: vi.fn(),
        onError,
      })

      await vi.waitFor(() => {
        expect(onError).toHaveBeenCalledTimes(1)
      })
      expect(onError.mock.calls[0][0].message).toBe('No response body')
    })

    it('does not call onError when aborted and reader.read throws', async () => {
      const onError = vi.fn()
      const reader = {
        read: vi.fn().mockRejectedValue(new DOMException('Aborted', 'AbortError')),
        releaseLock: vi.fn(),
      }
      global.fetch = vi.fn().mockResolvedValue(createMockResponse(reader))

      const controller = createSSEStream({
        url: '/api/chat',
        body: { message: 'hi', stream: true },
        onEvent: vi.fn(),
        onError,
      })
      controller.abort()

      await new Promise((r) => setTimeout(r, 50))
      expect(onError).not.toHaveBeenCalled()
    })

    // --- Reader lock release ---
    it('releases reader lock after stream completes', async () => {
      const reader = createMockReader([
        'data: {"type":"ok"}\n',
      ])
      global.fetch = vi.fn().mockResolvedValue(createMockResponse(reader))

      createSSEStream({
        url: '/api/chat',
        body: { message: 'hi', stream: true },
        onEvent: vi.fn(),
      })

      await vi.waitFor(() => {
        expect(reader.releaseLock).toHaveBeenCalledTimes(1)
      })
    })

    it('releases reader lock after error', async () => {
      const reader = {
        read: vi.fn().mockRejectedValue(new Error('read failed')),
        releaseLock: vi.fn(),
      }
      global.fetch = vi.fn().mockResolvedValue(createMockResponse(reader))

      createSSEStream({
        url: '/api/chat',
        body: { message: 'hi', stream: true },
        onEvent: vi.fn(),
        onError: vi.fn(),
      })

      await vi.waitFor(() => {
        expect(reader.releaseLock).toHaveBeenCalledTimes(1)
      })
    })

    it('handles releaseLock throwing without error', async () => {
      const reader = createMockReader([])
      reader.releaseLock.mockImplementation(() => {
        throw new Error('Already released')
      })
      global.fetch = vi.fn().mockResolvedValue(createMockResponse(reader))

      // Should not throw
      createSSEStream({
        url: '/api/chat',
        body: { message: 'hi', stream: true },
        onEvent: vi.fn(),
      })

      await new Promise((r) => setTimeout(r, 50))
      // No unhandled error
      expect(reader.releaseLock).toHaveBeenCalled()
    })

    // --- Edge cases ---
    it('handles stream with only whitespace lines', async () => {
      const onEvent = vi.fn()
      const reader = createMockReader([
        '   \n  \n\n',
      ])
      global.fetch = vi.fn().mockResolvedValue(createMockResponse(reader))

      createSSEStream({
        url: '/api/chat',
        body: { message: 'hi', stream: true },
        onEvent,
      })

      await new Promise((r) => setTimeout(r, 50))
      expect(onEvent).not.toHaveBeenCalled()
    })

    it('calls parseSSEEvent with the trimmed data after data: prefix', async () => {
      parseSSEEvent.mockClear()
      const reader = createMockReader([
        'data:   {"type":"spaced"}  \n',
      ])
      global.fetch = vi.fn().mockResolvedValue(createMockResponse(reader))

      createSSEStream({
        url: '/api/chat',
        body: { message: 'hi', stream: true },
        onEvent: vi.fn(),
      })

      await vi.waitFor(() => {
        expect(parseSSEEvent).toHaveBeenCalledWith('{"type":"spaced"}')
      })
    })
  })

  // ===========================================================================
  // createEventSourceStream
  // ===========================================================================
  describe('createEventSourceStream', () => {
    let mockES

    beforeEach(() => {
      mockES = {
        onmessage: null,
        onerror: null,
        onopen: null,
        close: vi.fn(),
      }
      // Use a regular function constructor that returns the mock object.
      // Returning an object from a constructor replaces `this` with that object.
      global.EventSource = vi.fn(function () { return mockES })
    })

    it('creates an EventSource with the given URL', () => {
      createEventSourceStream({ url: '/events', onEvent: vi.fn() })
      expect(global.EventSource).toHaveBeenCalledWith('/events')
    })

    it('returns an object with abort method and eventSource', () => {
      const result = createEventSourceStream({ url: '/events', onEvent: vi.fn() })
      expect(result).toHaveProperty('abort')
      expect(typeof result.abort).toBe('function')
      expect(result).toHaveProperty('eventSource', mockES)
    })

    it('parses and dispatches events via onmessage handler', () => {
      const onEvent = vi.fn()
      createEventSourceStream({ url: '/events', onEvent })

      // Simulate incoming message
      mockES.onmessage({ data: '{"type":"RunContent","data":{"content":"hi"}}' })

      expect(parseSSEEvent).toHaveBeenCalledWith('{"type":"RunContent","data":{"content":"hi"}}')
      expect(onEvent).toHaveBeenCalledWith({ type: 'RunContent', data: { content: 'hi' } })
    })

    it('does not call onEvent when parseSSEEvent returns null', () => {
      const onEvent = vi.fn()
      parseSSEEvent.mockReturnValueOnce(null)
      createEventSourceStream({ url: '/events', onEvent })

      mockES.onmessage({ data: 'invalid-json' })

      expect(onEvent).not.toHaveBeenCalled()
    })

    it('calls onError when EventSource triggers onerror', () => {
      const onError = vi.fn()
      createEventSourceStream({ url: '/events', onEvent: vi.fn(), onError })

      const errorEvent = new Event('error')
      mockES.onerror(errorEvent)

      expect(onError).toHaveBeenCalledWith(errorEvent)
    })

    it('does not throw when onError is not provided', () => {
      createEventSourceStream({ url: '/events', onEvent: vi.fn() })

      // Should not throw
      expect(() => {
        mockES.onerror(new Event('error'))
      }).not.toThrow()
    })

    it('calls eventSource.close() when abort is invoked', () => {
      const result = createEventSourceStream({ url: '/events', onEvent: vi.fn() })
      result.abort()
      expect(mockES.close).toHaveBeenCalledTimes(1)
    })

    it('sets onopen handler on EventSource', () => {
      createEventSourceStream({ url: '/events', onEvent: vi.fn() })
      expect(mockES.onopen).toBeTypeOf('function')
    })

    it('handles multiple messages in sequence', () => {
      const onEvent = vi.fn()
      createEventSourceStream({ url: '/events', onEvent })

      mockES.onmessage({ data: '{"type":"a"}' })
      mockES.onmessage({ data: '{"type":"b"}' })
      mockES.onmessage({ data: '{"type":"c"}' })

      expect(onEvent).toHaveBeenCalledTimes(3)
      expect(onEvent).toHaveBeenNthCalledWith(1, { type: 'a' })
      expect(onEvent).toHaveBeenNthCalledWith(2, { type: 'b' })
      expect(onEvent).toHaveBeenNthCalledWith(3, { type: 'c' })
    })
  })

  // ===========================================================================
  // createSSEStream - additional edge cases
  // ===========================================================================
  describe('createSSEStream - additional edge cases', () => {
    it('pause method exists but is no-op', () => {
      global.fetch = vi.fn(() => new Promise(() => {}))
      const controller = createSSEStream({
        url: '/test',
        body: { message: 'hi', stream: true },
        onEvent: vi.fn(),
      })
      expect(controller.isPaused).toBe(false)
      controller.pause()
      // pause is a no-op for SSE
      expect(controller.isPaused).toBe(false)
      controller.abort()
    })

    it('handles data line with extra whitespace after data: prefix', async () => {
      const onEvent = vi.fn()
      const reader = createMockReader([
        'data:     {"type":"whitespace"}    \n',
      ])
      global.fetch = vi.fn().mockResolvedValue(createMockResponse(reader))

      createSSEStream({
        url: '/api/chat',
        body: { message: 'hi', stream: true },
        onEvent,
      })

      await vi.waitFor(() => {
        expect(onEvent).toHaveBeenCalledTimes(1)
      })
    })

    it('handles multiple SSE events separated by double newlines', async () => {
      const onEvent = vi.fn()
      const reader = createMockReader([
        'data: {"type":"event1"}\n\ndata: {"type":"event2"}\n\n',
      ])
      global.fetch = vi.fn().mockResolvedValue(createMockResponse(reader))

      createSSEStream({
        url: '/api/chat',
        body: { message: 'hi', stream: true },
        onEvent,
      })

      await vi.waitFor(() => {
        expect(onEvent).toHaveBeenCalledTimes(2)
      })
    })

    it('handles empty stream (no chunks)', async () => {
      const onEvent = vi.fn()
      const onComplete = vi.fn()
      const reader = createMockReader([])
      global.fetch = vi.fn().mockResolvedValue(createMockResponse(reader))

      createSSEStream({
        url: '/api/chat',
        body: { message: 'hi', stream: true },
        onEvent,
        onComplete,
      })

      await vi.waitFor(() => {
        expect(onComplete).toHaveBeenCalledTimes(1)
      })
      expect(onEvent).not.toHaveBeenCalled()
    })

    it('does not include Content-Type header (FormData sets it automatically)', () => {
      global.fetch = vi.fn(() => new Promise(() => {}))
      createSSEStream({
        url: '/api/chat',
        body: { message: 'test', stream: true },
        onEvent: vi.fn(),
      })
      const fetchArgs = global.fetch.mock.calls[0][1]
      // FormData requests should not have Content-Type set manually
      expect(fetchArgs.headers['Content-Type']).toBeUndefined()
    })
  })
})
