import api from '@api'
import { transformRegisterData } from './helpers'

/**
 * Register user with api
 * @param {object} data
 * @return {Promise<object>}
 */
export function registerTenantApi(data) {
  return api.post('/public/register', transformRegisterData(data), {
    notify: false,
  })
}

export function activateTenantApi(password, token) {
  return api.post(
    '/public/register/activate',
    {
      userPassword: password,
      token,
    },
    {
      notify: false,
    }
  )
}

export function validateActivationTokenApi(token) {
  return api.get('/public/checkvalidity', {
    notify: false,
    params: {
      token,
    },
  })
}
