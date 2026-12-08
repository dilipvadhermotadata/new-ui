import { describe, it, expect, vi } from 'vitest'

vi.mock('../attachment', () => ({
  transformAttachment: vi.fn((a) => ({ ...a, transformed: true })),
  transformAttachmentForServer: vi.fn((a) => ({ ...a, forServer: true })),
}))

import {
  transformSolution,
  transformConclusion,
  transformDiagnosis,
  transformWorkUnit,
  transformWorkUnitForServer,
  transformConversation,
  transformDiagnosisForServer,
  transformSolutionForServer,
  transformConclusionForServer,
  transformConversationForServer,
} from '@data/conversation'

describe('conversation.js', () => {
  describe('transformSolution', () => {
    it('maps all fields correctly', () => {
      const result = transformSolution({
        solution: 'Fix applied',
        solutionUpdatedTime: 1000,
        solutionUpdatedById: 10,
        solutionFileAttachments: [{ id: 1 }],
        conversationState: 'published',
      })
      expect(result.text).toBe('Fix applied')
      expect(result.createdAt).toBe(1000)
      expect(result.owner).toBe(10)
      expect(result.fileAttachments).toHaveLength(1)
      expect(result.conversationState).toBe('published')
    })

    it('defaults conversationState to published', () => {
      expect(transformSolution({}).conversationState).toBe('published')
    })

    it('defaults fileAttachments to empty array when null', () => {
      expect(transformSolution({}).fileAttachments).toEqual([])
    })
  })

  describe('transformConclusion', () => {
    it('maps all fields correctly', () => {
      const result = transformConclusion({
        conclusion: 'Root cause found',
        conclusionUpdatedTime: 2000,
        conclusionUpdatedById: 20,
        conclusionFileAttachments: [{ id: 2 }],
      })
      expect(result.text).toBe('Root cause found')
      expect(result.createdAt).toBe(2000)
      expect(result.owner).toBe(20)
      expect(result.fileAttachments).toHaveLength(1)
    })
  })

  describe('transformDiagnosis', () => {
    it('maps all fields correctly', () => {
      const result = transformDiagnosis({
        diagnosis: 'Disk failure',
        diagnosisUpdatedTime: 3000,
        diagnosisUpdatedById: 30,
        diagnosisFileAttachments: [{ id: 3 }],
      })
      expect(result.text).toBe('Disk failure')
      expect(result.createdAt).toBe(3000)
      expect(result.owner).toBe(30)
    })
  })

  describe('transformWorkUnit', () => {
    it('uses dynamic propKey to read text', () => {
      const result = transformWorkUnit(
        { myProp: 'Work done', myPropFileAttachments: [{ id: 1 }] },
        'myProp'
      )
      expect(result.text).toBe('Work done')
      expect(result.fileAttachments).toHaveLength(1)
    })

    it('defaults fileAttachments to empty array', () => {
      const result = transformWorkUnit({}, 'myProp')
      expect(result.fileAttachments).toEqual([])
    })
  })

  describe('transformWorkUnitForServer', () => {
    it('uses dynamic propKey for server payload', () => {
      const result = transformWorkUnitForServer(
        { text: 'Work done', fileAttachments: [{ id: 1 }] },
        'myProp'
      )
      expect(result.myProp).toBe('Work done')
      expect(result.myPropFileAttachments).toHaveLength(1)
    })
  })

  describe('transformConversation', () => {
    it('maps all basic fields', () => {
      const result = transformConversation({
        id: 1,
        details: 'Conversation text',
        fileAttachments: [],
        createdTime: 1000,
        conversationType: 'reply',
        noteAsFirstResponse: false,
        createdById: 10,
        updatebleOob: true,
        deleteableOob: false,
        rating: 5,
        isPublic: true,
      })
      expect(result.id).toBe(1)
      expect(result.text).toBe('Conversation text')
      expect(result.type).toBe('reply')
      expect(result.owner).toBe(10)
      expect(result.canEdit).toBe(true)
      expect(result.canDelete).toBe(false)
      expect(result.isPrivate).toBe(false)
    })

    it('includes subject when present', () => {
      const result = transformConversation({ subject: 'Re: Issue' })
      expect(result.subject).toBe('Re: Issue')
    })

    it('excludes subject when absent', () => {
      const result = transformConversation({})
      expect(result).not.toHaveProperty('subject')
    })

    it('includes emailIds when non-empty', () => {
      const result = transformConversation({ emailIds: ['a@b.com'] })
      expect(result.emailIds).toEqual(['a@b.com'])
    })

    it('excludes emailIds when empty', () => {
      const result = transformConversation({ emailIds: [] })
      expect(result).not.toHaveProperty('emailIds')
    })

    it('includes ccEmailIds when non-empty', () => {
      const result = transformConversation({ ccEmailIds: ['c@d.com'] })
      expect(result.ccEmailIds).toEqual(['c@d.com'])
    })

    it('excludes ccEmailIds when empty', () => {
      const result = transformConversation({ ccEmailIds: [] })
      expect(result).not.toHaveProperty('ccEmailIds')
    })

    it('includes sentiment when present', () => {
      const result = transformConversation({ sentiment: 'positive' })
      expect(result.sentiment).toBe('positive')
    })

    it('excludes sentiment when absent', () => {
      const result = transformConversation({})
      expect(result).not.toHaveProperty('sentiment')
    })

    it('includes fieldValueDetails when present', () => {
      const result = transformConversation({ fieldValueDetails: { 1: 'val' } })
      expect(result.fieldValueDetails).toEqual({ 1: 'val' })
    })

    it('includes emailSendConfigId when present', () => {
      const result = transformConversation({ emailSendConfigId: 5 })
      expect(result.emailSendConfigId).toBe(5)
    })
  })

  describe('transformDiagnosisForServer', () => {
    it('maps text to diagnosis', () => {
      const result = transformDiagnosisForServer({
        text: 'Disk failure',
        fileAttachments: [{ id: 1 }],
      })
      expect(result.diagnosis).toBe('Disk failure')
      expect(result.diagnosisFileAttachments).toHaveLength(1)
    })
  })

  describe('transformSolutionForServer', () => {
    it('maps text to solution', () => {
      const result = transformSolutionForServer({
        text: 'Replace disk',
        fileAttachments: [],
      })
      expect(result.solution).toBe('Replace disk')
      expect(result.solutionFileAttachments).toEqual([])
    })
  })

  describe('transformConclusionForServer', () => {
    it('maps text to conclusion', () => {
      const result = transformConclusionForServer({
        text: 'Resolved',
        fileAttachments: [],
      })
      expect(result.conclusion).toBe('Resolved')
    })
  })

  describe('transformConversationForServer', () => {
    it('maps basic fields', () => {
      const result = transformConversationForServer({
        text: 'Reply text',
        fileAttachments: [{ id: 1 }],
        type: 'reply',
        noteAsFirstResponse: false,
      })
      expect(result.details).toBe('Reply text')
      expect(result.conversationType).toBe('reply')
      expect(result.noteAsFirstResponse).toBe(false)
    })

    it('includes subject when present', () => {
      const result = transformConversationForServer({ subject: 'Re: Issue' })
      expect(result.subject).toBe('Re: Issue')
    })

    it('defaults emailIds to empty array when absent', () => {
      const result = transformConversationForServer({})
      expect(result.emailIds).toEqual([])
    })

    it('includes emailIds when non-empty', () => {
      const result = transformConversationForServer({ emailIds: ['a@b.com'] })
      expect(result.emailIds).toEqual(['a@b.com'])
    })

    it('defaults ccEmailIds to empty array when absent', () => {
      const result = transformConversationForServer({})
      expect(result.ccEmailIds).toEqual([])
    })

    it('includes emailSendConfigId when present', () => {
      const result = transformConversationForServer({ emailSendConfigId: 5 })
      expect(result.emailSendConfigId).toBe(5)
    })

    it('excludes emailSendConfigId when absent', () => {
      const result = transformConversationForServer({})
      expect(result).not.toHaveProperty('emailSendConfigId')
    })

    it('excludes subject when absent', () => {
      const result = transformConversationForServer({})
      expect(result).not.toHaveProperty('subject')
    })

    it('passes conversationState through', () => {
      const result = transformConversationForServer({ conversationState: 'draft' })
      expect(result.conversationState).toBe('draft')
    })

    it('defaults conversationState to published when absent', () => {
      const result = transformConversationForServer({})
      expect(result.conversationState).toBe('published')
    })
  })

  describe('transformWorkUnit - conversationState default', () => {
    it('defaults conversationState to published', () => {
      const result = transformWorkUnit({}, 'myProp')
      expect(result.conversationState).toBe('published')
    })

    it('uses provided conversationState', () => {
      const result = transformWorkUnit({ conversationState: 'draft' }, 'myProp')
      expect(result.conversationState).toBe('draft')
    })
  })

  describe('transformWorkUnitForServer - conversationState default', () => {
    it('defaults conversationState to published when absent', () => {
      const result = transformWorkUnitForServer({ text: 'text' }, 'myProp')
      expect(result.conversationState).toBe('published')
    })

    it('uses provided conversationState', () => {
      const result = transformWorkUnitForServer({ text: 'text', conversationState: 'draft' }, 'myProp')
      expect(result.conversationState).toBe('draft')
    })

    it('handles empty fileAttachments', () => {
      const result = transformWorkUnitForServer({ text: 'text', fileAttachments: [] }, 'myProp')
      expect(result.myPropFileAttachments).toEqual([])
    })

    it('handles missing fileAttachments', () => {
      const result = transformWorkUnitForServer({ text: 'text' }, 'myProp')
      expect(result.myPropFileAttachments).toEqual([])
    })
  })

  describe('transformConversation - additional edge cases', () => {
    it('defaults conversationState to published when absent', () => {
      const result = transformConversation({})
      expect(result.conversationState).toBe('published')
    })

    it('uses provided conversationState', () => {
      const result = transformConversation({ conversationState: 'draft' })
      expect(result.conversationState).toBe('draft')
    })

    it('isPrivate is true when isPublic is false', () => {
      const result = transformConversation({ isPublic: false })
      expect(result.isPrivate).toBe(true)
    })

    it('handles ccEmailIds absent (no property added)', () => {
      const result = transformConversation({})
      expect(result).not.toHaveProperty('ccEmailIds')
    })
  })
})
