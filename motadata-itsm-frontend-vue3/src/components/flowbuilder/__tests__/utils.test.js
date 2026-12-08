import { describe, it, expect, vi } from 'vitest'

const ids = vi.hoisted(() => ({ n: 0 }))
vi.mock('@/utils/id', () => ({ generateId: vi.fn(() => `id-${++ids.n}`) }))
vi.mock('@/utils/get-module-translator', () => ({
  getRootPluaralTranslator: () => (key) => key,
}))
vi.mock('@/data/ai-bot', () => ({
  brainTypeConstants: {
    USER_TEXT: 'user_text',
    USER_DATE: 'user_date',
    USER_STATIC_CHOICE: 'user_static_choice',
    USER_REF_CHOICE: 'user_ref_choice',
    BOT_TEXT: 'bot_text',
    BOT_MULTIFLOW: 'bot_multiflow',
    UTILITY_ACTION: 'utility_action',
    PLUGIN_UTILITY: 'plugin_utility',
    UTILITY_CHAT_FLOW: 'utility_chat_flow',
    UTILITY_DECISION: 'utility_decision',
    SEARCH_UTILITY: 'search_utility',
    UTILITY_GOTO: 'utility_goto',
    UTILITY_TRANSFER_TO_TECHNICIAN: 'utility_transfer',
    SUCESS_RESPONSE: 'success_response',
    FAILER_RESPONSE: 'failure_response',
    ERROR_RESPONSE: 'error_response',
  },
}))

import {
  availableControls,
  getTranformUsingDelta,
  brainConfig,
  findParentBrain,
  getLeftPosition,
  getTopPosition,
  getBrainPosition,
  START_BRAIN,
} from '../utils'

describe('flowbuilder/utils', () => {
  describe('availableControls', () => {
    it('offers controls in three palette groups', () => {
      const groups = [...new Set(availableControls.map((c) => c.group))]
      expect(groups).toEqual(['ask_question', 'bot_response', 'utility'])
    })

    it('gives every control a guid, type, name, icon and colour', () => {
      availableControls.forEach((c) => {
        expect(c.guid).toBeTypeOf('string')
        expect(c.type).toBeTypeOf('string')
        expect(c.name).toBeTypeOf('string')
        expect(c.icon).toBeTypeOf('string')
        expect(c.color).toMatch(/^#[0-9a-fA-F]{6}$/)
      })
    })

    it('gives every control a distinct guid, so the palette can key on it', () => {
      const guids = availableControls.map((c) => c.guid)
      expect(new Set(guids).size).toBe(guids.length)
    })

    it('colours each group consistently', () => {
      const colourOf = (group) =>
        new Set(
          availableControls.filter((c) => c.group === group && !c.disabled).map((c) => c.color)
        )
      expect(colourOf('ask_question')).toEqual(new Set(['#009DDC']))
      expect(colourOf('bot_response')).toEqual(new Set(['#F5BC18']))
      expect(colourOf('utility')).toEqual(new Set(['#364658']))
    })

    it('exposes the four question types a flow can ask', () => {
      const types = availableControls.filter((c) => c.group === 'ask_question').map((c) => c.type)
      expect(types).toEqual(['user_text', 'user_date', 'user_static_choice', 'user_ref_choice'])
    })

    it('exposes both bot response types', () => {
      const types = availableControls.filter((c) => c.group === 'bot_response').map((c) => c.type)
      expect(types).toEqual(['bot_text', 'bot_multiflow'])
    })

    it('marks the three response placeholders disabled so they cannot be dragged in', () => {
      const disabled = availableControls.filter((c) => c.disabled)
      expect(disabled.map((c) => c.type)).toEqual([
        'success_response',
        'failure_response',
        'error_response',
      ])
      disabled.forEach((c) => expect(c.title).toBe('Placeholder'))
    })

    it('leaves every real control enabled', () => {
      const real = availableControls.filter((c) => c.title !== 'Placeholder')
      real.forEach((c) => expect(c.disabled).toBeUndefined())
    })

    it('titles real controls from translation keys', () => {
      const userText = availableControls.find((c) => c.type === 'user_text')
      expect(userText.title).toBe('user_text')
    })
  })

  describe('getTranformUsingDelta', () => {
    it('builds a 3d translate so the canvas is composited on the GPU', () => {
      expect(getTranformUsingDelta(10, 20)).toEqual({
        transform: 'translate3d(10px, 20px, 0px) scale(1)',
      })
    })

    it('applies the zoom scale when one is given', () => {
      expect(getTranformUsingDelta(0, 0, 1.5).transform).toContain('scale(1.5)')
    })

    it('defaults to no zoom', () => {
      expect(getTranformUsingDelta(0, 0).transform).toContain('scale(1)')
    })

    it('carries negative offsets through unchanged', () => {
      expect(getTranformUsingDelta(-40, -80, 0.5).transform).toBe(
        'translate3d(-40px, -80px, 0px) scale(0.5)'
      )
    })
  })

  describe('brainConfig', () => {
    it('describes the node box and the gaps between nodes', () => {
      expect(brainConfig).toEqual({
        WIDTH: 150,
        HEIGHT: 100,
        HORIZONTAL_SPACE: 80,
        VERTICAL_SPACE: 80,
      })
    })
  })

  describe('layout maths', () => {
    it('places the first column at the origin', () => {
      expect(getLeftPosition(0)).toBe(0)
      expect(getTopPosition(0)).toBe(-0)
    })

    it('advances a column by one node plus one gap', () => {
      expect(getLeftPosition(1)).toBe(230)
      expect(getLeftPosition(3)).toBe(690)
    })

    it('stacks levels upward, so deeper levels get more negative', () => {
      expect(getTopPosition(1)).toBe(-180)
      expect(getTopPosition(2)).toBe(-360)
    })

    it('positions a node from its step and level, keeping its other fields', () => {
      expect(getBrainPosition({ id: 7, name: 'Ask', step: 2, level: 1 })).toEqual({
        id: 7,
        name: 'Ask',
        step: 2,
        level: 1,
        left: 460,
        top: -180,
      })
    })
  })

  describe('findParentBrain', () => {
    const collection = [
      { id: 1, name: 'a' },
      { id: 2, name: 'b' },
    ]

    it('finds the collection entry matching the node id', () => {
      expect(findParentBrain({ id: 2 }, collection)).toEqual({ id: 2, name: 'b' })
    })

    it('returns undefined when the node is not in the collection', () => {
      expect(findParentBrain({ id: 99 }, collection)).toBeUndefined()
    })

    it('returns undefined for an empty collection', () => {
      expect(findParentBrain({ id: 1 }, [])).toBeUndefined()
    })
  })

  describe('START_BRAIN', () => {
    it('is the fixed -1 root every flow hangs off', () => {
      expect(START_BRAIN).toMatchObject({ name: 'Start', type: 'start', id: -1 })
      expect(START_BRAIN.guid).toBeTypeOf('string')
    })
  })
})
