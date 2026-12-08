import { storeToRefs } from 'pinia'
import { useAuthStore } from './authStore'

export function useAuthComputed() {
  const store = useAuthStore()
  const {
    // State refs
    user,
    token,
    publicToken,
    loginType,
    twoFactorAuthToken,
    samlRequest,
    clientId,
    isAuthenticated,

    // Getter refs
    loggedIn,
    accessToken,
    publicAccessToken,
    refreshToken,
    isPortalLogin,
    isTechnicianLogin,
    isCxoUser,
    isAdmin,
    isTechnician,
    isRequester,
    userLanguage,
    isRtl,
    tokenExpired,
    sessionValid,
  } = storeToRefs(store)

  return {
    // State
    user,
    token,
    publicToken,
    loginType,
    twoFactorAuthToken,
    samlRequest,
    clientId,
    isAuthenticated,

    // Getters
    loggedIn,
    accessToken,
    publicAccessToken,
    refreshToken,
    isPortalLogin,
    isTechnicianLogin,
    isCxoUser,
    isAdmin,
    isTechnician,
    isRequester,
    userLanguage,
    isRtl,
    tokenExpired,
    sessionValid,
  }
}

export function useAuthMethods() {
  const store = useAuthStore()

  return {
    // Core authentication
    init: store.init.bind(store),
    login: store.login.bind(store),
    logout: store.logout.bind(store),
    validate: store.validate.bind(store),
    fingerprint: store.fingerprint.bind(store),

    // User management
    getUser: store.getUser.bind(store),
    refreshUser: store.refreshUser.bind(store),
    setUser: store.setUser.bind(store),

    // Token management
    setToken: store.setToken.bind(store),
    setClientId: store.setClientId.bind(store),

    // Login type management
    setLoginType: store.setLoginType.bind(store),
    changeLoginType: store.changeLoginType.bind(store),

    // Two-factor authentication
    setTwoFactorAuthToken: store.setTwoFactorAuthToken.bind(store),
    clearTwoFactorAuthToken: store.clearTwoFactorAuthToken.bind(store),
    getEmailTwoFactorAuth: store.getEmailTwoFactorAuth.bind(store),
    validateTwoFactorAuth: store.validateTwoFactorAuth.bind(store),

    // SAML
    setSamlRequest: store.setSamlRequest.bind(store),
    clearSamlRequest: store.clearSamlRequest.bind(store),

    // Registration
    register: store.register.bind(store),
    registerTenant: store.registerTenant.bind(store),

    // Password management
    forgotPassword: store.forgotPassword.bind(store),
    changePassword: store.changePassword.bind(store),
    changePasswordWithToken: store.changePasswordWithToken.bind(store),
    validatePasswordResetToken: store.validatePasswordResetToken.bind(store),

    // Profile management
    getUserProfile: store.getUserProfile.bind(store),
    updateUserProfile: store.updateUserProfile.bind(store),

    // SSO
    googleSSOLogin: store.googleSSOLogin.bind(store),

    // MFA
    enrollMFA: store.enrollMFA.bind(store),

    // Permission/Role checks
    hasPermission: store.hasPermission.bind(store),
    hasRole: store.hasRole.bind(store),

    // Testing
    testAuthHeaders: store.testAuthHeaders.bind(store),
  }
}

// Legacy helpers for backward compatibility
export function useAuth() {
  return {
    ...useAuthComputed(),
    ...useAuthMethods(),
  }
}
