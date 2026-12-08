import { describe, it, expect } from 'vitest'
import constants from '../index.js'

describe('constants/index.js', () => {
  it('exports an object', () => {
    expect(constants).toBeDefined()
    expect(typeof constants).toBe('object')
    expect(constants).not.toBeNull()
  })

  describe('core ITSM constants', () => {
    it.each([
      ['ID_PROPERTY', 'id'],
      ['REQUEST', 'request'],
      ['PROBLEM', 'problem'],
      ['CHANGE', 'change'],
      ['RELEASE', 'release'],
      ['ASSET', 'asset'],
      ['TASK', 'task'],
      ['USER', 'user'],
    ])('has %s = "%s"', (key, value) => {
      expect(constants[key]).toBe(value)
    })
  })

  describe('admin constants', () => {
    it.each([
      ['CATEGORY', 'category'],
      ['VENDOR', 'vendor'],
      ['DEPARTMENT', 'department'],
      ['LOCATION', 'location'],
    ])('has %s = "%s"', (key, value) => {
      expect(constants[key]).toBe(value)
    })
  })

  describe('patch constants', () => {
    it.each([
      ['PATCH', 'patch'],
      ['PACKAGES', 'packages'],
      ['REGISTRY', 'registry'],
      ['DEPLOYMENT', 'deployment'],
    ])('has %s = "%s"', (key, value) => {
      expect(constants[key]).toBe(value)
    })
  })

  describe('AI constants', () => {
    it.each([
      ['AI_TEXT_INTELLIGENCE', 'ai_text_intelligence'],
      ['AI_SENTIMENT_ANALYSIS', 'sentiment_analysis'],
      ['AI_SUMMARIZER', 'ai_summarizer'],
      ['AI_TONE_ENHANCER', 'ai_tone_enhancer'],
      ['AI_RESPONSE_GENERATOR', 'ai_response_generator'],
      ['AI_SOLUTION_ASSISTANT', 'ai_solution_assistant'],
      ['AI_MODEL', 'ai_model'],
    ])('has %s = "%s"', (key, value) => {
      expect(constants[key]).toBe(value)
    })
  })

  describe('CMDB constants', () => {
    it.each([
      ['CMDB', 'cmdb'],
      ['CI', 'ci'],
    ])('has %s = "%s"', (key, value) => {
      expect(constants[key]).toBe(value)
    })
  })

  describe('value types', () => {
    it('has string values for most constants', () => {
      const keysToCheck = [
        'REQUEST', 'PROBLEM', 'CHANGE', 'RELEASE', 'ASSET',
        'TASK', 'USER', 'ADMIN', 'CATEGORY', 'VENDOR',
        'DEPARTMENT', 'LOCATION', 'PATCH', 'PACKAGES',
        'REGISTRY', 'DEPLOYMENT', 'CMDB', 'CI',
      ]

      keysToCheck.forEach((key) => {
        expect(typeof constants[key]).toBe('string')
      })
    })

    it('has CURRENT_DATE_VALUE as a number', () => {
      expect(typeof constants.CURRENT_DATE_VALUE).toBe('number')
    })

    it('CURRENT_DATE_VALUE equals -919191', () => {
      expect(constants.CURRENT_DATE_VALUE).toBe(-919191)
    })
  })

  describe('no duplicate values for key constants', () => {
    it('core module constants have unique values', () => {
      const coreKeys = ['REQUEST', 'PROBLEM', 'CHANGE', 'RELEASE', 'ASSET', 'TASK', 'USER', 'ADMIN']
      const values = coreKeys.map((k) => constants[k])
      const uniqueValues = new Set(values)

      expect(uniqueValues.size).toBe(values.length)
    })

    it('admin constants have unique values', () => {
      const adminKeys = ['CATEGORY', 'VENDOR', 'DEPARTMENT', 'LOCATION', 'MANUFACTURER']
      const values = adminKeys.map((k) => constants[k])
      const uniqueValues = new Set(values)

      expect(uniqueValues.size).toBe(values.length)
    })
  })
})
