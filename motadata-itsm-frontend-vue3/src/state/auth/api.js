import {
  getEncryptedPassword,
  getDecryptedPassword,
  encryptLoginPassword,
  decryptResponse,
} from '@utils/password'
import api from '@api'
import { transformUser } from '@data/user'
import { getRootTranslator } from '@utils/get-module-translator'
import { stringify } from '@utils/stringify-json'
import moment from 'moment'
import { portalPrefix, portalUrl } from '@utils/portal-path'

const _getAChar = (index) => {
  const codes = [66, 97, 115, 105, 99]
  return String.fromCharCode(codes[index])
}

const _getKeyValue = (index) => {
  // Try Vite environment variable first (Vue 3), then fallback to Vue 2 format
  const clientId = import.meta.env.VITE_APP_CLIENT_ID || process.env.VUE_APP_CLIENT_ID
  if (!clientId) {
    console.warn('⚠️ No client ID found in environment variables')
    return ''
  }
  const decryptedClientId = getDecryptedPassword(clientId)
  if (!decryptedClientId) {
    console.warn('⚠️ Failed to decrypt client ID')
    return ''
  }
  return decryptedClientId.split('_')[index] || ''
}

const _getChar = (index) => {
  const codes = [65, 117, 116, 104, 111, 114, 105, 122, 97, 116, 105, 111, 110]
  return String.fromCharCode(codes[index])
}

function fetchChallengeToken() {
  return api
    .get('/public/auth/challenge', {
      notify: false,
    })
    .then((response) => response.challengeToken)
}

export function loginApi(username, password, aditionalParams = {}, customHeaders = {}) {
  const isPasswordGrant = !aditionalParams.grant_type || aditionalParams.grant_type === 'password'
  const tokenPromise = isPasswordGrant ? fetchChallengeToken() : Promise.resolve(null)
  return tokenPromise.then((challengeToken) => {
    const finalPassword = challengeToken ? encryptLoginPassword(password, challengeToken) : password
    return api
      .post(
        '/oauth/token',
        stringify({
          username,
          password: finalPassword,
          grant_type: 'password',
          ...aditionalParams,
        }),
        {
          headers: {
            [_getChar(0) +
            _getChar(1) +
            _getChar(2) +
            _getChar(3) +
            _getChar(4) +
            _getChar(5) +
            _getChar(6) +
            _getChar(7) +
            _getChar(8) +
            _getChar(9) +
            _getChar(10) +
            _getChar(11) +
            _getChar(12)]: `${
              _getAChar(0) + _getAChar(1) + _getAChar(2) + _getAChar(3) + _getAChar(4)
            } ${_getKeyValue(0)}`,
            'Content-Type': 'application/x-www-form-urlencoded',
            ...customHeaders, // Merge custom headers here
          },
          notify: false,
        }
      )
      .then((response) => {
        response.expires_at = moment()
          .add(response.expires_in - 10, 's')
          .unix()
        return response
      })
  })
}

export function logoutApi() {
  return api.post(`${portalPrefix()}/user/logout`, {
    notify: false,
  })
}

export function getUserApi() {
  return api
    .get(`${portalUrl('/technician', '/cportal/requester')}/me`)
    .then(decryptResponse)
    .then(transformUser)
}

export function getClientIdApi(fingerprint) {
  return api
    .post(
      '/public/session/register',
      {
        fingerPrint: getEncryptedPassword(fingerprint),
      },
      {
        headers: {
          Authorization: null,
        },
      }
    )
    .then((response) => response)
}

export function getUserProfileApi() {
  return api.get(`${portalPrefix()}/user/profile`).then((data) => {
    return {
      securityQuestions: (data.securityQuestions || []).map((m) => {
        return {
          id: m.id,
          name: m.key,
        }
      }),
      displaySecurityPopup: data.displaySecurityPopup,
    }
  })
}

export function updateUserProfileApi(data) {
  return api.patch(`${portalPrefix()}/user/profile`, data).then((data) => {
    return {
      securityQuestions: data.securityQuestions,
    }
  })
}

export function changePasswordApi(data) {
  const __rootT = getRootTranslator()
  return api.post(
    `${portalPrefix()}/user/changepassword`,
    {
      currentPassword: data.currentPassword,
      password: data.password,
    },
    {
      message: __rootT('updated_successfully', {
        resource: __rootT('password'),
      }),
    }
  )
}
