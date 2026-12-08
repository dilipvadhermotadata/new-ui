import { describe, it, expect } from 'vitest'

import { NODE_TYPES } from '@constants/workflowTypes'
import { hydrateTriggerDescriptions } from '../trigger-descriptions'

const triggerNode = (over = {}) => ({
  type: NODE_TYPES.trigger,
  description: '',
  configuration: { triggers: [] },
  ...over,
})

describe('hydrateTriggerDescriptions', () => {
  describe('cases that pass the configuration straight back', () => {
    it('leaves a non-trigger node untouched', () => {
      const config = { triggers: [{ id: 1 }] }
      expect(
        hydrateTriggerDescriptions({
          type: NODE_TYPES.action,
          description: '1. first',
          configuration: config,
        })
      ).toBe(config)
    })

    it('returns the configuration when the trigger list is empty', () => {
      const config = { triggers: [] }
      expect(hydrateTriggerDescriptions(triggerNode({ configuration: config }))).toBe(config)
    })

    it('returns an empty object when there is no configuration at all', () => {
      expect(hydrateTriggerDescriptions({ type: NODE_TYPES.trigger })).toEqual({})
    })

    it('returns the configuration when the description holds no usable lines', () => {
      const config = { triggers: [{ id: 1 }] }
      expect(
        hydrateTriggerDescriptions(triggerNode({ description: '', configuration: config }))
      ).toBe(config)
    })

    it('treats a whitespace-only description as empty', () => {
      const config = { triggers: [{ id: 1 }] }
      expect(
        hydrateTriggerDescriptions(triggerNode({ description: '  \n \n ', configuration: config }))
      ).toBe(config)
    })

    it('treats a missing description as empty', () => {
      const config = { triggers: [{ id: 1 }] }
      const node = { type: NODE_TYPES.trigger, configuration: config }
      expect(hydrateTriggerDescriptions(node)).toBe(config)
    })
  })

  describe('filling in descriptions', () => {
    it('assigns each numbered line to the trigger at the same position', () => {
      const result = hydrateTriggerDescriptions(
        triggerNode({
          description: '1. when created\n2. when updated',
          configuration: { triggers: [{ id: 'a' }, { id: 'b' }] },
        })
      )
      expect(result.triggers).toEqual([
        { id: 'a', description: 'when created' },
        { id: 'b', description: 'when updated' },
      ])
    })

    it('strips the numbering and surrounding whitespace', () => {
      const result = hydrateTriggerDescriptions(
        triggerNode({
          description: '  12.   spaced out  ',
          configuration: { triggers: [{ id: 'a' }] },
        })
      )
      expect(result.triggers[0].description).toBe('spaced out')
    })

    it('accepts lines that are not numbered', () => {
      const result = hydrateTriggerDescriptions(
        triggerNode({
          description: 'plain line',
          configuration: { triggers: [{ id: 'a' }] },
        })
      )
      expect(result.triggers[0].description).toBe('plain line')
    })

    it('skips blank lines when pairing up', () => {
      const result = hydrateTriggerDescriptions(
        triggerNode({
          description: '1. first\n\n   \n2. second',
          configuration: { triggers: [{ id: 'a' }, { id: 'b' }] },
        })
      )
      expect(result.triggers.map((t) => t.description)).toEqual(['first', 'second'])
    })

    it('keeps a description the trigger already has', () => {
      const result = hydrateTriggerDescriptions(
        triggerNode({
          description: '1. from the node\n2. also from the node',
          configuration: {
            triggers: [{ id: 'a', description: 'already set' }, { id: 'b' }],
          },
        })
      )
      expect(result.triggers[0].description).toBe('already set')
      expect(result.triggers[1].description).toBe('also from the node')
    })

    it('replaces an empty-string description, which counts as unset', () => {
      const result = hydrateTriggerDescriptions(
        triggerNode({
          description: '1. filled in',
          configuration: { triggers: [{ id: 'a', description: '' }] },
        })
      )
      expect(result.triggers[0].description).toBe('filled in')
    })

    it('falls back to an empty string when there are fewer lines than triggers', () => {
      const result = hydrateTriggerDescriptions(
        triggerNode({
          description: '1. only one',
          configuration: { triggers: [{ id: 'a' }, { id: 'b' }] },
        })
      )
      expect(result.triggers[1].description).toBe('')
    })

    it('ignores surplus lines when there are more lines than triggers', () => {
      const result = hydrateTriggerDescriptions(
        triggerNode({
          description: '1. one\n2. two\n3. three',
          configuration: { triggers: [{ id: 'a' }] },
        })
      )
      expect(result.triggers).toHaveLength(1)
      expect(result.triggers[0].description).toBe('one')
    })

    it('preserves the other trigger fields', () => {
      const result = hydrateTriggerDescriptions(
        triggerNode({
          description: '1. desc',
          configuration: { triggers: [{ id: 'a', event: 'created', extra: true }] },
        })
      )
      expect(result.triggers[0]).toEqual({
        id: 'a',
        event: 'created',
        extra: true,
        description: 'desc',
      })
    })

    it('preserves the other configuration keys', () => {
      const result = hydrateTriggerDescriptions(
        triggerNode({
          description: '1. desc',
          configuration: { triggers: [{ id: 'a' }], condition: { groups: [] } },
        })
      )
      expect(result.condition).toEqual({ groups: [] })
    })
  })

  describe('immutability', () => {
    it('does not mutate the node configuration', () => {
      const config = { triggers: [{ id: 'a' }] }
      hydrateTriggerDescriptions(triggerNode({ description: '1. desc', configuration: config }))
      expect(config.triggers[0]).toEqual({ id: 'a' })
    })

    it('returns a new configuration object', () => {
      const config = { triggers: [{ id: 'a' }] }
      const result = hydrateTriggerDescriptions(
        triggerNode({ description: '1. desc', configuration: config })
      )
      expect(result).not.toBe(config)
      expect(result.triggers).not.toBe(config.triggers)
    })
  })
})
