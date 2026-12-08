import { describe, it, expect } from 'vitest'
import {
  transformProductWizard,
  transformProductWizardForServer,
  transformTechnicianInviteForServer,
  transformTechnicianInvite,
} from '../serviceops-setup'

describe('serviceops-setup', () => {
  describe('transformProductWizard', () => {
    it('returns default state when called with no args', () => {
      const result = transformProductWizard()
      expect(result).toEqual({
        'step-1-welcome': { status: 'pending' },
        'step-2-branding': { status: 'pending' },
        'step-3-email': { status: 'pending' },
        'step-4-technician-invites': {
          status: 'pending',
          technician_invites: [],
        },
      })
    })

    it('returns default state for empty object', () => {
      const result = transformProductWizard({})
      expect(result['step-1-welcome']).toEqual({ status: 'pending' })
      expect(result['step-4-technician-invites'].technician_invites).toEqual([])
    })

    it('merges provided wizard step data with defaults', () => {
      const input = {
        'step-1-welcome': { status: 'completed', extra: 'data' },
      }
      const result = transformProductWizard(input)
      expect(result['step-1-welcome']).toEqual({
        status: 'completed',
        extra: 'data',
      })
      // Other steps remain default
      expect(result['step-2-branding']).toEqual({ status: 'pending' })
    })

    it('preserves technician_invites array from input', () => {
      const input = {
        'step-4-technician-invites': {
          status: 'completed',
          technician_invites: [{ email: 'a@test.com' }],
        },
      }
      const result = transformProductWizard(input)
      expect(result['step-4-technician-invites'].technician_invites).toEqual([
        { email: 'a@test.com' },
      ])
    })

    it('defaults technician_invites to empty array if not an array', () => {
      const input = {
        'step-4-technician-invites': {
          status: 'completed',
          technician_invites: 'invalid',
        },
      }
      const result = transformProductWizard(input)
      expect(result['step-4-technician-invites'].technician_invites).toEqual([])
    })

    it('ignores non-object step values', () => {
      const input = {
        'step-1-welcome': 'not-an-object',
      }
      const result = transformProductWizard(input)
      expect(result['step-1-welcome']).toEqual({ status: 'pending' })
    })
  })

  describe('transformProductWizardForServer', () => {
    it('returns the wizard as-is', () => {
      const input = { key: 'value' }
      expect(transformProductWizardForServer(input)).toEqual({ key: 'value' })
    })

    it('returns empty object for undefined', () => {
      expect(transformProductWizardForServer()).toEqual({})
    })
  })

  describe('transformTechnicianInviteForServer', () => {
    it('returns the invite as-is', () => {
      const input = { email: 'test@test.com' }
      expect(transformTechnicianInviteForServer(input)).toEqual({
        email: 'test@test.com',
      })
    })

    it('returns empty object for undefined', () => {
      expect(transformTechnicianInviteForServer()).toEqual({})
    })
  })

  describe('transformTechnicianInvite', () => {
    it('returns the invite as-is', () => {
      const input = { email: 'test@test.com' }
      expect(transformTechnicianInvite(input)).toEqual({
        email: 'test@test.com',
      })
    })

    it('returns empty object for undefined', () => {
      expect(transformTechnicianInvite()).toEqual({})
    })
  })
})
