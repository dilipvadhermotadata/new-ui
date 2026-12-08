import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('../useAiPanelMode', () => ({
  useAiPanelMode: () => ({
    isPanelMode: { value: false },
    isOpen: { value: false },
    setIsPanelMode: vi.fn(),
    setIsOpen: vi.fn(),
  }),
}))

import { createEventHandlers } from '../actions/eventHandlers'
import { createAiChatState } from '../useAiChatState'
import { useToolCalls } from '../useToolCalls'
import { MessageType } from '../../types'
import { parseSSEEvent, requirementKind, transformSessionRuns } from '@data/ai-chat'
import frames from './fixtures/tool-confirmation-frames.json'

describe.each(['team', 'agent'])('tool confirmation, %s run', (kind) => {
  let chatState, handlers

  beforeEach(() => {
    chatState = createAiChatState()
    chatState.setSelectedType(kind)
    chatState.setSelectedAgentUuid(kind)
    handlers = createEventHandlers({
      chatState,
      toolCalls: useToolCalls(chatState),
      sessionId: ref('session'),
      currentRunId: ref(null),
    })
  })

  function play(stream) {
    for (const data of frames[kind][stream]) {
      handlers.handleEvent(parseSSEEvent(JSON.stringify(data)))
    }
    handlers.handleComplete()
  }

  function cards() {
    return chatState.messages.value.filter((m) => m.type === MessageType.PAUSED_RUN)
  }

  it('shows one card with the call the run paused on', () => {
    play('pause')

    expect(cards()).toHaveLength(1)
    const { runId, sessionId, requirements } = cards()[0].metadata
    expect(runId).toBe('run')
    expect(sessionId).toBe('session')
    expect(requirements).toHaveLength(1)
    expect(requirements[0].tool_execution.tool_name).toBe('reply_to_requester')
    expect(requirements[0].tool_execution.tool_args).toEqual({ text: 'Hello requester' })
  })

  it('shows the reply once the continued run completes', () => {
    play('pause')
    play('continue')

    const replies = chatState.messages.value.filter(
      (m) => m.role === 'assistant' && m.type === MessageType.TEXT
    )
    expect(replies.at(-1).content).toContain('sent: Hello requester')
    expect(cards()).toHaveLength(1)
  })
})

describe('tool confirmation after a reload', () => {
  it('shows the card again for a run still waiting', () => {
    const paused = frames.team.pause.at(-1)
    const messages = transformSessionRuns([
      {
        run_id: paused.run_id,
        session_id: paused.session_id,
        run_input: 'reply to the requester',
        status: 'PAUSED',
        content: paused.content,
        requirements: paused.requirements,
      },
    ])

    expect(messages.map((m) => m.type)).toEqual([MessageType.TEXT, MessageType.PAUSED_RUN])
    expect(messages[1].metadata.requirements[0].tool_execution.tool_args).toEqual({
      text: 'Hello requester',
    })
  })
})

describe.each([
  ['ask_user_team', 'team', 'question'],
  ['get_user_input_agent', 'agent', 'input'],
])('a %s pause', (fixture, kind, expected) => {
  it(`becomes a card asking for ${expected}`, () => {
    const chatState = createAiChatState()
    chatState.setSelectedType(kind)
    const handlers = createEventHandlers({
      chatState,
      toolCalls: useToolCalls(chatState),
      sessionId: ref('session'),
      currentRunId: ref(null),
    })
    for (const data of frames[fixture].pause) {
      handlers.handleEvent(parseSSEEvent(JSON.stringify(data)))
    }

    const card = chatState.messages.value.find((m) => m.type === MessageType.PAUSED_RUN)
    expect(card.metadata.agentId).toBe(kind)
    expect(card.metadata.requirements.map(requirementKind)).toEqual([expected])
  })
})

describe('the run Stop cancels', () => {
  function runIdWhileWorking(kind) {
    const chatState = createAiChatState()
    chatState.setSelectedType(kind)
    chatState.setSelectedAgentUuid(kind)
    const currentRunId = ref(null)
    const handlers = createEventHandlers({
      chatState,
      toolCalls: useToolCalls(chatState),
      sessionId: ref(null),
      currentRunId,
    })
    for (const data of frames[kind].pause.slice(0, -1)) {
      handlers.handleEvent(parseSSEEvent(JSON.stringify(data)))
    }
    return currentRunId.value
  }

  it('is the team run while a member works, not the member run', () => {
    const memberRunId = frames.team.pause.find((e) => e.event === 'RunStarted').run_id
    expect(memberRunId).not.toBe('run')
    expect(runIdWhileWorking('team')).toBe('run')
  })

  it('is the agent run for a single agent', () => {
    expect(runIdWhileWorking('agent')).toBe('run')
  })
})
