import { describe, it, expect } from 'vitest'
import {
  transformGuidedTour,
  transformGuidedTourForServer,
} from '../guided-tour'

describe('guided-tour', () => {
  describe('transformGuidedTour', () => {
    it('transforms all fields from server format', () => {
      const input = {
        id: 1,
        setupCompleted: false,
        setupCompletedSteps: ['step1'],
        setupCompletedSections: ['sec1'],
        setupCompletedGuides: ['guide1'],
        newSetupGuideDetails: [{ id: 'g1', sections: [] }],
      }
      const result = transformGuidedTour(input)
      expect(result).toEqual({
        id: 1,
        setupCompleted: false,
        setupCompletedSteps: ['step1'],
        setupCompletedSections: ['sec1'],
        setupCompletedGuides: ['guide1'],
        newSetupGuideDetails: [{ id: 'g1', sections: [] }],
      })
    })
  })

  describe('transformGuidedTourForServer', () => {
    it('transforms basic fields', () => {
      const input = {
        id: 1,
        setupCompleted: true,
        setupCompletedSteps: ['step1'],
        setupCompletedSections: ['sec1'],
        setupCompletedGuides: ['guide1'],
        newSetupGuideDetails: null,
      }
      const result = transformGuidedTourForServer(input)
      expect(result.id).toBe(1)
      expect(result.setupCompleted).toBe(true)
      expect(result.setupCompletedSteps).toEqual(['step1'])
      expect(result.setupCompletedSections).toEqual(['sec1'])
      expect(result.setupCompletedGuides).toEqual(['guide1'])
    })

    it('returns non-array newSetupGuideDetails as-is', () => {
      const input = {
        id: 1,
        setupCompleted: false,
        newSetupGuideDetails: null,
      }
      const result = transformGuidedTourForServer(input)
      expect(result.newSetupGuideDetails).toBeNull()
    })

    it('transforms guide details with section completion from completedSections', () => {
      const input = {
        id: 1,
        setupCompleted: false,
        setupCompletedSections: ['sec2'],
        newSetupGuideDetails: [
          {
            id: 'g1',
            sections: [
              {
                id: 'sec1',
                completed: false,
                rows: [{ id: 'r1', completed: true }],
              },
              {
                id: 'sec2',
                completed: false,
                rows: [{ id: 'r2', completed: false }],
              },
            ],
          },
        ],
      }
      const result = transformGuidedTourForServer(input)
      const guide = result.newSetupGuideDetails[0]
      expect(guide.id).toBe('g1')
      // sec1 not in completedSections and not completed
      expect(guide.sections[0].completed).toBe(false)
      // sec2 is in completedSections
      expect(guide.sections[1].completed).toBe(true)
    })

    it('preserves section.completed=true even if not in completedSections', () => {
      const input = {
        id: 1,
        setupCompletedSections: [],
        newSetupGuideDetails: [
          {
            id: 'g1',
            sections: [
              {
                id: 'sec1',
                completed: true,
                rows: [],
              },
            ],
          },
        ],
      }
      const result = transformGuidedTourForServer(input)
      expect(result.newSetupGuideDetails[0].sections[0].completed).toBe(true)
    })

    it('transforms rows with completion status', () => {
      const input = {
        id: 1,
        setupCompletedSections: [],
        newSetupGuideDetails: [
          {
            id: 'g1',
            sections: [
              {
                id: 'sec1',
                rows: [
                  { id: 'r1', completed: true },
                  { id: 'r2', completed: false },
                ],
              },
            ],
          },
        ],
      }
      const result = transformGuidedTourForServer(input)
      const rows = result.newSetupGuideDetails[0].sections[0].rows
      expect(rows[0]).toEqual({ id: 'r1', completed: true })
      expect(rows[1]).toEqual({ id: 'r2', completed: false })
    })

    it('handles empty sections and rows arrays', () => {
      const input = {
        id: 1,
        setupCompletedSections: [],
        newSetupGuideDetails: [
          { id: 'g1', sections: [] },
        ],
      }
      const result = transformGuidedTourForServer(input)
      expect(result.newSetupGuideDetails[0].sections).toEqual([])
    })

    it('handles missing sections/rows with fallback to empty array', () => {
      const input = {
        id: 1,
        setupCompletedSections: [],
        newSetupGuideDetails: [
          { id: 'g1' },
        ],
      }
      const result = transformGuidedTourForServer(input)
      expect(result.newSetupGuideDetails[0].sections).toEqual([])
    })

    it('handles setupCompletedSections as undefined (defaults to empty list)', () => {
      const input = {
        id: 1,
        // setupCompletedSections is not set
        newSetupGuideDetails: [
          {
            id: 'g1',
            sections: [
              { id: 'sec1', completed: false, rows: [] },
            ],
          },
        ],
      }
      const result = transformGuidedTourForServer(input)
      // sec1 is not in an undefined completedSections (defaults to [])
      expect(result.newSetupGuideDetails[0].sections[0].completed).toBe(false)
    })

    it('transforms multiple guides in newSetupGuideDetails', () => {
      const input = {
        id: 1,
        setupCompletedSections: ['secA'],
        newSetupGuideDetails: [
          {
            id: 'g1',
            sections: [{ id: 'secA', completed: false, rows: [] }],
          },
          {
            id: 'g2',
            sections: [{ id: 'secB', completed: false, rows: [] }],
          },
        ],
      }
      const result = transformGuidedTourForServer(input)
      expect(result.newSetupGuideDetails[0].sections[0].completed).toBe(true)
      expect(result.newSetupGuideDetails[1].sections[0].completed).toBe(false)
    })

    it('handles rows without completed property', () => {
      const input = {
        id: 1,
        setupCompletedSections: [],
        newSetupGuideDetails: [
          {
            id: 'g1',
            sections: [
              {
                id: 'sec1',
                rows: [{ id: 'r1' }],
              },
            ],
          },
        ],
      }
      const result = transformGuidedTourForServer(input)
      const row = result.newSetupGuideDetails[0].sections[0].rows[0]
      expect(row.completed).toBe(false)
    })
  })

  describe('transformGuidedTour - additional edge cases', () => {
    it('maps all fields including null values', () => {
      const result = transformGuidedTour({
        id: 5,
        setupCompleted: null,
        setupCompletedSteps: null,
        setupCompletedSections: null,
        setupCompletedGuides: null,
        newSetupGuideDetails: null,
      })
      expect(result.id).toBe(5)
      expect(result.setupCompleted).toBeNull()
      expect(result.newSetupGuideDetails).toBeNull()
    })
  })
})
