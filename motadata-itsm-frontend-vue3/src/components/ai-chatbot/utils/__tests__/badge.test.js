import { describe, it, expect, beforeEach } from 'vitest'
import { getBadgeStyle, getPriorityBadgeStyle, getStatusBadgeStyle } from '../badge'

describe('badge utils', () => {
  describe('getBadgeStyle', () => {
    it('returns an object with backgroundColor, color, and border', () => {
      const style = getBadgeStyle('--secondary-red')
      expect(style).toHaveProperty('backgroundColor')
      expect(style).toHaveProperty('color', 'var(--secondary-red)')
      expect(style).toHaveProperty('border')
    })

    it('uses color-mix for backgroundColor', () => {
      const style = getBadgeStyle('--secondary-red')
      expect(style.backgroundColor).toContain('color-mix')
      expect(style.backgroundColor).toContain('var(--secondary-red)')
      expect(style.backgroundColor).toContain('12%')
    })

    it('uses color-mix for border', () => {
      const style = getBadgeStyle('--secondary-green')
      expect(style.border).toContain('1px solid')
      expect(style.border).toContain('color-mix')
      expect(style.border).toContain('var(--secondary-green)')
      expect(style.border).toContain('20%')
    })

    it('works with --primary variable', () => {
      const style = getBadgeStyle('--primary')
      expect(style.color).toBe('var(--primary)')
    })

    it('works with --neutral-regular variable', () => {
      const style = getBadgeStyle('--neutral-regular')
      expect(style.color).toBe('var(--neutral-regular)')
    })
  })

  describe('getPriorityBadgeStyle', () => {
    it('returns style for critical priority', () => {
      const style = getPriorityBadgeStyle('Critical')
      expect(style.color).toBe('var(--secondary-red)')
    })

    it('returns style for urgent priority', () => {
      const style = getPriorityBadgeStyle('Urgent')
      expect(style.color).toBe('var(--secondary-red)')
    })

    it('returns style for high priority', () => {
      const style = getPriorityBadgeStyle('High')
      expect(style.color).toBe('var(--secondary-yellow)')
    })

    it('returns style for medium priority', () => {
      const style = getPriorityBadgeStyle('Medium')
      expect(style.color).toBe('var(--primary)')
    })

    it('returns style for low priority', () => {
      const style = getPriorityBadgeStyle('Low')
      expect(style.color).toBe('var(--primary)')
    })

    it('is case insensitive', () => {
      expect(getPriorityBadgeStyle('CRITICAL').color).toBe('var(--secondary-red)')
      expect(getPriorityBadgeStyle('critical').color).toBe('var(--secondary-red)')
      expect(getPriorityBadgeStyle('HIGH').color).toBe('var(--secondary-yellow)')
      expect(getPriorityBadgeStyle('high').color).toBe('var(--secondary-yellow)')
    })

    it('matches partial priority strings (includes check)', () => {
      // "Very High" includes "high"
      expect(getPriorityBadgeStyle('Very High').color).toBe('var(--secondary-yellow)')
    })

    it('returns default style for null', () => {
      const style = getPriorityBadgeStyle(null)
      expect(style.color).toBe('var(--primary)')
    })

    it('returns default style for undefined', () => {
      const style = getPriorityBadgeStyle(undefined)
      expect(style.color).toBe('var(--primary)')
    })

    it('returns default style for empty string', () => {
      const style = getPriorityBadgeStyle('')
      expect(style.color).toBe('var(--primary)')
    })

    it('returns default style for unknown priority', () => {
      const style = getPriorityBadgeStyle('Unknown')
      expect(style.color).toBe('var(--primary)')
    })

    it('returns a full style object with all three properties', () => {
      const style = getPriorityBadgeStyle('Critical')
      expect(Object.keys(style)).toHaveLength(3)
      expect(style).toHaveProperty('backgroundColor')
      expect(style).toHaveProperty('color')
      expect(style).toHaveProperty('border')
    })
  })

  describe('getStatusBadgeStyle', () => {
    // Ticket statuses
    it('returns style for open ticket status', () => {
      const style = getStatusBadgeStyle('Open')
      expect(style.color).toBe('var(--secondary-green)')
    })

    it('returns style for new ticket status', () => {
      const style = getStatusBadgeStyle('New')
      expect(style.color).toBe('var(--secondary-green)')
    })

    it('returns style for in progress ticket status', () => {
      const style = getStatusBadgeStyle('In Progress')
      expect(style.color).toBe('var(--secondary-yellow)')
    })

    it('returns style for pending ticket status', () => {
      const style = getStatusBadgeStyle('Pending')
      expect(style.color).toBe('var(--secondary-yellow)')
    })

    it('returns style for resolved ticket status', () => {
      const style = getStatusBadgeStyle('Resolved')
      expect(style.color).toBe('var(--neutral-regular)')
    })

    it('returns style for closed ticket status', () => {
      const style = getStatusBadgeStyle('Closed')
      expect(style.color).toBe('var(--neutral-regular)')
    })

    // Task statuses
    it('returns style for completed task status', () => {
      const style = getStatusBadgeStyle('Completed', 'task')
      expect(style.color).toBe('var(--secondary-green)')
    })

    it('returns style for done task status', () => {
      const style = getStatusBadgeStyle('Done', 'task')
      expect(style.color).toBe('var(--secondary-green)')
    })

    it('returns style for in progress task status', () => {
      const style = getStatusBadgeStyle('In Progress', 'task')
      expect(style.color).toBe('var(--secondary-yellow)')
    })

    it('returns style for not started task status', () => {
      const style = getStatusBadgeStyle('Not Started', 'task')
      expect(style.color).toBe('var(--neutral-regular)')
    })

    it('returns style for new task status', () => {
      const style = getStatusBadgeStyle('New', 'task')
      expect(style.color).toBe('var(--neutral-regular)')
    })

    // Default type is 'ticket'
    it('defaults to ticket type when no type specified', () => {
      const style = getStatusBadgeStyle('Open')
      expect(style.color).toBe('var(--secondary-green)')
    })

    // Edge cases
    it('returns default style for null', () => {
      const style = getStatusBadgeStyle(null)
      expect(style.color).toBe('var(--primary)')
    })

    it('returns default style for undefined', () => {
      const style = getStatusBadgeStyle(undefined)
      expect(style.color).toBe('var(--primary)')
    })

    it('returns default style for empty string', () => {
      const style = getStatusBadgeStyle('')
      expect(style.color).toBe('var(--primary)')
    })

    it('returns default style for unknown status', () => {
      const style = getStatusBadgeStyle('Custom Status')
      expect(style.color).toBe('var(--primary)')
    })

    it('returns default style for unknown task status', () => {
      const style = getStatusBadgeStyle('Custom', 'task')
      expect(style.color).toBe('var(--primary)')
    })

    it('is case insensitive', () => {
      expect(getStatusBadgeStyle('OPEN').color).toBe('var(--secondary-green)')
      expect(getStatusBadgeStyle('open').color).toBe('var(--secondary-green)')
      expect(getStatusBadgeStyle('CLOSED').color).toBe('var(--neutral-regular)')
    })

    it('matches partial status strings (includes check)', () => {
      // "Currently In Progress" includes "progress"
      expect(getStatusBadgeStyle('Currently In Progress').color).toBe('var(--secondary-yellow)')
    })

    it('returns a full style object with all three properties', () => {
      const style = getStatusBadgeStyle('Open')
      expect(Object.keys(style)).toHaveLength(3)
      expect(style).toHaveProperty('backgroundColor')
      expect(style).toHaveProperty('color')
      expect(style).toHaveProperty('border')
    })

    it('returns style for completed task status (no task type - defaults to ticket)', () => {
      // "completed" is not in ticket map, so falls back to default
      const style = getStatusBadgeStyle('Completed')
      expect(style.color).toBe('var(--primary)')
    })

    it('task status done maps to secondary-green', () => {
      const style = getStatusBadgeStyle('Done', 'task')
      expect(style.color).toBe('var(--secondary-green)')
    })

    it('not started task maps to neutral-regular', () => {
      const style = getStatusBadgeStyle('Not Started', 'task')
      expect(style.color).toBe('var(--neutral-regular)')
    })
  })
})
