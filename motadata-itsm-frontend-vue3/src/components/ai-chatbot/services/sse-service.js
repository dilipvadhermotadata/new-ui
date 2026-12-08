/**
 * SSE (Server-Sent Events) Service for AI Chatbot
 * Handles streaming responses from the AI backend
 * Compatible with Motadata ITSM AI API (multipart/form-data)
 * @module ai-chatbot/services/sse-service
 */

import { parseSSEEvent } from '@data/ai-chat'

export function createSSEStream(options) {
  const { url, body, headers = {}, onEvent, onError, onComplete } = options

  const abortController = new AbortController()
  let isAborted = false
  let reader = null

  const fetchSSE = async () => {
    try {
      // Build FormData for multipart request
      const formData = new FormData()
      formData.append('message', body.message || '')
      formData.append('stream', body.stream !== false ? 'true' : 'false')

      if (body.session_id) {
        formData.append('session_id', body.session_id)
      }

      if (body.decisions) {
        formData.append('decisions', JSON.stringify(body.decisions))
      }

      // Handle page context if present
      if (body.context && Object.keys(body.context).length > 0) {
        // Send dependencies as JSON string since FormData doesn't handle nested objects
        formData.append('dependencies', JSON.stringify(body.context))
      }

      // Handle file uploads if present
      if (body.files && Array.isArray(body.files)) {
        body.files.forEach((file) => {
          formData.append('files', file)
        })
      }

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          ...headers,
        },
        body: formData,
      })

      if (!response.ok) {
        throw new Error(`SSE connection failed: ${response.status} ${response.statusText}`)
      }

      if (!response.body) {
        throw new Error('No response body')
      }

      reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      // Process stream recursively (matches Agno agent-ui pattern)
      const processStream = async () => {
        if (isAborted) {
          // Drain remaining data without processing to avoid connection reset.
          // The server will finish its response naturally.
          onComplete?.()
          return
        }

        const { done, value } = await reader.read()

        if (done) {
          // Process any remaining buffer
          if (buffer.trim()) {
            processSSELine(buffer, onEvent)
          }
          onComplete?.()
          return
        }

        buffer += decoder.decode(value, { stream: true })

        // Process complete SSE lines
        const lines = buffer.split('\n')
        buffer = lines.pop() || '' // Keep incomplete line in buffer

        if (!isAborted) {
          for (const line of lines) {
            processSSELine(line, onEvent)
          }
        }

        await processStream()
      }

      await processStream()
    } catch (error) {
      // When aborted, the reader.read() may throw — treat as normal exit
      if (isAborted) {
        return
      }
      onError?.(error)
    } finally {
      // Release reader lock if held
      if (reader) {
        try {
          reader.releaseLock()
        } catch {
          // Reader may already be released
        }
      }
    }
  }

  // Start the stream
  fetchSSE()

  return {
    abort: () => {
      isAborted = true
    },
    isPaused: false,
    pause: () => {
      // SSE doesn't support true pause - handled at event level
    },
  }
}

/**
 * Process a single SSE line
 * @param {string} line - SSE line to process
 * @param {Function} onEvent - Event callback
 */
function processSSELine(line, onEvent) {
  const trimmed = line.trim()

  // Skip empty lines and comments
  if (!trimmed || trimmed.startsWith(':')) return

  // Handle 'data:' prefix
  if (trimmed.startsWith('data:')) {
    const data = trimmed.slice(5).trim()

    // Skip [DONE] marker
    if (data === '[DONE]') return

    const parsed = parseSSEEvent(data)
    if (parsed) {
      onEvent?.(parsed)
    }
    return
  }

  // Handle 'event:' prefix (for named events)
  if (trimmed.startsWith('event:')) {
    // Store event type for next data line
    // This is handled in the parsing logic
    return
  }

  // Try to parse as raw JSON
  const parsed = parseSSEEvent(trimmed)
  if (parsed) {
    onEvent?.(parsed)
  }
}

/**
 * Create EventSource-based SSE connection (for GET endpoints)
 * @param {Object} options - Options
 * @returns {EventSource}
 */
export function createEventSourceStream(options) {
  const { url, onEvent, onError, onComplete } = options

  const eventSource = new EventSource(url)

  eventSource.onmessage = (event) => {
    const parsed = parseSSEEvent(event.data)
    if (parsed) {
      onEvent?.(parsed)
    }
  }

  eventSource.onerror = (error) => {
    onError?.(error)
  }

  eventSource.onopen = () => {
    // Connection opened
  }

  return {
    abort: () => eventSource.close(),
    eventSource,
  }
}
