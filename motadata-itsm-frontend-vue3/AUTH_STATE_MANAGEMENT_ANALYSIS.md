# Auth State Management System Analysis

## Document Purpose
This document provides a comprehensive analysis of the authentication state management system, based on Vue 2 patterns and architectural requirements for the Motadata ITSM Frontend project.

## 1. Vue 2 Authentication State Pattern

### 1.1 Traditional Vuex Module Structure
In Vue 2, authentication typically follows this structure:

```javascript
// store/modules/auth.js
const state = {
  user: null,
  token: null,
  publicToken: null,
  loginType: 'support-portal',
  twoFactorAuthToken: null,
  samlRequest: null,
  clientId: null,
  isAuthenticated: false
}

const getters = {
  loggedIn: state => !!state.user,
  accessToken: state => state.token?.access_token,
  publicAccessToken: state => state.publicToken?.access_token,
  isPortalLogin: state => state.loginType === 'support-portal',
  isCxoUser: state => !!(state.user && state.user.cxoUser),
  isRtl: state => {
    if (state.user) {
      const lang = LANGUAGE_MAP[state.user.userLanguage]
      return ['ar'].indexOf(lang) >= 0
    }
    return false
  }
}

const mutations = {
  SET_USER(state, user) {
    state.user = user
    state.isAuthenticated = !!user
  },
  SET_TOKEN(state, token) {
    state.token = token
  },
  SET_PUBLIC_TOKEN(state, token) {
    state.publicToken = token
  },
  SET_LOGIN_TYPE(state, type) {
    state.loginType = type
  },
  SET_TWO_FACTOR_AUTH_TOKEN(state, token) {
    state.twoFactorAuthToken = token
  },
  SET_SAML_REQUEST(state, request) {
    state.samlRequest = request
  },
  SET_CLIENT_ID(state, clientId) {
    state.clientId = clientId
  },
  CLEAR_AUTH(state) {
    state.user = null
    state.token = null
    state.isAuthenticated = false
    state.twoFactorAuthToken = null
  }
}

const actions = {
  init({ commit, dispatch }) {
    const savedUser = getSavedState('auth.user')
    const savedToken = getSavedState('auth.token')
    
    if (savedUser && savedToken) {
      commit('SET_USER', savedUser)
      commit('SET_TOKEN', savedToken)
      setDefaultAuthHeaders(savedToken)
      dispatch('validate')
    }
  },
  
  async login({ commit, dispatch }, { username, password, loginType }) {
    try {
      const token = await loginApi(username, password)
      commit('SET_TOKEN', token)
      commit('SET_LOGIN_TYPE', loginType)
      
      if (token.uarToken) {
        return { resetToken: token.uarToken }
      }
      
      const user = await getUserApi()
      commit('SET_USER', user)
      saveState('auth.user', user)
      saveState('auth.token', token)
      
      return user
    } catch (error) {
      commit('CLEAR_AUTH')
      throw error
    }
  },
  
  async logout({ commit, dispatch }) {
    try {
      await logoutApi()
    } catch (error) {
      console.error('Logout API failed:', error)
    }
    
    commit('CLEAR_AUTH')
    clearLocalStorage()
    removeAuthHeaders()
    
    // Dispatch cleanup to all modules
    dispatchActionForAllModules('destroy')
  },
  
  async validate({ state, commit, dispatch }) {
    if (!state.user || !state.token) {
      return null
    }
    
    if (tokenExpired(state.token)) {
      await dispatch('logout')
      return null
    }
    
    return state.user
  }
}
```

## 2. Vue 3 Migration Requirements

### 2.1 Pinia Store Structure
The Vue 3 implementation should migrate from Vuex to Pinia:

```javascript
// state/auth/authStore.js
import { defineStore } from 'pinia'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    // Same state properties as Vue 2
  }),
  
  getters: {
    // Same getters as Vue 2
  },
  
  actions: {
    // Same actions as Vue 2, but no commit/dispatch
    // Direct state modification instead
  }
})
```

### 2.2 Key Architectural Components

#### Authentication Flow Components
1. **Login Component** (`/modules/auth/views/Login.vue`)
   - Handle multiple login types (support-portal, technician)
   - Support SSO, SAML, OAuth flows
   - Two-factor authentication
   - Multi-factor authentication

2. **Registration Components**
   - Tenant registration (`register-tenant.vue`)
   - User/requester registration (`signup.vue`)
   - Custom signup flows

3. **Password Management**
   - Forgot password flow
   - Reset password with token validation
   - Change password for authenticated users
   - One-time password change for requesters

4. **Security Features**
   - Two-factor authentication (`TwoFactorAuthLogin.vue`)
   - Multi-factor authentication enrollment (`MultiFactorAuthEnroll.vue`)
   - Recovery codes (`MultiFactorAuthRecovery.vue`)
   - Security questions

## 3. State Management Patterns

### 3.1 State Persistence
```javascript
// Encrypted localStorage persistence
function getSavedState(key) {
  const item = window.localStorage.getItem(key)
  if (item) {
    try {
      const decrypted = getDecryptedPassword(item)
      return JSON.parse(decrypted)
    } catch (error) {
      return null
    }
  }
  return null
}

function saveState(key, state) {
  if (state === null || state === undefined) {
    window.localStorage.removeItem(key)
    return
  }
  const encrypted = getEncryptedPassword(JSON.stringify(state))
  window.localStorage.setItem(key, encrypted)
}
```

### 3.2 API Headers Management
```javascript
function setDefaultAuthHeaders(token) {
  if (token?.access_token) {
    ApiClient.setHeaders({
      Authorization: `Bearer ${token.access_token}`
    })
  } else {
    ApiClient.removeHeader('Authorization')
  }
}

function setDefaultPublicAuthHeaders(publicToken) {
  if (publicToken?.access_token) {
    ApiClient.setHeaders({
      Authorization: `Bearer ${publicToken.access_token}`
    })
  }
}
```

## 4. Authentication API Layer

### 4.1 Core API Functions
```javascript
// state/auth/api.js
export const authApi = {
  // OAuth token endpoint
  login(username, password, additionalParams = {}) {
    return api.post('/oauth/token', {
      username,
      password,
      grant_type: 'password',
      ...additionalParams
    })
  },
  
  // User logout
  logout() {
    return api.post('/user/logout')
  },
  
  // Get current user
  getUser() {
    const endpoint = isPortalLogin() ? '/requester/me' : '/technician/me'
    return api.get(endpoint).then(transformUser)
  },
  
  // Public session registration for fingerprinting
  registerSession(fingerprint) {
    return api.post('/public/session/register', {
      fingerPrint: getEncryptedPassword(fingerprint)
    })
  },
  
  // Profile management
  getUserProfile() {
    return api.get('/user/profile')
  },
  
  updateUserProfile(data) {
    return api.patch('/user/profile', data)
  },
  
  changePassword(currentPassword, newPassword) {
    return api.post('/user/changepassword/', {
      currentPassword,
      password: newPassword
    })
  }
}
```

### 4.2 Module-Specific Auth APIs
```javascript
// modules/auth/auth-api.js
export const moduleAuthApi = {
  // Public registration
  registerTenant(data) {
    return api.post('/public/register', transformRegisterData(data))
  },
  
  registerRequester(data, captchaInfo = {}) {
    return api.post('/public/requester', {
      ...data,
      captchaInfo
    })
  },
  
  // Password reset flow
  forgotPassword(email, captchaInfo = {}) {
    return api.post('/public/user/resetPassword', {
      email,
      captchaInfo
    })
  },
  
  changePasswordWithToken(data, token) {
    return api.post('/public/user/changePassword', data, {
      params: { uarToken: token }
    })
  },
  
  validatePasswordResetToken(token) {
    return api.get('/public/validateToken', {
      params: { uarToken: token }
    })
  },
  
  // Two-factor authentication
  getEmailTwoFactorAuth(token) {
    return api.get(`/email/2fa?mid=${token}`)
  },
  
  validateTwoFactorAuth(token, code) {
    return api.get(`/validate/2fa?validationcode=${code}&mid=${token}`)
  },
  
  // SSO
  googleSSOLogin(token, provider = 'google') {
    return api.post(`public/sso/${provider}/login`, { token })
  },
  
  // Multi-factor authentication
  enrollMFA(token) {
    return api.get(`/mfa/enrollment?mid=${token}`)
  },
  
  verifyMFA(token, code) {
    return api.post(`/mfa/verify`, { token, code })
  }
}
```

## 5. Helper Functions

### 5.1 Composables for Vue 3
```javascript
// state/auth/helpers.js
import { storeToRefs } from 'pinia'
import { useAuthStore } from './authStore'

export function useAuthComputed() {
  const store = useAuthStore()
  const {
    user,
    loggedIn,
    accessToken,
    publicAccessToken,
    isPortalLogin,
    isCxoUser,
    loginType,
    twoFactorAuthToken,
    samlRequest
  } = storeToRefs(store)

  return {
    user,
    loggedIn,
    accessToken,
    publicAccessToken,
    isPortalLogin,
    isCxoUser,
    loginType,
    twoFactorAuthToken,
    samlRequest
  }
}

export function useAuthMethods() {
  const store = useAuthStore()

  return {
    login: store.login,
    logout: store.logout,
    validate: store.validate,
    setUser: store.setUser,
    fingerprint: store.fingerprint,
    setToken: store.setToken,
    setClientId: store.setClientId,
    setLoginType: store.setLoginType,
    setTwoFactorAuthToken: store.setTwoFactorAuthToken,
    setSamlRequest: store.setSamlRequest,
    changeLoginType: store.changeLoginType
  }
}
```

## 6. Authentication Flows

### 6.1 Standard Login Flow
```mermaid
graph TD
    A[Login Form] --> B{Validate Credentials}
    B -->|Valid| C[Get OAuth Token]
    C --> D{UAR Token Present?}
    D -->|Yes| E[Password Reset Required]
    D -->|No| F[Get User Data]
    F --> G[Set User & Token in Store]
    G --> H[Update API Headers]
    H --> I[Save to LocalStorage]
    I --> J[Navigate to Dashboard]
    B -->|Invalid| K[Show Error]
```

### 6.2 Two-Factor Authentication Flow
```mermaid
graph TD
    A[Initial Login] --> B[Receive 2FA Token]
    B --> C[Redirect to 2FA Page]
    C --> D[Send Email with Code]
    D --> E[User Enters Code]
    E --> F{Validate Code}
    F -->|Valid| G[Complete Login]
    F -->|Invalid| H[Show Error]
    G --> I[Get User Data]
    I --> J[Set Auth State]
```

### 6.3 SSO/SAML Flow
```mermaid
graph TD
    A[SSO Login Button] --> B[Redirect to IdP]
    B --> C[User Authenticates with IdP]
    C --> D[IdP Returns Token]
    D --> E[Validate Token with Backend]
    E --> F{Token Valid?}
    F -->|Yes| G[Get/Create User]
    G --> H[Set Auth State]
    F -->|No| I[Show Error]
```

## 7. Security Considerations

### 7.1 Token Management
- **Access Token Expiry**: Handled with expires_at timestamp
- **Refresh Token**: Not currently implemented (consider for future)
- **Token Storage**: Encrypted in localStorage
- **Token Transmission**: Bearer token in Authorization header

### 7.2 Session Security
- **Fingerprinting**: Browser fingerprint for public API access
- **Client Credentials**: OAuth2 client credentials flow for public APIs
- **Session Validation**: Periodic validation of user session
- **Automatic Logout**: On token expiry or validation failure

### 7.3 Password Security
- **Encryption**: Passwords encrypted before transmission
- **Reset Tokens**: Time-limited password reset tokens
- **One-Time Passwords**: For initial requester login
- **Security Questions**: Additional authentication layer

## 8. Integration Points

### 8.1 Router Integration
```javascript
// Router guard for authentication
router.beforeEach(async (to, from, next) => {
  const authStore = useAuthStore()
  const requiresAuth = to.matched.some(record => record.meta.requiresAuth)
  
  if (requiresAuth && !authStore.loggedIn) {
    next({ name: 'login', query: { redirect: to.fullPath } })
  } else {
    next()
  }
})
```

### 8.2 i18n Integration
```javascript
// Language updates based on user preference
async function updateUserLanguage(user) {
  const lang = LANGUAGE_MAP[user.userLanguage]
  setLanguageAttribute(lang)
  
  if (i18n.global.locale !== lang) {
    Moment.locale(lang)
    await updateApplicationLocale(lang)
  }
}
```

### 8.3 Module Cleanup
```javascript
// Cleanup on logout
function cleanupAllModules() {
  // Clear all Pinia stores
  const stores = ['page', 'form', 'preference', 'ci-type']
  stores.forEach(storeName => {
    const store = useStore(storeName)
    if (store.$reset) {
      store.$reset()
    }
  })
}
```

## 9. Error Handling

### 9.1 Login Errors
- **401 Unauthorized**: Invalid credentials
- **403 Forbidden**: Account locked/disabled
- **422 Unprocessable Entity**: Validation errors
- **500 Internal Server Error**: Server issues

### 9.2 Error Recovery
```javascript
const errorHandlers = {
  401: () => {
    // Clear auth state and redirect to login
    authStore.logout()
    router.push('/login')
  },
  403: (error) => {
    // Show specific error message
    notification.error({
      message: 'Access Denied',
      description: error.response.data.message
    })
  },
  422: (error) => {
    // Show validation errors
    const errors = error.response.data.errors
    Object.keys(errors).forEach(field => {
      form.setFieldError(field, errors[field])
    })
  }
}
```

## 10. Testing Considerations

### 10.1 Unit Tests
```javascript
describe('AuthStore', () => {
  it('should login successfully', async () => {
    const store = useAuthStore()
    const user = await store.login({
      username: 'test@example.com',
      password: 'password123'
    })
    
    expect(store.loggedIn).toBe(true)
    expect(store.user).toEqual(user)
  })
  
  it('should handle login failure', async () => {
    const store = useAuthStore()
    await expect(store.login({
      username: 'invalid@example.com',
      password: 'wrong'
    })).rejects.toThrow()
    
    expect(store.loggedIn).toBe(false)
  })
  
  it('should logout successfully', async () => {
    const store = useAuthStore()
    await store.logout()
    
    expect(store.user).toBeNull()
    expect(store.token).toBeNull()
    expect(store.loggedIn).toBe(false)
  })
})
```

### 10.2 Integration Tests
- Test complete login flow
- Test 2FA flow
- Test password reset flow
- Test session persistence
- Test token expiry handling

## 11. Migration Checklist

### From Vue 2 to Vue 3
- [ ] Convert Vuex module to Pinia store
- [ ] Update component imports from mapGetters/mapActions to composables
- [ ] Migrate localStorage utils to use new encryption
- [ ] Update API client integration
- [ ] Convert router guards to Vue 3 syntax
- [ ] Update error handling patterns
- [ ] Test all authentication flows
- [ ] Verify session persistence
- [ ] Check token management
- [ ] Validate security measures

## 12. Future Enhancements

### 12.1 Planned Features
- **Refresh Token Implementation**: Auto-refresh expired tokens
- **Biometric Authentication**: Support for WebAuthn
- **Session Management UI**: View/manage active sessions
- **Remember Me**: Long-lived sessions option
- **OAuth2 Providers**: Support for more SSO providers

### 12.2 Performance Optimizations
- **Token Caching**: Reduce API calls for validation
- **Lazy Loading**: Load auth modules on demand
- **State Compression**: Compress large state objects
- **Background Sync**: Sync auth state in service worker

## Document Information

- **Version**: 1.0.0
- **Created**: 2025-01-28
- **Purpose**: Comprehensive auth state management analysis for Vue 2 to Vue 3 migration
- **Scope**: Authentication, authorization, session management
- **Status**: Initial Analysis Complete

---

**Note**: This analysis is based on Vue 2 patterns and architectural requirements. The actual Vue 2 implementation may have specific variations that should be referenced during migration.