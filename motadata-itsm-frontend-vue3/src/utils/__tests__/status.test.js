import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

import {
  DraftPublishedStatusOptions,
  KnowledgeStatusOptions,
  changeStages,
  releaseStages,
  stageConstants,
} from '@utils/status'

describe('status utilities', () => {
  describe('DraftPublishedStatusOptions', () => {
    it('returns an array of status options', () => {
      const options = DraftPublishedStatusOptions()
      expect(Array.isArray(options)).toBe(true)
      expect(options).toHaveLength(2)
    })

    it('has draft and published options', () => {
      const options = DraftPublishedStatusOptions()
      const keys = options.map((o) => o.key)
      expect(keys).toContain('draft')
      expect(keys).toContain('published')
    })

    it('each option has text, key, and color', () => {
      const options = DraftPublishedStatusOptions()
      options.forEach((opt) => {
        expect(opt).toHaveProperty('text')
        expect(opt).toHaveProperty('key')
        expect(opt).toHaveProperty('color')
      })
    })
  })

  describe('KnowledgeStatusOptions', () => {
    it('returns 3 options', () => {
      const options = KnowledgeStatusOptions()
      expect(options).toHaveLength(3)
    })

    it('includes expired status', () => {
      const options = KnowledgeStatusOptions()
      const keys = options.map((o) => o.key)
      expect(keys).toContain('draft')
      expect(keys).toContain('published')
      expect(keys).toContain('expired')
    })
  })

  describe('changeStages', () => {
    it('returns expected stages', () => {
      const stages = changeStages()
      const keys = stages.map((s) => s.key)
      expect(keys).toEqual(['submitted', 'planning', 'approval', 'implementation', 'review'])
    })

    it('each stage has text and key', () => {
      changeStages().forEach((stage) => {
        expect(stage).toHaveProperty('text')
        expect(stage).toHaveProperty('key')
      })
    })
  })

  describe('releaseStages', () => {
    it('returns expected stages', () => {
      const stages = releaseStages()
      const keys = stages.map((s) => s.key)
      expect(keys).toEqual(['submitted', 'planning', 'approval', 'build', 'testing', 'deployment', 'review'])
    })

    it('has more stages than changeStages', () => {
      expect(releaseStages().length).toBeGreaterThan(changeStages().length)
    })
  })

  describe('stageConstants', () => {
    it('is an object with string values', () => {
      expect(typeof stageConstants).toBe('object')
      Object.values(stageConstants).forEach((val) => {
        expect(typeof val).toBe('string')
      })
    })

    it('has all expected constants', () => {
      expect(stageConstants.REVIEW).toBe('review')
      expect(stageConstants.PLANNING).toBe('planning')
      expect(stageConstants.BUILD).toBe('build')
      expect(stageConstants.TESTING).toBe('testing')
      expect(stageConstants.DEPLOYMENT).toBe('deployment')
      expect(stageConstants.APPROVAL).toBe('approval')
    })

    it('has exactly 6 constants', () => {
      expect(Object.keys(stageConstants)).toHaveLength(6)
    })
  })

  describe('DraftPublishedStatusOptions colors', () => {
    it('draft has neutral color', () => {
      const options = DraftPublishedStatusOptions()
      const draft = options.find((o) => o.key === 'draft')
      expect(draft.color).toBe('#7b8fa5')
    })

    it('published has green color', () => {
      const options = DraftPublishedStatusOptions()
      const published = options.find((o) => o.key === 'published')
      expect(published.color).toBe('#89c540')
    })
  })

  describe('KnowledgeStatusOptions colors', () => {
    it('expired has red color', () => {
      const options = KnowledgeStatusOptions()
      const expired = options.find((o) => o.key === 'expired')
      expect(expired.color).toBe('#f04e3e')
    })

    it('each option has text, key, and color', () => {
      KnowledgeStatusOptions().forEach((opt) => {
        expect(opt).toHaveProperty('text')
        expect(opt).toHaveProperty('key')
        expect(opt).toHaveProperty('color')
      })
    })
  })

  describe('changeStages specific checks', () => {
    it('has 5 stages', () => {
      expect(changeStages()).toHaveLength(5)
    })

    it('starts with submitted', () => {
      expect(changeStages()[0].key).toBe('submitted')
    })

    it('ends with review', () => {
      const stages = changeStages()
      expect(stages[stages.length - 1].key).toBe('review')
    })
  })

  describe('releaseStages specific checks', () => {
    it('has 7 stages', () => {
      expect(releaseStages()).toHaveLength(7)
    })

    it('includes build and testing which changeStages does not', () => {
      const releaseKeys = releaseStages().map((s) => s.key)
      const changeKeys = changeStages().map((s) => s.key)
      expect(releaseKeys).toContain('build')
      expect(releaseKeys).toContain('testing')
      expect(changeKeys).not.toContain('build')
      expect(changeKeys).not.toContain('testing')
    })

    it('includes deployment which changeStages has as implementation', () => {
      const releaseKeys = releaseStages().map((s) => s.key)
      const changeKeys = changeStages().map((s) => s.key)
      expect(releaseKeys).toContain('deployment')
      expect(changeKeys).toContain('implementation')
    })
  })

  describe('functions return fresh arrays', () => {
    it('DraftPublishedStatusOptions returns new array each call', () => {
      const a = DraftPublishedStatusOptions()
      const b = DraftPublishedStatusOptions()
      expect(a).not.toBe(b)
      expect(a).toEqual(b)
    })

    it('changeStages returns new array each call', () => {
      const a = changeStages()
      const b = changeStages()
      expect(a).not.toBe(b)
    })

    it('releaseStages returns new array each call', () => {
      const a = releaseStages()
      const b = releaseStages()
      expect(a).not.toBe(b)
    })
  })
})
