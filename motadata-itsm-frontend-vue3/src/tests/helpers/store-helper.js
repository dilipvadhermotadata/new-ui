import { createPinia, setActivePinia } from 'pinia'

/**
 * Creates a fresh Pinia instance and sets it as active.
 * Returns the pinia instance so it can be passed to mount().
 */
export function createTestPinia() {
  const pinia = createPinia()
  setActivePinia(pinia)
  return pinia
}

/**
 * Creates a mock auth store state for testing authenticated scenarios.
 */
export function createMockAuthState(overrides = {}) {
  return {
    user: {
      id: 1,
      name: 'Test User',
      email: 'test@example.com',
      userType: 'technician',
      userLanguage: 'en',
      timezone: 'UTC',
      permissions: [],
      roles: [],
      cxoUser: false,
      ...overrides.user,
    },
    token: {
      access_token: 'mock-access-token',
      refresh_token: 'mock-refresh-token',
      expires_at: Math.floor(Date.now() / 1000) + 3600,
      ...overrides.token,
    },
    loginType: overrides.loginType || 'technician-portal',
    isAuthenticated: true,
    publicToken: null,
    twoFactorAuthToken: null,
    samlRequest: null,
    clientId: null,
    ...overrides,
  }
}
