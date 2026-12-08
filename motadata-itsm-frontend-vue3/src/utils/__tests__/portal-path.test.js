import { describe, it, expect, vi } from 'vitest'

const { mockIsLoggedIn, mockIsPortalLogin } = vi.hoisted(() => ({
  mockIsLoggedIn: vi.fn(() => true),
  mockIsPortalLogin: vi.fn(() => false),
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: mockIsLoggedIn,
  isPortalLogin: mockIsPortalLogin,
}))

import { portalPublicOrAdminPrefix } from '@utils/portal-path'

describe('portalPublicOrAdminPrefix', () => {
  it.each([
    ['requester logged in to the portal', true, true, false, '/cportal'],
    ['requester logged in, public page', true, true, true, '/cportal'],
    ['logged-out portal visitor', false, true, false, '/public'],
    ['logged-out portal visitor, public page', false, true, true, '/public'],
    ['technician', true, false, false, ''],
    ['technician on a public page', true, false, true, '/public'],
    ['technician, flag not passed', true, false, undefined, ''],
  ])('%s -> "%s"', (_who, loggedIn, portalLogin, isPublic, expected) => {
    mockIsLoggedIn.mockReturnValueOnce(loggedIn)
    mockIsPortalLogin.mockReturnValue(portalLogin)
    expect(portalPublicOrAdminPrefix(isPublic)).toBe(expected)
  })
})
