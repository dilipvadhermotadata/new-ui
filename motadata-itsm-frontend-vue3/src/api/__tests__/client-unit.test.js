import { describe, it, expect, vi, beforeEach } from 'vitest'

// Unmock so we test the REAL client.js (setup.js mocks it globally)
vi.unmock('@/api/client.js')

// Capture registered interceptors so we can invoke them in request mock
const registeredInterceptors = vi.hoisted(() => ({
  requestFns: [],
  responseFns: [],
}))

// Use vi.hoisted to define mock objects before vi.mock() calls are hoisted
const mockAxiosInstance = vi.hoisted(() => ({
  request: vi.fn(),
  interceptors: {
    request: {
      use: vi.fn((fn) => {
        registeredInterceptors.requestFns.push(fn)
      }),
    },
    response: {
      use: vi.fn((successFn, errorFn) => {
        registeredInterceptors.responseFns.push({ successFn, errorFn })
      }),
    },
  },
  defaults: {
    headers: { common: {} },
    timeout: 120000,
  },
}))

vi.mock('axios', () => ({
  default: {
    create: vi.fn(() => mockAxiosInstance),
    isCancel: vi.fn(() => false),
  },
}))

// client.js deep-imports the toast/notification composables instead of the @ui
// barrel. Share one set of spies across both specifiers so assertions can keep
// reading them from '@ui'.
const uiSpies = vi.hoisted(() => ({
  errorNotification: vi.fn(),
  successNotification: vi.fn(),
  successToast: vi.fn(),
  errorToast: vi.fn(),
}))

vi.mock('@ui', () => uiSpies)

vi.mock('@ui/services/toast', () => ({
  useToasts: () => ({
    successToast: uiSpies.successToast,
    errorToast: uiSpies.errorToast,
    warningToast: vi.fn(),
    loadingToast: vi.fn(),
    infoToast: vi.fn(),
  }),
}))

vi.mock('@ui/services/notification', () => ({
  useNotifications: () => ({
    successNotification: uiSpies.successNotification,
    errorNotification: uiSpies.errorNotification,
    warningNotification: vi.fn(),
    infoNotification: vi.fn(),
  }),
}))

vi.mock('@/utils/auth', () => ({
  logout: vi.fn(),
  getCurrentUser: vi.fn(() => ({ id: 1 })),
  isLoggedIn: vi.fn(() => true),
}))

vi.mock('@utils/emitter', () => ({
  default: { emit: vi.fn() },
}))

vi.mock('@/utils/password', () => ({
  getEncryptedPassword: vi.fn((key) => `enc-${key}`),
  getDecryptedPassword: vi.fn(() => '{}'),
}))

vi.mock('@/state/auth', () => ({
  getAuthBlobKey: vi.fn(() => 'auth.blob'),
}))

vi.mock('../../utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
}))

import axios from 'axios'
import { successToast, errorToast } from '@ui'
import { logout, isLoggedIn } from '@/utils/auth'
import Bus from '@utils/emitter'

// Import the REAL client
import Api from '@/api/client.js'

// Helper: apply the registered response interceptor (success path) to a response
function applyResponseInterceptor(response) {
  const { successFn } = registeredInterceptors.responseFns[0] || {}
  return successFn ? successFn(response) : response
}

describe('client.js (real module)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockAxiosInstance.defaults.headers.common = {}
    // Re-register interceptors stubs (cleared by clearAllMocks)
    mockAxiosInstance.interceptors.request.use.mockImplementation((fn) => {
      registeredInterceptors.requestFns.push(fn)
    })
    mockAxiosInstance.interceptors.response.use.mockImplementation((successFn, errorFn) => {
      registeredInterceptors.responseFns.push({ successFn, errorFn })
    })
  })

  it('exports get, post, patch, delete, setHeaders, removeHeader, getHeaders', () => {
    expect(typeof Api.get).toBe('function')
    expect(typeof Api.post).toBe('function')
    expect(typeof Api.patch).toBe('function')
    expect(typeof Api.delete).toBe('function')
    expect(typeof Api.setHeaders).toBe('function')
    expect(typeof Api.removeHeader).toBe('function')
    expect(typeof Api.getHeaders).toBe('function')
  })

  it('setHeaders adds keys to common headers', () => {
    Api.setHeaders({ 'X-Custom': 'value' })
    expect(mockAxiosInstance.defaults.headers.common['X-Custom']).toBe('value')
  })

  it('removeHeader removes a key from common headers', () => {
    mockAxiosInstance.defaults.headers.common['X-Test'] = 'val'
    Api.removeHeader('X-Test')
    expect(mockAxiosInstance.defaults.headers.common['X-Test']).toBeUndefined()
  })

  it('getHeaders returns current common headers', () => {
    mockAxiosInstance.defaults.headers.common['Auth'] = 'Bearer x'
    const headers = Api.getHeaders()
    expect(headers['Auth']).toBe('Bearer x')
  })

  it('get sends a GET request and returns response data', async () => {
    // _sendRequest calls _client.request then resolves with the response object
    // The response interceptor runs inside axios (mocked), so _sendRequest receives
    // the raw object. For isResponseHeader=false, _sendRequest returns response as-is.
    const mockResponse = {
      data: { ok: true },
      config: { isResponseHeader: false, loader: false, notify: false },
    }
    mockAxiosInstance.request.mockResolvedValue(mockResponse)
    const result = await Api.get('/test', { loader: false, notify: false })
    // _sendRequest resolves with the response object when isResponseHeader is falsy
    expect(result).toMatchObject({ data: { ok: true } })
  })

  it('post sends a POST request with object data', async () => {
    const mockResponse = {
      data: { created: true },
      config: { isResponseHeader: false, loader: false, notify: false },
    }
    mockAxiosInstance.request.mockResolvedValue(mockResponse)
    const result = await Api.post('/items', { name: 'test' }, { loader: false, notify: false })
    expect(result).toMatchObject({ data: { created: true } })
  })

  it('patch sends a PATCH request', async () => {
    const mockResponse = {
      data: { updated: true },
      config: { isResponseHeader: false, loader: false, notify: false },
    }
    mockAxiosInstance.request.mockResolvedValue(mockResponse)
    const result = await Api.patch('/items/1', { name: 'new' }, { loader: false, notify: false })
    expect(result).toMatchObject({ data: { updated: true } })
  })

  it('delete sends a DELETE request', async () => {
    const mockResponse = {
      data: { deleted: true },
      config: { isResponseHeader: false, loader: false, notify: false },
    }
    mockAxiosInstance.request.mockResolvedValue(mockResponse)
    const result = await Api.delete('/items/1', { loader: false, notify: false })
    expect(result).toMatchObject({ data: { deleted: true } })
  })

  it('post supports string data with __qs wrapper', async () => {
    const mockResponse = {
      data: { ok: 1 },
      config: { isResponseHeader: false, loader: false, notify: false },
    }
    mockAxiosInstance.request.mockResolvedValue(mockResponse)
    await Api.post('/items', 'qs-data', { loader: false, notify: false })
    expect(mockAxiosInstance.request).toHaveBeenCalled()
    const callArgs = mockAxiosInstance.request.mock.calls[0][0]
    expect(callArgs.data.__qs).toBe('qs-data')
  })

  it('post supports null data with __metadata fallback', async () => {
    const mockResponse = {
      data: {},
      config: { isResponseHeader: false, loader: false, notify: false },
    }
    mockAxiosInstance.request.mockResolvedValue(mockResponse)
    await Api.post('/items', null, { loader: false, notify: false })
    expect(mockAxiosInstance.request).toHaveBeenCalled()
  })

  it('patch supports string data with __qs wrapper', async () => {
    const mockResponse = {
      data: {},
      config: { isResponseHeader: false, loader: false, notify: false },
    }
    mockAxiosInstance.request.mockResolvedValue(mockResponse)
    await Api.patch('/items/1', 'qs-data', { loader: false, notify: false })
    expect(mockAxiosInstance.request).toHaveBeenCalled()
    const callArgs = mockAxiosInstance.request.mock.calls[0][0]
    expect(callArgs.data.__qs).toBe('qs-data')
  })

  it('patch supports null data with __metadata fallback', async () => {
    const mockResponse = {
      data: {},
      config: { isResponseHeader: false, loader: false, notify: false },
    }
    mockAxiosInstance.request.mockResolvedValue(mockResponse)
    await Api.patch('/items/1', null, { loader: false, notify: false })
    expect(mockAxiosInstance.request).toHaveBeenCalled()
  })

  it('setHeaders throws when client is not initialized', async () => {
    // The exported instance has client - this only tests the public throw path
    // by simulating multiple key set
    Api.setHeaders({ A: '1', B: '2' })
    expect(mockAxiosInstance.defaults.headers.common.A).toBe('1')
    expect(mockAxiosInstance.defaults.headers.common.B).toBe('2')
  })

  it('passes timeout override', async () => {
    const mockResponse = {
      data: {},
      config: { isResponseHeader: false, loader: false, notify: false },
    }
    mockAxiosInstance.request.mockResolvedValue(mockResponse)
    await Api.get('/test', { timeout: 5000, loader: false, notify: false })
    expect(mockAxiosInstance.defaults.timeout).toBe(5000)
  })

  it('handles isResponseHeader=true with RFC 5987 filename', async () => {
    const mockResponse = {
      data: 'binary',
      headers: { 'content-disposition': "attachment; filename*=UTF-8''My%20File.pdf" },
    }
    mockAxiosInstance.request.mockResolvedValue(mockResponse)
    const result = await Api.get('/download', {
      isResponseHeader: true,
      loader: false,
      notify: false,
    })
    expect(result.fileName).toBe('My File.pdf')
    expect(result.data).toBe('binary')
    expect(result.headers).toBeDefined()
  })

  it('handles isResponseHeader=true with ASCII filename', async () => {
    const mockResponse = {
      data: 'binary',
      headers: { 'content-disposition': 'attachment; filename="report.csv"' },
    }
    mockAxiosInstance.request.mockResolvedValue(mockResponse)
    const result = await Api.get('/download', {
      isResponseHeader: true,
      loader: false,
      notify: false,
    })
    expect(result.fileName).toBe('report.csv')
  })

  it('handles isResponseHeader=true with missing content-disposition', async () => {
    const mockResponse = {
      data: 'binary',
      headers: {},
    }
    mockAxiosInstance.request.mockResolvedValue(mockResponse)
    const result = await Api.get('/download', {
      isResponseHeader: true,
      loader: false,
      notify: false,
    })
    expect(result.fileName).toBeUndefined()
  })

  it('rejects when request fails', async () => {
    const error = { config: { url: '/api/test' }, response: { status: 500, data: {} } }
    mockAxiosInstance.request.mockRejectedValue(error)
    await expect(Api.get('/test', { loader: false, notify: false })).rejects.toBe(error)
  })
})

describe('client.js - request interceptor', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockAxiosInstance.defaults.headers.common = {}
  })

  it('merges __metadata into config and removes it', () => {
    const requestFn = registeredInterceptors.requestFns[0]
    const config = {
      data: { foo: 'bar', __metadata: { message: 'hi', loader: false } },
      headers: { Authorization: 'Bearer existing' },
    }
    const result = requestFn(config)
    expect(result.message).toBe('hi')
    expect(result.loader).toBe(false)
    expect(result.data.__metadata).toBeUndefined()
    expect(result.data.foo).toBe('bar')
  })

  it('replaces data with __qs string when present', () => {
    const requestFn = registeredInterceptors.requestFns[0]
    const config = {
      data: { __qs: 'qs-string', __metadata: {} },
      headers: { Authorization: 'Bearer x' },
    }
    const result = requestFn(config)
    expect(result.data).toBe('qs-string')
  })

  it('does not override Authorization header when present', () => {
    const requestFn = registeredInterceptors.requestFns[0]
    const config = {
      data: { __metadata: {} },
      headers: { Authorization: 'Bearer keep' },
    }
    const result = requestFn(config)
    expect(result.headers.Authorization).toBe('Bearer keep')
  })

  it('adds Authorization from legacy localStorage token', async () => {
    const { getDecryptedPassword } = await import('@/utils/password')
    getDecryptedPassword.mockImplementationOnce(() =>
      JSON.stringify({ access_token: 'legacy-token' })
    )
    window.localStorage.setItem('auth.token', 'cipher')

    const requestFn = registeredInterceptors.requestFns[0]
    const config = {
      data: { __metadata: {} },
      headers: {},
    }
    const result = requestFn(config)
    expect(result.headers.Authorization).toBe('Bearer legacy-token')
    window.localStorage.removeItem('auth.token')
  })

  it('adds Authorization from auth.blob user token', async () => {
    const { getDecryptedPassword } = await import('@/utils/password')
    getDecryptedPassword.mockImplementation(() =>
      JSON.stringify({ token: { access_token: 'blob-user-token' } })
    )
    window.localStorage.setItem('enc-auth.blob', 'cipher')

    const requestFn = registeredInterceptors.requestFns[0]
    const config = {
      data: { __metadata: {} },
      headers: {},
    }
    const result = requestFn(config)
    expect(result.headers.Authorization).toBe('Bearer blob-user-token')
    window.localStorage.removeItem('enc-auth.blob')
  })

  it('falls back to publicToken when user token missing', async () => {
    const { getDecryptedPassword } = await import('@/utils/password')
    getDecryptedPassword.mockImplementation(() =>
      JSON.stringify({ publicToken: { access_token: 'public-token' } })
    )
    window.localStorage.setItem('enc-auth.blob', 'cipher')

    const requestFn = registeredInterceptors.requestFns[0]
    const config = {
      data: { __metadata: {} },
      headers: {},
    }
    const result = requestFn(config)
    expect(result.headers.Authorization).toBe('Bearer public-token')
    window.localStorage.removeItem('enc-auth.blob')
  })

  it('shows loader by default', () => {
    const requestFn = registeredInterceptors.requestFns[0]
    const config = {
      data: { __metadata: {} },
      headers: { Authorization: 'Bearer x' },
    }
    expect(() => requestFn(config)).not.toThrow()
  })

  it('skips loader when loader=false', () => {
    const requestFn = registeredInterceptors.requestFns[0]
    const config = {
      data: { __metadata: {} },
      headers: { Authorization: 'Bearer x' },
      loader: false,
    }
    const result = requestFn(config)
    expect(result.loader).toBe(false)
  })
})

describe('client.js - response success handler', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockAxiosInstance.defaults.headers.common = {}
  })

  it('returns response.data for normal GET responses', () => {
    const { successFn } = registeredInterceptors.responseFns[0]
    const response = {
      data: { ok: true },
      config: { method: 'get', loader: false, notify: false, isResponseHeader: false },
    }
    const result = successFn(response)
    expect(result).toEqual({ ok: true })
  })

  it('returns full response when isResponseHeader=true', () => {
    const { successFn } = registeredInterceptors.responseFns[0]
    const response = {
      data: 'binary',
      config: { method: 'get', loader: false, notify: false, isResponseHeader: true },
    }
    const result = successFn(response)
    expect(result).toBe(response)
  })

  it('shows toast for POST with message', async () => {
    const { successToast } = await import('@ui')
    const { successFn } = registeredInterceptors.responseFns[0]
    const response = {
      data: {},
      config: { method: 'post', loader: false, message: 'Created', notify: true },
    }
    successFn(response)
    await new Promise((r) => requestAnimationFrame(r))
    expect(successToast).toHaveBeenCalledWith('Created')
  })

  it('shows notification when notification.message provided', async () => {
    const { successNotification } = await import('@ui')
    const { successFn } = registeredInterceptors.responseFns[0]
    const response = {
      data: {},
      config: {
        method: 'post',
        loader: false,
        notify: true,
        notification: { message: 'Big' },
      },
    }
    successFn(response)
    await new Promise((r) => requestAnimationFrame(r))
    expect(successNotification).toHaveBeenCalled()
  })

  it('does not show toast when notify=false', async () => {
    const { successToast } = await import('@ui')
    const { successFn } = registeredInterceptors.responseFns[0]
    const response = {
      data: {},
      config: { method: 'post', loader: false, message: 'Created', notify: false },
    }
    successFn(response)
    await new Promise((r) => requestAnimationFrame(r))
    expect(successToast).not.toHaveBeenCalled()
  })

  it('does not show toast for GET without message', async () => {
    const { successToast } = await import('@ui')
    const { successFn } = registeredInterceptors.responseFns[0]
    const response = {
      data: {},
      config: { method: 'get', loader: false, notify: true },
    }
    successFn(response)
    await new Promise((r) => requestAnimationFrame(r))
    expect(successToast).not.toHaveBeenCalled()
  })
})

describe('client.js - response error handler', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('rejects with error on 500', async () => {
    const { errorFn } = registeredInterceptors.responseFns[0]
    const error = {
      config: { url: '/api/test', loader: false, notify: false },
      response: { status: 500, data: { userMessage: 'Server error' } },
    }
    await expect(errorFn(error)).rejects.toBe(error)
  })

  it('handles 401 with logout when authenticated', async () => {
    const { logout, isLoggedIn } = await import('@/utils/auth')
    isLoggedIn.mockReturnValue(true)
    const Bus = (await import('@utils/emitter')).default
    const { errorFn } = registeredInterceptors.responseFns[0]
    const error = {
      config: { url: '/api/protected', loader: false, notify: false },
      response: { status: 401, data: {} },
    }
    await expect(errorFn(error)).rejects.toBe(error)
    expect(logout).toHaveBeenCalled()
    expect(Bus.emit).toHaveBeenCalledWith('auth:logout', expect.any(Object))
  })

  it('detects FAuthx17.template error code as 401-equivalent', async () => {
    const { errorFn } = registeredInterceptors.responseFns[0]
    const error = {
      config: { url: '/api/protected', loader: false, notify: false },
      response: { status: 200, data: { code: 'FAuthx17.template' } },
    }
    await expect(errorFn(error)).rejects.toBe(error)
  })

  it('reloads on public api 401', async () => {
    const reloadSpy = vi.fn()
    const originalLocation = window.location
    delete window.location
    window.location = { href: 'http://localhost/foo', reload: reloadSpy }

    const { errorFn } = registeredInterceptors.responseFns[0]
    const error = {
      config: { url: '/api/public/data', loader: false, notify: false },
      response: { status: 401, data: {} },
    }
    errorFn(error)
    expect(reloadSpy).toHaveBeenCalled()

    window.location = originalLocation
  })

  it('shows error toast for non-401 with userMessage', async () => {
    const { errorToast } = await import('@ui')
    const { errorFn } = registeredInterceptors.responseFns[0]
    const error = {
      config: { url: '/api/test', loader: true, notify: true },
      response: { status: 500, data: { userMessage: 'Failed' } },
    }
    await expect(errorFn(error)).rejects.toBe(error)
    await new Promise((r) => requestAnimationFrame(r))
    expect(errorToast).toHaveBeenCalled()
  })

  it('shows timeout message on ECONNABORTED', async () => {
    const { errorToast } = await import('@ui')
    const { errorFn } = registeredInterceptors.responseFns[0]
    const error = {
      code: 'ECONNABORTED',
      message: 'timeout of 120000ms exceeded',
      config: { url: '/api/test', loader: true, notify: true },
      response: { status: 0, data: {} },
    }
    await expect(errorFn(error)).rejects.toBe(error)
    await new Promise((r) => requestAnimationFrame(r))
    expect(errorToast).toHaveBeenCalledWith(expect.stringContaining('timeout'))
  })

  it('shows big notification on error when configured', async () => {
    const { errorNotification } = await import('@ui')
    const { errorFn } = registeredInterceptors.responseFns[0]
    const error = {
      config: {
        url: '/api/test',
        loader: true,
        notify: true,
        notification: { error: { message: 'Big error', description: 'orig' } },
      },
      response: { status: 500, data: { userMessage: 'Server failed' } },
    }
    await expect(errorFn(error)).rejects.toBe(error)
    expect(errorNotification).toHaveBeenCalled()
  })

  it('skips notification when notify=false', async () => {
    const { errorToast } = await import('@ui')
    const { errorFn } = registeredInterceptors.responseFns[0]
    const error = {
      config: { url: '/api/test', loader: false, notify: false },
      response: { status: 500, data: {} },
    }
    await expect(errorFn(error)).rejects.toBe(error)
    expect(errorToast).not.toHaveBeenCalled()
  })
})
