import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('moment', () => ({
  default: () => ({ valueOf: () => Date.now() }),
}))

vi.mock('../useAiPanelMode', () => ({
  useAiPanelMode: () => ({
    isPanelMode: { value: false },
    isOpen: { value: false },
    setIsPanelMode: vi.fn(),
    setIsOpen: vi.fn(),
  }),
}))

import { createAiChatState } from '../useAiChatState'

describe('createAiChatState', () => {
  it('returns state and actions', () => {
    const state = createAiChatState()
    expect(state).toHaveProperty('messages')
    expect(state).toHaveProperty('isStreaming')
    expect(state).toHaveProperty('isOpen')
    expect(state).toHaveProperty('addMessage')
    expect(state).toHaveProperty('addUserMessage')
    expect(state).toHaveProperty('addAssistantMessage')
    expect(state).toHaveProperty('addSystemMessage')
    expect(state).toHaveProperty('clearMessages')
    expect(state).toHaveProperty('startStreaming')
    expect(state).toHaveProperty('finishStreaming')
  })

  it('starts with empty messages', () => {
    const state = createAiChatState()
    expect(state.messages.value).toEqual([])
  })

  it('isOpen starts false', () => {
    const state = createAiChatState()
    expect(state.isOpen.value).toBe(false)
  })

  it('addUserMessage adds a user message', () => {
    const state = createAiChatState()
    state.addUserMessage('hello')
    expect(state.messages.value.length).toBe(1)
    expect(state.messages.value[0].role).toBe('user')
    expect(state.messages.value[0].content).toBe('hello')
  })

  it('addAssistantMessage adds an assistant message', () => {
    const state = createAiChatState()
    state.addAssistantMessage('hi there')
    expect(state.messages.value.length).toBe(1)
    expect(state.messages.value[0].role).toBe('assistant')
  })

  it('addSystemMessage adds a system message', () => {
    const state = createAiChatState()
    state.addSystemMessage('system info', { type: 'error' })
    expect(state.messages.value[0].role).toBe('system')
    expect(state.messages.value[0].metadata).toEqual({ type: 'error' })
  })

  it('clearMessages empties the list', () => {
    const state = createAiChatState()
    state.addUserMessage('test')
    state.clearMessages()
    expect(state.messages.value.length).toBe(0)
  })

  it('sortedMessages orders by insertion order', () => {
    const state = createAiChatState()
    state.addUserMessage('first')
    state.addAssistantMessage('second')
    state.addUserMessage('third')
    const sorted = state.sortedMessages.value
    expect(sorted[0].content).toBe('first')
    expect(sorted[1].content).toBe('second')
    expect(sorted[2].content).toBe('third')
  })

  it('lastMessage returns the last sorted message', () => {
    const state = createAiChatState()
    state.addUserMessage('a')
    state.addAssistantMessage('b')
    expect(state.lastMessage.value.content).toBe('b')
  })

  it('startStreaming sets streaming state', () => {
    const state = createAiChatState()
    state.startStreaming()
    expect(state.isStreaming.value).toBe(true)
    expect(state.currentStreamingMessage.value).toBeTruthy()
  })

  it('appendStreamContent appends to streaming message', () => {
    const state = createAiChatState()
    state.startStreaming()
    state.appendStreamContent('hello ')
    state.appendStreamContent('world')
    expect(state.currentStreamingMessage.value.content).toBe('hello world')
  })

  it('finishStreaming saves message and clears streaming', () => {
    const state = createAiChatState()
    state.startStreaming()
    state.appendStreamContent('done')
    state.finishStreaming()
    expect(state.currentStreamingMessage.value).toBeNull()
    expect(state.messages.value.length).toBe(1)
    expect(state.messages.value[0].content).toBe('done')
  })

  it('finishStreaming does not save empty content', () => {
    const state = createAiChatState()
    state.startStreaming()
    state.finishStreaming()
    expect(state.messages.value.length).toBe(0)
  })

  it('saveStreamingContent saves current content and resets', () => {
    const state = createAiChatState()
    state.startStreaming()
    state.appendStreamContent('partial')
    const saved = state.saveStreamingContent()
    expect(saved).toBe(true)
    expect(state.messages.value.length).toBe(1)
    expect(state.messages.value[0].content).toBe('partial')
    expect(state.currentStreamingMessage.value.content).toBe('')
  })

  it('saveStreamingContent returns false for empty content', () => {
    const state = createAiChatState()
    state.startStreaming()
    const saved = state.saveStreamingContent()
    expect(saved).toBe(false)
  })

  it('setStreamingError sets error state', () => {
    const state = createAiChatState()
    state.setStreamingError('oops')
    expect(state.error.value).toBe('oops')
    expect(state.hasError.value).toBe(true)
  })

  it('resetStreamingState resets to idle', () => {
    const state = createAiChatState()
    state.startStreaming()
    state.resetStreamingState()
    expect(state.isStreaming.value).toBe(false)
    expect(state.currentStreamingMessage.value).toBeNull()
  })

  it('updateMessage updates a specific message', () => {
    const state = createAiChatState()
    const msg = state.addUserMessage('original')
    state.updateMessage(msg.id, { content: 'updated' })
    expect(state.messages.value[0].content).toBe('updated')
  })

  it('loadSessionMessages replaces all messages', () => {
    const state = createAiChatState()
    state.addUserMessage('old')
    state.loadSessionMessages([
      { id: 'm1', role: 'user', content: 'restored', type: 'text', timestamp: 1 },
    ])
    expect(state.messages.value.length).toBe(1)
    expect(state.messages.value[0].content).toBe('restored')
  })

  it('setSelectedAgentUuid updates selection', () => {
    const state = createAiChatState()
    state.setSelectedAgentUuid('uuid-123')
    expect(state.selectedAgentUuid.value).toBe('uuid-123')
  })

  it('setSelectedType updates type', () => {
    const state = createAiChatState()
    state.setSelectedType('team')
    expect(state.selectedType.value).toBe('team')
  })

  it('setSelectedAgent updates agent and uuid', () => {
    const state = createAiChatState()
    state.setSelectedAgent({ uuid: 'a-1', name: 'Test' })
    expect(state.selectedAgent.value.name).toBe('Test')
    expect(state.selectedAgentUuid.value).toBe('a-1')
  })

  it('togglePanelMode toggles isPanelMode', () => {
    const state = createAiChatState()
    const initial = state.isPanelMode.value
    state.togglePanelMode()
    expect(state.isPanelMode.value).toBe(!initial)
  })

  it('continueStreamingIndicator keeps streaming active', () => {
    const state = createAiChatState()
    state.startStreaming()
    state.appendStreamContent('partial text')
    state.continueStreamingIndicator()
    expect(state.isStreaming.value).toBe(true)
    expect(state.currentStreamingMessage.value.content).toBe('')
    expect(state.messages.value.length).toBe(1)
  })

  it('pauseStreaming sets paused state', () => {
    const state = createAiChatState()
    state.startStreaming()
    state.pauseStreaming()
    expect(state.isPaused.value).toBe(true)
  })

  it('resumeStreaming resumes from paused', () => {
    const state = createAiChatState()
    state.startStreaming()
    state.pauseStreaming()
    state.resumeStreaming()
    expect(state.isStreaming.value).toBe(true)
    expect(state.isPaused.value).toBe(false)
  })

  it('setPanelMode sets isPanelMode explicitly', () => {
    const state = createAiChatState()
    state.setPanelMode(false)
    expect(state.isPanelMode.value).toBe(false)
    state.setPanelMode(true)
    expect(state.isPanelMode.value).toBe(true)
  })

  it('setSSEController and abortSSE work together', () => {
    const state = createAiChatState()
    const controller = { abort: vi.fn() }
    state.setSSEController(controller)
    state.abortSSE()
    expect(controller.abort).toHaveBeenCalledTimes(1)
  })

  it('abortSSE does not throw when no controller set', () => {
    const state = createAiChatState()
    expect(() => state.abortSSE()).not.toThrow()
  })

  it('abortSSE clears the controller after abort', () => {
    const state = createAiChatState()
    const controller = { abort: vi.fn() }
    state.setSSEController(controller)
    state.abortSSE()
    // Calling again should not call abort again
    state.abortSSE()
    expect(controller.abort).toHaveBeenCalledTimes(1)
  })

  it('resetAll resets all state to initial values', () => {
    const state = createAiChatState()
    state.addUserMessage('test')
    state.setSelectedAgent({ uuid: 'a1', name: 'Agent' })
    state.isOpen.value = true
    state.isMinimized.value = true
    state.resetAll()
    expect(state.messages.value.length).toBe(0)
    expect(state.isOpen.value).toBe(false)
    expect(state.isMinimized.value).toBe(false)
    expect(state.selectedAgentUuid.value).toBeNull()
    expect(state.selectedAgent.value).toBeNull()
    expect(state.selectedType.value).toBe('team')
    expect(state.isStreaming.value).toBe(false)
  })

  it('resetAll aborts active SSE controller', () => {
    const state = createAiChatState()
    const controller = { abort: vi.fn() }
    state.setSSEController(controller)
    state.resetAll()
    expect(controller.abort).toHaveBeenCalledTimes(1)
  })

  it('loadSessionMessages ignores invalid input', () => {
    const state = createAiChatState()
    state.addUserMessage('existing')
    state.loadSessionMessages(null)
    expect(state.messages.value.length).toBe(1)
    state.loadSessionMessages('not-an-array')
    expect(state.messages.value.length).toBe(1)
  })

  it('updateMessage does not throw for unknown message id', () => {
    const state = createAiChatState()
    expect(() => state.updateMessage('nonexistent-id', { content: 'new' })).not.toThrow()
  })

  it('finishStreaming stores references with message', () => {
    const state = createAiChatState()
    state.startStreaming()
    state.appendStreamContent('response')
    const refs = [{ url: 'http://example.com' }]
    state.finishStreaming(refs)
    const msg = state.messages.value[0]
    expect(msg.references).toEqual(refs)
  })

  it('appendStreamContent auto-starts streaming when no currentStreamingMessage', () => {
    const state = createAiChatState()
    // Don't call startStreaming - auto-recovery should kick in
    state.appendStreamContent('auto content')
    expect(state.currentStreamingMessage.value).toBeTruthy()
    expect(state.currentStreamingMessage.value.content).toBe('auto content')
  })

  it('continueStreamingIndicator with no content just resets message', () => {
    const state = createAiChatState()
    state.startStreaming()
    // No content appended - empty streaming message
    state.continueStreamingIndicator()
    expect(state.isStreaming.value).toBe(true)
    expect(state.messages.value.length).toBe(0)
    expect(state.currentStreamingMessage.value.content).toBe('')
  })

  it('sortedMessages falls back to timestamp when orders are equal', () => {
    const state = createAiChatState()
    // Add two messages - they get sequential orders 0, 1
    // Then manually update them to have the same order to test timestamp fallback
    state.addUserMessage('first')
    state.addUserMessage('second')
    // Update both to have the same order - use updateMessage to change order
    const msgs = state.messages.value
    state.updateMessage(msgs[0].id, { order: 5, timestamp: 100 })
    state.updateMessage(msgs[1].id, { order: 5, timestamp: 200 })
    const sorted = state.sortedMessages.value
    expect(sorted[0].content).toBe('first')
    expect(sorted[1].content).toBe('second')
  })

  it('sortedMessages places messages without order at end', () => {
    const state = createAiChatState()
    // Add two messages then remove order from first one
    state.addUserMessage('no-order')
    state.addUserMessage('with-order')
    // Remove order from first message
    state.updateMessage(state.messages.value[0].id, { order: undefined })
    const sorted = state.sortedMessages.value
    expect(sorted[0].content).toBe('with-order')
    expect(sorted[1].content).toBe('no-order')
  })

  it('lastMessage returns null when no messages', () => {
    const state = createAiChatState()
    expect(state.lastMessage.value).toBeNull()
  })

  it('setSelectedAgent with no uuid does not update selectedAgentUuid', () => {
    const state = createAiChatState()
    state.setSelectedAgentUuid('original-uuid')
    state.setSelectedAgent({ name: 'No UUID Agent' }) // no uuid property
    expect(state.selectedAgentUuid.value).toBe('original-uuid')
    expect(state.selectedAgent.value.name).toBe('No UUID Agent')
  })
})
