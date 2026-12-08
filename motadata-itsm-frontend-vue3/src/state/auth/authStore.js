import { defineStore } from 'pinia'
import { getEncryptedPassword, getDecryptedPassword } from '@utils/password'
import {
  getClientIdApi,
  logoutApi,
  getUserApi,
  loginApi,
  getUserProfileApi,
  updateUserProfileApi,
  changePasswordApi,
} from './api.js'
import {
  forgotPasswordApi,
  registerTenantApi,
  registerApi,
  validatePasswordResetTokenApi,
  getEmailTwoFactorAuthApi,
  validateTwoFactorAuthApi,
  changePasswordForRequesteApi,
  googleSSOLoginApi,
  getEnrollMfaApi,
} from '@modules/auth/auth-api.js'
import ApiClient from '@api'
import moment from 'moment'
import dispatchActionForAllModules from '@utils/dispatch-action-for-all-modules'
import { updateApplicationLocale, setLanguageAttribute } from '@src/i18n'
import i18n from '@src/i18n'
import { LANGUAGE_MAP } from '@utils/language-map'
import { getRoleNamesApi } from '@modules/roles/roles-api'
import { generateFingerprint } from '@utils/fingerprint'
import { useRecentSearchMethods } from '@/state/recent-search/helpers'
import { clearAppRoute } from '@/composables/useLastAppRoute'
import { clearFrequentlyUsed } from '@modules/admin/use-frequently-used-modules'

// Legacy helper functions (for backward compatibility and migration)
function getSavedState(key) {
  const item = window.localStorage.getItem(key)
  if (item) {
    try {
      const decrypted = getDecryptedPassword(item)
      const parsed = JSON.parse(decrypted)
      return parsed
    } catch (error) {
      return null
    }
  }
  return null
}

function saveState(key, state) {
  try {
    // Handle null values by removing the item from localStorage
    if (state === null || state === undefined) {
      window.localStorage.removeItem(key)
      return
    }

    const encrypted = getEncryptedPassword(JSON.stringify(state))
    window.localStorage.setItem(key, encrypted)
  } catch (error) {
    // Don't throw - this shouldn't block the application
  }
}

// Consolidated auth blob helpers (like Vue 2)
export function getAuthBlobKey() {
  return getEncryptedPassword('auth.blob')
}

function readAuthBlob() {
  const encKey = getAuthBlobKey()
  const cipher = window.localStorage.getItem(encKey)
  if (!cipher) return null
  try {
    const json = getDecryptedPassword(cipher)
    return JSON.parse(json)
  } catch (e) {
    return null
  }
}

function writeAuthBlob(blob) {
  const encKey = getAuthBlobKey()
  const json = JSON.stringify(blob || {})
  window.localStorage.setItem(encKey, getEncryptedPassword(json))
}

function persistAuthBlob(partial) {
  const current = readAuthBlob() || {}
  const next = { ...current, ...partial }
  writeAuthBlob(next)
}

function removeAuthBlob() {
  const encKey = getAuthBlobKey()
  window.localStorage.removeItem(encKey)
}

function getAuthBlob() {
  return readAuthBlob()
}

function migrateLegacyAuthIntoBlob() {
  const existing = readAuthBlob() || {}
  const legacy = {
    user: getSavedState('auth.user') || existing.user,
    token: getSavedState('auth.token') || existing.token,
    loginType: getSavedState('auth.loginType') || existing.loginType,
    twoFactorAuthToken: getSavedState('auth.twoFactorAuthToken') || existing.twoFactorAuthToken,
    publicToken: getSavedState('publicToken') || existing.publicToken,
  }
  // If any legacy field exists and blob not yet set, write blob
  const shouldWrite =
    legacy.user ||
    legacy.token ||
    legacy.loginType ||
    legacy.twoFactorAuthToken ||
    legacy.publicToken
  if (shouldWrite) {
    writeAuthBlob({ ...existing, ...legacy })
    // Clean up legacy localStorage keys after successful migration
    removeLegacyAuthKeys()
  }
}

function removeLegacyAuthKeys() {
  try {
    const legacyKeys = [
      'auth.user',
      'auth.token',
      'auth.loginType',
      'auth.twoFactorAuthToken',
      'publicToken',
    ]
    legacyKeys.forEach((key) => {
      window.localStorage.removeItem(key)
    })
  } catch (e) {
    // Silently fail if cleanup errors occur
  }
}

// Fingerprint helpers (separate encrypted key, like Vue 2)
function getEncryptedFingerprint() {
  try {
    const encKey = getEncryptedPassword('auth.fingerprint')
    const cipher = window.localStorage.getItem(encKey)
    if (!cipher) return ''
    return getDecryptedPassword(cipher)
  } catch (e) {
    return ''
  }
}

function setEncryptedFingerprint(value) {
  try {
    const encKey = getEncryptedPassword('auth.fingerprint')
    window.localStorage.setItem(encKey, getEncryptedPassword(value))
  } catch (e) {
    // Silently fail
  }
}

function removeEncryptedFingerprint() {
  try {
    const encKey = getEncryptedPassword('auth.fingerprint')
    window.localStorage.removeItem(encKey)
  } catch (e) {
    // Silently fail
  }
}

function setDefaultAuthHeaders(state) {
  if (state.token && state.token.access_token) {
    ApiClient.setHeaders({
      Authorization: `Bearer ${state.token.access_token}`,
    })
  } else {
    ApiClient.removeHeader('Authorization')
  }
}

function setDefaultPublicAuthHeaders(state) {
  if (state.publicToken && state.publicToken.access_token) {
    ApiClient.setHeaders({
      Authorization: `Bearer ${state.publicToken.access_token}`,
    })
  }
}

export const useAuthStore = defineStore('auth', {
  state: () => {
    // Migrate legacy auth data to blob format (like Vue 2)
    migrateLegacyAuthIntoBlob()

    // Read from blob first, then fallback to legacy keys (like Vue 2)
    const initial = getAuthBlob() || {}
    const savedSamlRequest = getSavedState('auth.samlRequest')

    return {
      user: initial.user || getSavedState('auth.user'),
      token: initial.token || getSavedState('auth.token'),
      loginType: initial.loginType || getSavedState('auth.loginType') || 'support-portal',
      twoFactorAuthToken:
        initial.twoFactorAuthToken !== undefined
          ? initial.twoFactorAuthToken
          : getSavedState('auth.twoFactorAuthToken') || null,
      publicToken: initial.publicToken || getSavedState('publicToken'),
      clientId: getSavedState('auth.clientId'), // Store original client ID for login API
      samlRequest: savedSamlRequest,
      isAuthenticated: false,
    }
  },

  getters: {
    // Whether the user is currently logged in
    loggedIn: (state) => !!state.user,

    // Token getters
    accessToken: (state) => state.token?.access_token,
    publicAccessToken: (state) => state.publicToken?.access_token,
    refreshToken: (state) => state.token?.refresh_token,

    // Login type getters
    isPortalLogin: (state) => {
      const loginType = state.loginType || 'support-portal'
      return loginType === 'support-portal'
    },
    isTechnicianLogin: (state) => {
      const loginType = state.loginType || 'support-portal'
      return loginType === 'technician-portal' || loginType === 'technician'
    },

    // User type getters
    isCxoUser: (state) => !!(state.user && state.user.cxoUser),
    isAdmin: (state) => state.user?.userType === 'admin',
    isTechnician: (state) => state.user?.userType === 'technician',
    isRequester: (state) => state.user?.userType === 'requester',

    // Language getters
    userLanguage: (state) => state.user?.userLanguage || 'en',
    isRtl: (state) => {
      if (state.user) {
        const lang = LANGUAGE_MAP[state.user.userLanguage]
        return ['ar'].indexOf(lang) >= 0
      }
      return false
    },

    // Session getters
    tokenExpired: (state) => {
      if (!state.token?.expires_at) return true
      return state.token.expires_at <= moment().unix()
    },
    sessionValid: (state) => {
      return state.user && state.token && !state.tokenExpired
    },
  },

  actions: {
    // Initialize auth store (like Vue 2)
    async init() {
      // Ensure auth header is set immediately to avoid early 401s on boot
      setDefaultAuthHeaders(this.$state)

      try {
        // Migrate legacy auth data to blob format
        migrateLegacyAuthIntoBlob()

        // Migrate fingerprint from blob to separate encrypted key if present
        try {
          const blobForFp = readAuthBlob() || {}
          if (blobForFp && blobForFp.fingerprint) {
            setEncryptedFingerprint(blobForFp.fingerprint)
            const { fingerprint, ...rest } = blobForFp
            writeAuthBlob(rest)
          }
        } catch (e) {
          // Silently fail
        }

        // Validate fingerprint (like Vue 2) - security check
        const currentFingerprint = await generateFingerprint()
        const storedFingerprint = getEncryptedFingerprint()
        if (storedFingerprint && storedFingerprint !== currentFingerprint) {
          // Fingerprint changed - logout for security (like Vue 2)
          await this.logout()
          setEncryptedFingerprint(currentFingerprint)
        } else if (!storedFingerprint) {
          // No stored fingerprint - store current one
          setEncryptedFingerprint(currentFingerprint)
        }
      } catch (e) {
        // If fingerprint validation fails, logout (like Vue 2)
        await this.logout()
      }

      // Ensure loginType is set properly
      if (!this.loginType) {
        this.loginType = 'support-portal'
      }

      this.validate()
    },

    // Fingerprint authentication for public APIs (like Vue 2)
    async fingerprint(fingerprint) {
      try {
        const response = await getClientIdApi(fingerprint)

        const clientId = getDecryptedPassword(response.clientId)
        const [username, password] = atob(clientId).split(':')

        const token = await loginApi(
          username,
          password,
          {
            grant_type: 'client_credentials',
          },
          {
            Authorization: `Basic ${clientId}`,
          }
        )

        this.setClientId(token)

        // Store fingerprint (like Vue 2)
        try {
          setEncryptedFingerprint(fingerprint)
        } catch (e) {
          // Silently fail
        }

        return token
      } catch (error) {
        throw error
      }
    },

    // Login with username/password (like Vue 2)
    async login({ username, password, loginType } = {}) {
      try {
        const { loggedIn } = this
        if (loggedIn) return this.validate()

        const token = await loginApi(username, password) // loginApi will encrypt password
        this.setToken(token)
        this.setLoginType(loginType)

        if (token.uarToken) {
          return {
            resetToken: token.uarToken,
          }
        } else {
          const user = await getUserApi()

          this.setUser(user)
          return user
        }
      } catch (error) {
        if (error.response?.status === 401) {
          this.setUser(null)
          this.setToken(null)
        } else {
        }
        return null
      }
    },

    setUser(user) {
      this.user = user
      this.isAuthenticated = !!user
      // Persist to blob (like Vue 2)
      persistAuthBlob({ user })
    },

    setToken(token) {
      this.token = token
      // Persist to blob (like Vue 2)
      persistAuthBlob({ token })
      setDefaultAuthHeaders(this.$state)
    },

    setClientId(token) {
      this.publicToken = token
      // Persist to blob (like Vue 2)
      persistAuthBlob({ publicToken: token })
      setDefaultPublicAuthHeaders(this.$state)
    },

    setLoginType(type) {
      // Use $patch to avoid proxy issues
      this.$patch({ loginType: type })
      // Persist to blob (like Vue 2)
      persistAuthBlob({ loginType: type })
    },

    setTwoFactorAuthToken(token) {
      // Use $patch for more reliable state updates with Pinia
      this.$patch((state) => {
        state.twoFactorAuthToken = token
      })
      // Persist to blob (like Vue 2)
      persistAuthBlob({ twoFactorAuthToken: token })
    },

    setSamlRequest(samlRequest) {
      this.samlRequest = samlRequest
      saveState('auth.samlRequest', samlRequest)
    },

    // Change login type (like Vue 2)
    changeLoginType(type) {
      this.setLoginType(type)
    },

    // Get user (like Vue 2)
    async getUser(params = { pageReload: false }) {
      try {
        const user = await getUserApi()
        this.setUser(user)

        const lang = LANGUAGE_MAP[user.userLanguage]
        setLanguageAttribute(lang)

        // Always load translations when language changes (fixes login language issue)
        if (i18n.global.locale.value !== lang) {
          moment.locale(lang)
          // Load translations before proceeding
          await updateApplicationLocale(lang)

          // Only reload page if explicitly requested
          if (params.pageReload) {
            window.location.reload()
          }
        }

        if (user.cxoUser === true) {
          try {
            const roleNames = await getRoleNamesApi(user.roles)
            const userWithRoles = { ...user, roleNames }
            this.setUser(userWithRoles)
            return userWithRoles
          } catch (e) {}
        }

        return user
      } catch (error) {
        return error
      }
    },

    // Refresh user (alias for getUser, like Vue 2)
    async refreshUser(params) {
      return this.getUser(params)
    },

    // Test method to verify auth headers are working
    testAuthHeaders() {
      const { token } = this
      if (token?.access_token) {
        // Test if ApiClient has the header set
        try {
        } catch (error) {}
      } else {
      }
    },

    logout() {
      // Call logout API but don't wait for it (like Vue 2)
      logoutApi().catch(() => {
        // Logout API failed, but continue with local cleanup
      })

      // Reset state
      this.user = null
      this.token = null
      this.publicToken = null
      this.twoFactorAuthToken = null
      this.samlRequest = null
      this.clientId = null
      this.setLoginType('support-portal')

      // Clear blob and fingerprint (like Vue 2)
      try {
        removeAuthBlob()
        removeEncryptedFingerprint()
      } catch (e) {
        // Silently fail
      }

      // Clear legacy localStorage keys (for backward compatibility)
      localStorage.removeItem('auth.user')
      localStorage.removeItem('auth.token')
      localStorage.removeItem('auth.twoFactorAuthToken')
      localStorage.removeItem('auth.loginType')
      localStorage.removeItem('auth.clientId')
      localStorage.removeItem('publicToken')
      localStorage.removeItem('auth.samlRequest')

      // Per-user admin trails are browser-local, so drop them here — otherwise the
      // next user to log in on this machine inherits the previous one's history.
      useRecentSearchMethods().clearRecentSearches()
      clearFrequentlyUsed()
      clearAppRoute()

      // Remove auth headers
      ApiClient.removeHeader('Authorization')

      // Dispatch destroy action to all modules (like Vue 2)
      dispatchActionForAllModules('destroy', { exclude: ['auth', 'ssoConfig'] })
    },

    // Validate current user session (like Vue 2)
    async validate() {
      const { user, publicToken, token } = this

      if (!user) {
        if (publicToken?.access_token) {
          setDefaultPublicAuthHeaders(this.$state)
        }
        return null
      }

      // Check if token is still valid
      if (user && token?.expires_at > moment().unix()) {
        return user
      }

      // Token expired, logout (like Vue 2)
      this.logout()
      return null
    },

    // Register tenant (like Vue 2)
    async registerTenant(data) {
      try {
        const response = await registerTenantApi(data)
        return response
      } catch (error) {
        throw error
      }
    },

    // Register user/requester (like Vue 2)
    async register(data, additionalParams = {}) {
      try {
        const response = await registerApi(data, additionalParams)
        return response
      } catch (error) {
        throw error
      }
    },

    // Forgot password (like Vue 2)
    async forgotPassword(email, additionalParams = {}) {
      try {
        const response = await forgotPasswordApi(email, additionalParams)
        return response
      } catch (error) {
        throw error
      }
    },

    // Additional auth actions for complete functionality
    async validatePasswordResetToken(token) {
      try {
        const response = await validatePasswordResetTokenApi(token)
        return response
      } catch (error) {
        throw error
      }
    },

    async changePasswordWithToken(data, token) {
      try {
        const response = await changePasswordForRequesteApi(data, token)
        return response
      } catch (error) {
        throw error
      }
    },

    async getUserProfile() {
      try {
        const profile = await getUserProfileApi()
        return profile
      } catch (error) {
        throw error
      }
    },

    async updateUserProfile(data) {
      try {
        const response = await updateUserProfileApi(data)
        return response
      } catch (error) {
        throw error
      }
    },

    async changePassword(data) {
      try {
        const response = await changePasswordApi(data)
        return response
      } catch (error) {
        throw error
      }
    },

    // Two-factor authentication actions
    async getEmailTwoFactorAuth(token, notify = false) {
      try {
        const response = await getEmailTwoFactorAuthApi(token, notify)
        return response
      } catch (error) {
        throw error
      }
    },

    async validateTwoFactorAuth(token, code) {
      try {
        const response = await validateTwoFactorAuthApi(token, code)
        return response
      } catch (error) {
        throw error
      }
    },

    // SSO actions
    async googleSSOLogin(token, provider = 'google') {
      try {
        const response = await googleSSOLoginApi(token, provider)
        if (response.access_token) {
          this.setToken(response)
          const user = await this.getUser()
          return user
        }
        return response
      } catch (error) {
        throw error
      }
    },

    // Multi-factor authentication actions
    async enrollMFA(token) {
      try {
        const response = await getEnrollMfaApi(token)
        return response
      } catch (error) {
        throw error
      }
    },

    // Clear specific auth data
    clearTwoFactorAuthToken() {
      this.twoFactorAuthToken = null
      localStorage.removeItem('auth.twoFactorAuthToken')
    },

    clearSamlRequest() {
      this.samlRequest = null
      localStorage.removeItem('auth.samlRequest')
    },

    // Check if user has specific permission
    hasPermission(permission) {
      if (!this.user || !this.user.permissions) {
        return false
      }
      return this.user.permissions.includes(permission)
    },

    // Check if user has specific role
    hasRole(role) {
      if (!this.user || !this.user.roles) {
        return false
      }
      return this.user.roles.includes(role)
    },
  },
})
