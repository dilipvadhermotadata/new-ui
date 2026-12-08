import { describe, it, expect, vi, beforeEach } from 'vitest'

// Hoisted mock so each test can swap the consent-setting response
const mockConsent = vi.hoisted(() => ({
  fn: vi.fn(),
}))

vi.mock('@modules/organization/privacy-setting-api', () => ({
  getUserConsentApi: (...args) => mockConsent.fn(...args),
}))

import { shouldShowUserConsent, isUserConsentRequired } from '../user-consent-guard'

const enabledConsent = {
  enabled: true,
  enforceConsentOnUpdate: false,
  consentPolicyLastUpdatedOn: 0,
}

describe('shouldShowUserConsent', () => {
  it('returns false when consent feature is disabled', () => {
    expect(shouldShowUserConsent({ consentAcceptedTime: 0 }, { enabled: false })).toBe(false)
  })

  it('returns false when consent setting is missing', () => {
    expect(shouldShowUserConsent({ consentAcceptedTime: 0 }, null)).toBe(false)
  })

  it('returns false when user is missing', () => {
    expect(shouldShowUserConsent(null, enabledConsent)).toBe(false)
  })

  it('returns true when the user has never accepted consent', () => {
    expect(shouldShowUserConsent({ consentAcceptedTime: 0 }, enabledConsent)).toBe(true)
    expect(shouldShowUserConsent({}, enabledConsent)).toBe(true)
  })

  it('returns true when the policy was updated after acceptance and re-consent is enforced', () => {
    expect(
      shouldShowUserConsent(
        { consentAcceptedTime: 100 },
        {
          enabled: true,
          enforceConsentOnUpdate: true,
          consentPolicyLastUpdatedOn: 200,
        }
      )
    ).toBe(true)
  })

  it('returns false when the policy was updated but re-consent is not enforced', () => {
    expect(
      shouldShowUserConsent(
        { consentAcceptedTime: 100 },
        {
          enabled: true,
          enforceConsentOnUpdate: false,
          consentPolicyLastUpdatedOn: 200,
        }
      )
    ).toBe(false)
  })

  it('returns false when acceptance is newer than the last policy update', () => {
    expect(
      shouldShowUserConsent(
        { consentAcceptedTime: 300 },
        {
          enabled: true,
          enforceConsentOnUpdate: true,
          consentPolicyLastUpdatedOn: 200,
        }
      )
    ).toBe(false)
  })
})

describe('isUserConsentRequired', () => {
  beforeEach(() => {
    mockConsent.fn.mockReset()
  })

  it('fetches the consent setting and delegates the decision', async () => {
    mockConsent.fn.mockResolvedValue(enabledConsent)
    await expect(isUserConsentRequired({ consentAcceptedTime: 0 })).resolves.toBe(true)
    expect(mockConsent.fn).toHaveBeenCalledOnce()
  })

  it('returns false for an already-accepted user', async () => {
    mockConsent.fn.mockResolvedValue(enabledConsent)
    await expect(isUserConsentRequired({ consentAcceptedTime: 100 })).resolves.toBe(false)
  })

  it('fails open (returns false) when the consent API throws', async () => {
    mockConsent.fn.mockRejectedValue(new Error('network down'))
    await expect(isUserConsentRequired({ consentAcceptedTime: 0 })).resolves.toBe(false)
  })
})
