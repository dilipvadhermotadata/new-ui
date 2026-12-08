import axios from 'axios'
import Omit from 'lodash/omit'
import { getRootTranslator } from '../utils/get-module-translator'
import { useNotifications } from '@ui/services/notification'
import { useToasts } from '@ui/services/toast'
import { logout, getCurrentUser, isLoggedIn } from '@/utils/auth'
import Bus from '@utils/emitter'
import { getEncryptedPassword, getDecryptedPassword } from '@/utils/password'
import { getAuthBlobKey } from '@/state/auth'
const __tc = getRootTranslator()

const createApiClient = () => {
  const { successToast, errorToast } = useToasts()
  const { successNotification, errorNotification } = useNotifications()

  let totalRequests = 0
  let redirectedToLogin = false
  let publicReloadDecided = false
  let publicReloadTriggered = false
  let _client = null

  const showToastNotification = (message, alertType) => {
    const func = alertType === 'success' ? successToast : errorToast
    func(message)
  }

  const showBigNotification = (notificationConfig, type) => {
    const fn = type === 'success' ? successNotification : errorNotification
    fn(Omit(notificationConfig, ['error']))
  }

  const showProgressLoader = () => {
    totalRequests++
    // @TODO show progress loader here
  }

  const hideProgressLoader = () => {
    totalRequests--
    if (totalRequests < 0) {
      totalRequests = 0
    }
    if (totalRequests === 0) {
      // @TODO hide progress loader
    }
  }

  const requestInterceptor = (config) => {
    config = Object.assign(config, config.data.__metadata)
    delete config.data.__metadata
    if (config.data.__qs) {
      config.data = config.data.__qs
    }
    // Ensure Authorization header on every request (survives HMR)
    try {
      if (!('Authorization' in (config.headers || {}))) {
        // 1) Legacy direct token (pre-blob)
        const legacy = window.localStorage.getItem('auth.token')
        let bearer = null
        if (legacy) {
          try {
            const json = getDecryptedPassword(legacy)
            const token = JSON.parse(json || '{}')
            bearer = token && token.access_token ? token.access_token : null
          } catch (e) {}
        }
        // 2) New consolidated blob (auth.blob)
        if (!bearer) {
          try {
            const encKey = getEncryptedPassword('auth.blob')
            const cipher = window.localStorage.getItem(encKey)
            if (cipher) {
              const json = getDecryptedPassword(cipher)
              const blob = JSON.parse(json || '{}')
              // prefer user token, fallback to public token
              if (blob && blob.token && blob.token.access_token) {
                bearer = blob.token.access_token
              } else if (blob && blob.publicToken && blob.publicToken.access_token) {
                bearer = blob.publicToken.access_token
              }
            }
          } catch (e) {
            // do nothing
          }
        }
        if (bearer) {
          config.headers = config.headers || {}
          config.headers.Authorization = `Bearer ${bearer}`
        }
      }
    } catch (e) {
      // ignore
    }
    if (config.loader !== false) {
      showProgressLoader()
    }
    return config
  }

  const responseSuccessHandler = (response) => {
    // showToastNotification("success");
    if (response.config.loader !== false) {
      hideProgressLoader()
    }
    if (
      (['post', 'patch', 'delete'].indexOf(response.config.method.toLowerCase()) >= 0 ||
        response.config.message ||
        response.config.notification) &&
      response.config.notify !== false
    ) {
      requestAnimationFrame(() => {
        if (response.config.notification && response.config.notification.message) {
          showBigNotification(response.config.notification, 'success')
        } else {
          if (response.config.message) {
            showToastNotification(
              response.config.message || 'The Operation has been completed.',
              'success'
            )
          }
        }
      })
    }
    if (response.config.isResponseHeader) {
      return response
    }
    return response.data
  }

  const isExternalPage = () => {
    return window.location.href.includes('uarToken')
  }

  // Reloading re-mints the public session, so it is worth a few tries — but a
  // backend that keeps answering 401 would otherwise reload the page forever.
  // The count survives reloads in this tab, and only a page load that does not
  // reload clears it: a failing load reloads long before PUBLIC_401_HEALTHY_MS
  // is out, so consecutive failures accumulate even when other public calls
  // succeed — while a load that rides out a spent budget hands it back.
  const PUBLIC_401_RELOAD_KEY = 'auth.public401'
  const PUBLIC_401_RELOAD_LIMIT = 3
  const PUBLIC_401_HEALTHY_MS = 30 * 1000

  const clearPublicReloadCount = () => {
    // This load is on its way out via a reload, so it never counted as one that
    // stayed up — the timer must not hand the budget back on the way.
    if (publicReloadTriggered) {
      return
    }
    try {
      if (window.sessionStorage.getItem(PUBLIC_401_RELOAD_KEY)) {
        window.sessionStorage.removeItem(PUBLIC_401_RELOAD_KEY)
      }
    } catch (e) {
      // no session storage — nothing to clear
    }
  }

  const canReloadForPublicSession = () => {
    // One decision per page load: a boot fires many public calls at once, and
    // every one of them 401s before the reload lands.
    if (publicReloadDecided) {
      return false
    }
    publicReloadDecided = true
    try {
      const stored = Number(window.sessionStorage.getItem(PUBLIC_401_RELOAD_KEY))
      const count = (Number.isFinite(stored) ? stored : 0) + 1
      window.sessionStorage.setItem(PUBLIC_401_RELOAD_KEY, String(count))
      return count <= PUBLIC_401_RELOAD_LIMIT
    } catch (e) {
      // no session storage means no way to count reloads — don't risk a loop
      return false
    }
  }

  const responseErrorHandler = (error) => {
    const isPublicApi = error.config.url.includes('/public/')

    if (
      (error.response || {}).status === 401 ||
      ((error.response || {}).data || {}).code === 'FAuthx17.template' ||
      ((error.response || {}).data || {}).code === '830'
    ) {
      if (isPublicApi && !isExternalPage()) {
        if (!canReloadForPublicSession()) {
          return Promise.reject(error)
        }
        publicReloadTriggered = true
        window.localStorage.removeItem(getAuthBlobKey())
        return window.location.reload()
      } else {
        if (!redirectedToLogin) {
          redirectedToLogin = true
          if (isLoggedIn()) {
            const currentUser = getCurrentUser()
            logout()
            Bus.emit('auth:logout', currentUser)
          }
          setTimeout(() => {
            redirectedToLogin = false
          }, 500)
        }
        return Promise.reject(error)
      }
    }

    if (axios.isCancel(error) || error.config.loader !== false) {
      hideProgressLoader()
    }
    if (axios.isCancel(error) || error.config.notify === false) {
      return Promise.reject(error)
    }
    if ((error.response || {}).status !== 401) {
      let message =
        ((error.response || {}).data || {}).userMessage || __tc('unable_to_connect_server')
      if (error.code === 'ECONNABORTED' && error.message.indexOf('timeout') >= 0) {
        message = 'Request timeout reached, Please Try again'
      }
      if ((error.config.notification || {}).error) {
        showBigNotification(
          {
            ...error.config.notification.error,
            description:
              (error.response.data || {}).userMessage ||
              error.config.notification.error.description,
          },
          'error'
        )
      } else {
        requestAnimationFrame(() => {
          showToastNotification(message, 'error')
        })
      }
    }
    return Promise.reject(error)
  }

  const createApiClientInstance = () => {
    const headers = { 'Content-Type': 'application/json' }
    _client = axios.create({
      baseURL: import.meta.env.VITE_APP_API_BASE_PATH,
      timeout: 120000,
      headers,
    })
    _client.interceptors.request.use(requestInterceptor)
    // _client.interceptors.request.use(requestInterceptor);
    _client.interceptors.response.use(responseSuccessHandler, responseErrorHandler)
    // This page load outliving the window means the public session works; a load
    // that keeps 401ing reloads well before the timer fires.
    setTimeout(clearPublicReloadCount, PUBLIC_401_HEALTHY_MS)
  }

  const setHeaders = (headers) => {
    if (!_client) {
      throw new Error('no client found')
    }
    Object.keys(headers).forEach((key) => {
      _client.defaults.headers.common[key] = headers[key]
    })
  }

  const removeHeader = (headerName) => {
    if (!_client) {
      throw new Error('no client found')
    }
    delete _client.defaults.headers.common[headerName]
  }

  const getHeaders = () => {
    if (!_client) {
      throw new Error('no client found')
    }
    return _client.defaults.headers.common
  }

  const _sendRequest = (config) => {
    const fireRequest = (resolve, reject) => {
      if (!_client) {
        try {
          createApiClientInstance()
        } catch (e) {
          return reject(e)
        }
      }
      if (config.timeout !== undefined) {
        _client.defaults.timeout = config.timeout
      }
      return _client
        .request({
          ...config,
        })
        .then((response) => {
          if (config.isResponseHeader) {
            const contentDisposition = response.headers['content-disposition']
            let fileName
            if (contentDisposition) {
              // Try RFC 5987 encoded format first (filename*=UTF-8''...)
              let fileNameMatch = contentDisposition.match(/filename\*=UTF-8''(.+?)(?:;|$)/)
              if (fileNameMatch && fileNameMatch[1]) {
                fileName = decodeURIComponent(fileNameMatch[1])
              } else {
                // Fallback to ASCII format (filename="...")
                fileNameMatch = contentDisposition.match(/filename="?([^"]+)"?/)
                if (fileNameMatch && fileNameMatch[1]) {
                  fileName = fileNameMatch[1]
                }
              }
            }
            return resolve({
              data: response.data,
              fileName,
              headers: response.headers,
            })
          } else {
            return resolve(response)
          }
        })
        .catch(reject)
    }
    return new Promise((resolve, reject) => fireRequest(resolve, reject))
  }

  const get = (url, config) => {
    return _sendRequest({
      ...config,
      url,
      method: 'get',
      data: {
        __metadata: { ...config },
      },
    })
  }

  const post = (url, data, config) => {
    if (typeof data !== 'string') {
      if (data) {
        data.__metadata = config
      } else {
        data = { __metadata: config }
      }
    } else {
      data = { __qs: data, __metadata: config }
    }
    return _sendRequest({
      ...config,
      url,
      data,
      method: 'post',
    })
  }

  const patch = (url, data, config) => {
    if (typeof data !== 'string') {
      if (data) {
        data.__metadata = config
      } else {
        data = { __metadata: config }
      }
    } else {
      data = { __qs: data, __metadata: config }
    }
    return _sendRequest({
      ...config,
      url,
      data,
      method: 'patch',
    })
  }

  const deleteRequest = (url, config) => {
    return _sendRequest({
      ...config,
      data: {
        ...(config.data || {}),
        __metadata: { ...config },
      },
      url,
      method: 'delete',
    })
  }

  createApiClientInstance()

  return {
    setHeaders,
    removeHeader,
    getHeaders,
    get,
    post,
    patch,
    delete: deleteRequest,
  }
}

const Api = createApiClient()

export default Api
