import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
  getRootTranslator: vi.fn(
    () => (key, params) => (params ? `${key}_${JSON.stringify(params)}` : key)
  ),
  getModuleTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@constants', () => ({
  default: { CMDB: 'cmdb' },
}))

vi.mock('@state/preference/preferenceStore', () => ({
  usePreferenceStore: vi.fn(() => ({})),
}))

vi.mock('@utils/auth', () => ({
  token: vi.fn(() => ''),
  publicToken: vi.fn(() => ''),
  isLoggedIn: vi.fn(() => false),
}))

vi.mock('@utils/emojis', () => ({
  emojis: {
    People: {
      smiley: ':)',
      rage: '>:(',
      neutral_face: ':|',
    },
  },
}))

import {
  SENTIMENT_CONFIG,
  transformLinkAssetIds,
  transformLinkCiIds,
  transformLinkAssetIdsForServer,
  transformLinkCiIdsForServer,
  transformTicketForList,
  transformTicketForDetail,
  transformTicketForServer,
  transformFeedbackForServer,
  transformTicketConversionForServer,
  transformSolutionForServer,
} from '@data/ticket'

describe('ticket.js', () => {
  describe('SENTIMENT_CONFIG', () => {
    it('has positive, negative, neutral configs', () => {
      expect(SENTIMENT_CONFIG.positive).toBeDefined()
      expect(SENTIMENT_CONFIG.negative).toBeDefined()
      expect(SENTIMENT_CONFIG.neutral).toBeDefined()
    })

    it('each config has icon and color', () => {
      Object.values(SENTIMENT_CONFIG).forEach((config) => {
        expect(config).toHaveProperty('icon')
        expect(config).toHaveProperty('color')
      })
    })
  })

  describe('transformLinkAssetIds', () => {
    it('transforms asset IDs to colon-separated format', () => {
      const request = {
        linkAssetIds: [
          { assetId: 1, assetModel: 'hardware' },
          { assetId: 2, assetModel: 'software' },
        ],
      }
      expect(transformLinkAssetIds(request)).toEqual(['1:hardware', '2:software'])
    })

    it('returns empty array when linkAssetIds is null', () => {
      expect(transformLinkAssetIds({})).toEqual([])
    })
  })

  describe('transformLinkCiIds', () => {
    it('transforms CI IDs with CMDB model', () => {
      const request = { linkCiIds: [{ ciId: 10 }, { ciId: 20 }] }
      expect(transformLinkCiIds(request)).toEqual(['10:cmdb', '20:cmdb'])
    })

    it('returns empty array when linkCiIds is null', () => {
      expect(transformLinkCiIds({})).toEqual([])
    })
  })

  describe('transformLinkAssetIdsForServer', () => {
    it('parses colon-separated strings back to objects', () => {
      const request = { linkAssetIds: ['1:hardware', '2:software'] }
      expect(transformLinkAssetIdsForServer(request)).toEqual([
        { assetId: 1, assetModel: 'hardware' },
        { assetId: 2, assetModel: 'software' },
      ])
    })

    it('returns empty array when no linkAssetIds', () => {
      expect(transformLinkAssetIdsForServer({})).toEqual([])
    })

    it('returns empty array when linkAssetIds is empty', () => {
      expect(transformLinkAssetIdsForServer({ linkAssetIds: [] })).toEqual([])
    })
  })

  describe('transformLinkCiIdsForServer', () => {
    it('parses colon-separated strings back to CI objects', () => {
      const request = { linkCiIds: ['10:cmdb'] }
      expect(transformLinkCiIdsForServer(request)).toEqual([{ ciId: 10, ciModel: 'cmdb' }])
    })

    it('returns empty array when no linkCiIds', () => {
      expect(transformLinkCiIdsForServer({})).toEqual([])
    })
  })

  describe('transformTicketForList', () => {
    it('transforms server ticket to list format', () => {
      const request = {
        id: 100,
        name: 'REQ-100',
        subject: 'Login issue',
        description: 'Cannot login',
        createdTime: 1700000000,
        updatedTime: 1700001000,
        createdById: 5,
        removed: false,
        requesterId: 10,
        requesterName: 'Jane',
        requesterEmail: 'jane@test.com',
        updatedById: 6,
        updatedByName: 'Admin',
        groupId: 1,
        statusId: 2,
        priorityId: 3,
        technicianId: 4,
        dueBy: 1700100000,
        vipRequest: false,
        tags: ['urgent'],
        companyId: 1,
        totalResolutionTime: 3600,
      }

      const result = transformTicketForList(request)

      expect(result.id).toBe(100)
      expect(result.subject).toBe('Login issue')
      expect(result.createdAt).toBe(1700000000)
      expect(result.ticketAge).toBe(1700000000)
      expect(result.archived).toBe(false)
      expect(result.requesterId).toBe(10)
      expect(result.requesterData).toBeDefined()
      expect(result.requesterData.id).toBe(10)
      expect(result.statusId).toBe(2)
      expect(result.priorityId).toBe(3)
      expect(result.tags).toEqual(['urgent'])
      expect(result.resolutionTime).toBe(3600)
    })

    it('uses displayName over subject when present', () => {
      const result = transformTicketForList({
        displayName: 'Custom Name',
        subject: 'Original Subject',
      })
      expect(result.subject).toBe('Custom Name')
    })

    it('falls back to subject when displayName is absent', () => {
      const result = transformTicketForList({ subject: 'My Subject' })
      expect(result.subject).toBe('My Subject')
    })

    it('falls back to ciName for name on a pure CI record', () => {
      expect(transformTicketForList({ ciName: 'CI-5' }).name).toBe('CI-5')
    })

    it('prefers name over ciName when both present', () => {
      expect(transformTicketForList({ name: 'AST-5', ciName: 'CI-5' }).name).toBe('AST-5')
    })

    it('falls back to ciDisplayName for subject when displayName/subject absent', () => {
      expect(transformTicketForList({ ciDisplayName: 'Core Switch' }).subject).toBe('Core Switch')
    })

    it('prefers displayName over ciDisplayName for subject', () => {
      const result = transformTicketForList({
        displayName: 'D',
        ciDisplayName: 'CI-D',
        subject: 'S',
      })
      expect(result.subject).toBe('D')
    })
  })

  describe('transformTicketForDetail', () => {
    it('includes all list props plus detail-specific fields', () => {
      const request = {
        id: 100,
        subject: 'Issue',
        createdTime: 1700000000,
        description: 'Line1\nLine2',
        urgencyId: 1,
        impactId: 2,
        categoryId: 5,
        statusId: 1,
        priorityId: 2,
        fieldValueDetails: { custom1: 'val' },
        linkAssetIds: [],
        linkCiIds: [],
        spam: false,
        templateId: 10,
        requestType: 'incident',
        approvalStatus: 'approved',
        sentiment: 'positive',
        sentimentReason: 'Good feedback',
      }

      const result = transformTicketForDetail(request)

      // List props
      expect(result.id).toBe(100)
      // Detail-specific
      expect(result.urgencyId).toBe(1)
      expect(result.impactId).toBe(2)
      expect(result.categoryId).toBe(5)
      expect(result.fieldValueDetails).toEqual({ custom1: 'val' })
      expect(result.spam).toBe(false)
      expect(result.sentiment).toBe('positive')
      expect(result.sentimentReason).toBe('Good feedback')
    })

    it('replaces newlines with <br /> in description', () => {
      const result = transformTicketForDetail({
        description: 'Line1\nLine2\nLine3',
      })
      expect(result.description).toBe('Line1<br />Line2<br />Line3')
    })

    it('handles null description', () => {
      const result = transformTicketForDetail({ description: null })
      expect(result.description).toBe('')
    })

    it('converts knownError to string', () => {
      expect(transformTicketForDetail({ knownError: true }).knownError).toBe('true')
      expect(transformTicketForDetail({ knownError: false }).knownError).toBe('false')
    })

    it('maps ciStatusId for CI records', () => {
      expect(transformTicketForDetail({ ciStatusId: 7 }).ciStatusId).toBe(7)
    })
  })

  describe('transformTicketForServer', () => {
    it('transforms basic ticket for server', () => {
      const request = {
        statusId: 1,
        priorityId: 2,
        subject: 'Test',
        description: 'Desc',
      }

      const result = transformTicketForServer(request)
      expect(result.statusId).toBe(1)
      expect(result.priorityId).toBe(2)
      expect(result.description).toBe('Desc')
    })

    it('converts title to subject', () => {
      const result = transformTicketForServer({ title: 'My Title' })
      expect(result.subject).toBe('My Title')
      expect(result).not.toHaveProperty('title')
    })

    it('collects numeric keys into fieldValueDetails', () => {
      const result = transformTicketForServer({
        123: 'custom_value',
        456: 'other_value',
        statusId: 1,
      })
      expect(result.fieldValueDetails).toEqual({
        123: 'custom_value',
        456: 'other_value',
      })
    })

    it('merges fieldValueDetails with numeric keys', () => {
      const result = transformTicketForServer({
        fieldValueDetails: { existing: 'val' },
        789: 'new_val',
      })
      expect(result.fieldValueDetails).toMatchObject({
        existing: 'val',
        789: 'new_val',
      })
    })

    it('converts knownError string to boolean', () => {
      expect(transformTicketForServer({ knownError: 'true' }).knownError).toBe(true)
      expect(transformTicketForServer({ knownError: 'false' }).knownError).toBe(false)
      expect(transformTicketForServer({ knownError: true }).knownError).toBe(true)
    })

    it('sets description to empty string when explicitly set to empty', () => {
      const result = transformTicketForServer({ description: '' })
      expect(result.description).toBe('')
    })

    it('excludes transformed props from direct copy', () => {
      const result = transformTicketForServer({
        title: 'T',
        watcher: {},
        fieldValueDetails: {},
      })
      expect(result).not.toHaveProperty('watcher')
    })

    it('transforms linkAssetIds for server', () => {
      const result = transformTicketForServer({
        linkAssetIds: ['1:hardware'],
      })
      expect(result.linkAssetIds).toEqual([{ assetId: 1, assetModel: 'hardware' }])
    })

    it('transforms linkCiIds for server', () => {
      const result = transformTicketForServer({
        linkCiIds: ['10:cmdb'],
      })
      expect(result.linkCiIds).toEqual([{ ciId: 10, ciModel: 'cmdb' }])
    })
  })

  describe('transformFeedbackForServer', () => {
    it('transforms feedback with fieldValueDetails', () => {
      const feedback = {
        rating: 5,
        comment: 'Great',
        fieldValueDetails: { field1: 'val1' },
      }

      const result = transformFeedbackForServer(feedback)
      expect(result.rating).toBe(5)
      expect(result.fieldValueDetails).toMatchObject({ field1: 'val1' })
    })

    it('collects numeric keys into fieldValueDetails', () => {
      const result = transformFeedbackForServer({
        100: 'custom',
        rating: 4,
      })
      expect(result.fieldValueDetails).toEqual({ 100: 'custom' })
      expect(result.rating).toBe(4)
    })
  })

  describe('transformTicketConversionForServer', () => {
    it('transforms ticket conversion data', () => {
      const ticket = {
        conversionType: 'problem',
        serviceCatalogId: 5,
        overwriteExistingData: true,
        removePreviousTasks: false,
        removeRelations: false,
        removeApprovalDetails: true,
        requestRest: { statusId: 1 },
      }

      const result = transformTicketConversionForServer(ticket)
      expect(result.conversionType).toBe('PROBLEM')
      expect(result.serviceCatalogId).toBe(5)
      expect(result.overwriteExistingData).toBe(true)
      expect(result.requestPatchMap).toBeDefined()
      expect(result.requestPatchMap.statusId).toBe(1)
    })

    it('passes through removeDigitalSignatureDetails when true', () => {
      const ticket = {
        conversionType: 'problem',
        removeDigitalSignatureDetails: true,
        requestRest: {},
      }

      const result = transformTicketConversionForServer(ticket)
      expect(result.removeDigitalSignatureDetails).toBe(true)
    })

    it('passes through removeDigitalSignatureDetails when undefined', () => {
      const ticket = {
        conversionType: 'problem',
        requestRest: {},
      }

      const result = transformTicketConversionForServer(ticket)
      expect(result.removeDigitalSignatureDetails).toBeUndefined()
    })
  })

  describe('transformSolutionForServer', () => {
    it('transforms solution data', () => {
      const solution = {
        solution: '<p>Fix applied</p>',
        solutionFileAttachments: [{ refFileName: 'a.pdf' }],
      }

      const result = transformSolutionForServer(solution)
      expect(result).toEqual({
        solution: '<p>Fix applied</p>',
        solutionFileAttachments: [{ refFileName: 'a.pdf' }],
      })
    })
  })
})
