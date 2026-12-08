import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.unmock('@/api/client.js')

const reg = vi.hoisted(() => ({ req: [], res: [] }))
const inst = vi.hoisted(() => ({
  request: vi.fn(),
  interceptors: {
    request: { use: (fn) => reg.req.push(fn) },
    response: { use: (ok, err) => reg.res.push({ ok, err }) },
  },
  defaults: { headers: { common: {} }, timeout: 120000 },
}))
const axiosMock = vi.hoisted(() => ({ create: vi.fn(), isCancel: vi.fn(() => false) }))
const ui = vi.hoisted(() => ({
  errorNotification: vi.fn(),
  successNotification: vi.fn(),
  successToast: vi.fn(),
  errorToast: vi.fn(),
}))
const auth = vi.hoisted(() => ({
  logout: vi.fn(),
  getCurrentUser: vi.fn(() => ({ id: 1 })),
  isLoggedIn: vi.fn(() => true),
}))
const pwd = vi.hoisted(() => ({
  getEncryptedPassword: vi.fn((k) => `enc-${k}`),
  getDecryptedPassword: vi.fn(() => '{}'),
}))
const bus = vi.hoisted(() => ({ emit: vi.fn() }))

vi.mock('axios', () => ({ default: axiosMock }))
vi.mock('@ui/services/toast', () => ({
  useToasts: () => ({ successToast: ui.successToast, errorToast: ui.errorToast }),
}))
vi.mock('@ui/services/notification', () => ({
  useNotifications: () => ({
    successNotification: ui.successNotification,
    errorNotification: ui.errorNotification,
  }),
}))
vi.mock('@/utils/auth', () => auth)
vi.mock('@utils/emitter', () => ({ default: bus }))
vi.mock('@/utils/password', () => pwd)
vi.mock('@/state/auth', () => ({ getAuthBlobKey: () => 'blob-key' }))
vi.mock('../../utils/get-module-translator', () => ({ getRootTranslator: () => (k) => k }))

const reload = vi.fn()
// Global Storage can be Node's, not jsdom's, and setup.js may polyfill a plain object
const spyStorage = (storage, method) =>
  vi.spyOn(Object.hasOwn(storage, method) ? storage : Object.getPrototypeOf(storage), method)

async function load() {
  vi.resetModules()
  reg.req.length = 0
  reg.res.length = 0
  const mod = await import('@/api/client.js')
  return { Api: mod.default, onRequest: reg.req[0], ok: reg.res[0].ok, err: reg.res[0].err }
}
const apiErr = (extra = {}) => ({ ...extra, config: { url: '/api/x', ...(extra.config || {}) } })

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  vi.clearAllMocks()
  axiosMock.create.mockReturnValue(inst)
  axiosMock.isCancel.mockReturnValue(false)
  auth.isLoggedIn.mockReturnValue(true)
  pwd.getDecryptedPassword.mockReturnValue('{}')
  inst.defaults.headers.common = {}
  window.localStorage.clear()
  window.sessionStorage.clear()
  vi.stubGlobal('requestAnimationFrame', (cb) => cb())
  vi.stubGlobal('location', { href: 'http://app/#/home', reload })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  window.localStorage.clear()
  window.sessionStorage.clear()
})

describe('client request interceptor token lookup', () => {
  const bearer = async (cfg) => {
    const { onRequest } = await load()
    return onRequest({ data: {}, ...cfg }).headers?.Authorization
  }

  it('creates the headers object when the request has none and a legacy token exists', async () => {
    window.localStorage.setItem('auth.token', 'cipher')
    pwd.getDecryptedPassword.mockReturnValue(JSON.stringify({ access_token: 'L' }))
    expect(await bearer({})).toBe('Bearer L')
  })

  it('falls through to the blob when the legacy token cannot be decrypted', async () => {
    window.localStorage.setItem('auth.token', 'cipher')
    window.localStorage.setItem('enc-auth.blob', 'blobcipher')
    pwd.getDecryptedPassword.mockImplementation((c) => {
      if (c === 'cipher') throw new Error('bad')
      return JSON.stringify({ token: { access_token: 'B' } })
    })
    expect(await bearer({ headers: {} })).toBe('Bearer B')
  })

  it.each([
    [
      'user token',
      { token: { access_token: 'U' }, publicToken: { access_token: 'P' } },
      'Bearer U',
    ],
    [
      'public token when the user has none',
      { token: {}, publicToken: { access_token: 'P' } },
      'Bearer P',
    ],
    ['nothing when neither has an access token', { token: {}, publicToken: {} }, undefined],
    ['nothing for an empty blob', null, undefined],
  ])('blob provides %s', async (_n, blob, expected) => {
    window.localStorage.setItem('enc-auth.blob', 'blobcipher')
    pwd.getDecryptedPassword.mockReturnValue(blob === null ? '' : JSON.stringify(blob))
    expect(await bearer({ headers: {} })).toBe(expected)
  })

  it('ignores an unreadable blob and a legacy token without an access token', async () => {
    window.localStorage.setItem('auth.token', 'cipher')
    window.localStorage.setItem('enc-auth.blob', 'blobcipher')
    pwd.getDecryptedPassword.mockImplementation((c) => {
      if (c === 'cipher') return JSON.stringify({ nothing: true })
      throw new Error('bad blob')
    })
    expect(await bearer({ headers: {} })).toBeUndefined()
  })

  it('swallows storage failures instead of failing the request', async () => {
    spyStorage(window.localStorage, 'getItem').mockImplementation(() => {
      throw new Error('denied')
    })
    const { onRequest } = await load()
    expect(() => onRequest({ data: {}, headers: {} })).not.toThrow()
  })

  it('does not look up a token when the caller already set Authorization', async () => {
    window.localStorage.setItem('auth.token', 'cipher')
    expect(await bearer({ headers: { Authorization: 'Custom' } })).toBe('Custom')
    expect(pwd.getDecryptedPassword).not.toHaveBeenCalled()
  })
})

describe('client success handler', () => {
  const resp = (config, data = { d: 1 }) => ({ config, data })

  it('never lets the in-flight counter go negative when responses outnumber requests', async () => {
    const { ok } = await load()
    expect(ok(resp({ method: 'get' }))).toEqual({ d: 1 })
    expect(ok(resp({ method: 'get' }))).toEqual({ d: 1 })
    expect(ok(resp({ method: 'get', loader: false }))).toEqual({ d: 1 })
  })

  it.each([
    ['get with no message', { method: 'get' }, false],
    ['post without a message', { method: 'post' }, false],
    ['get with a message', { method: 'GET', message: 'Saved' }, 'Saved'],
    [
      'get with a message but notify off',
      { method: 'get', message: 'Saved', notify: false },
      false,
    ],
    ['post with notify off', { method: 'post', message: 'Saved', notify: false }, false],
    ['delete with a message', { method: 'delete', message: 'Gone' }, 'Gone'],
  ])('toast for %s', async (_n, config, expected) => {
    const { ok } = await load()
    ok(resp(config))
    if (expected) expect(ui.successToast).toHaveBeenCalledWith(expected)
    else expect(ui.successToast).not.toHaveBeenCalled()
  })

  it('shows a notification without its error block when the config has a message', async () => {
    const { ok } = await load()
    ok(
      resp({
        method: 'post',
        notification: { message: 'M', description: 'D', error: { message: 'E' } },
      })
    )
    expect(ui.successNotification).toHaveBeenCalledWith({ message: 'M', description: 'D' })
    expect(ui.successToast).not.toHaveBeenCalled()
  })

  it('a notification without a message and without a plain message shows nothing', async () => {
    const { ok } = await load()
    ok(resp({ method: 'post', notification: { description: 'D' } }))
    expect(ui.successNotification).not.toHaveBeenCalled()
    expect(ui.successToast).not.toHaveBeenCalled()
  })

  it('returns the whole response when the caller wants headers', async () => {
    const { ok } = await load()
    const r = resp({ method: 'get', isResponseHeader: true })
    expect(ok(r)).toBe(r)
  })
})

describe('client error handler', () => {
  describe('401 on a regular endpoint', () => {
    it.each([
      ['status 401', { response: { status: 401 } }],
      ['template auth code', { response: { status: 403, data: { code: 'FAuthx17.template' } } }],
      ['code 830', { response: { status: 500, data: { code: '830' } } }],
    ])('logs a signed-in user out once for %s', async (_n, extra) => {
      const { err } = await load()
      const e = apiErr(extra)
      await expect(err(e)).rejects.toBe(e)
      await expect(err(apiErr(extra))).rejects.toBeTruthy()
      expect(auth.logout).toHaveBeenCalledTimes(1)
      expect(bus.emit).toHaveBeenCalledWith('auth:logout', { id: 1 })
      expect(ui.errorToast).not.toHaveBeenCalled()
      vi.advanceTimersByTime(500)
      await expect(err(apiErr(extra))).rejects.toBeTruthy()
      expect(auth.logout).toHaveBeenCalledTimes(2)
    })

    it('does not log out when nobody is signed in', async () => {
      auth.isLoggedIn.mockReturnValue(false)
      const { err } = await load()
      await expect(err(apiErr({ response: { status: 401 } }))).rejects.toBeTruthy()
      expect(auth.logout).not.toHaveBeenCalled()
      expect(bus.emit).not.toHaveBeenCalled()
    })

    it('treats a public endpoint on an external uar page like a normal 401', async () => {
      vi.stubGlobal('location', { href: 'http://app/?uarToken=1', reload })
      const { err } = await load()
      await expect(
        err(apiErr({ response: { status: 401 }, config: { url: '/api/public/x' } }))
      ).rejects.toBeTruthy()
      expect(reload).not.toHaveBeenCalled()
      expect(auth.logout).toHaveBeenCalled()
    })
  })

  describe('401 on a public endpoint', () => {
    const publicErr = () => apiErr({ response: { status: 401 }, config: { url: '/api/public/x' } })

    it('clears the stored session and reloads, counting the attempt', async () => {
      window.localStorage.setItem('blob-key', 'v')
      const { err } = await load()
      err(publicErr())
      expect(window.localStorage.getItem('blob-key')).toBeNull()
      expect(window.sessionStorage.getItem('auth.public401')).toBe('1')
      expect(reload).toHaveBeenCalledTimes(1)
    })

    it('decides once per page load so a burst of 401s reloads once', async () => {
      const { err } = await load()
      err(publicErr())
      await expect(err(publicErr())).rejects.toBeTruthy()
      expect(reload).toHaveBeenCalledTimes(1)
    })

    it('gives up after three reloads in this tab', async () => {
      window.sessionStorage.setItem('auth.public401', '3')
      const { err } = await load()
      await expect(err(publicErr())).rejects.toBeTruthy()
      expect(reload).not.toHaveBeenCalled()
    })

    it('restarts counting from zero when the stored count is not a number', async () => {
      window.sessionStorage.setItem('auth.public401', 'abc')
      const { err } = await load()
      err(publicErr())
      expect(reload).toHaveBeenCalled()
    })

    it('does not reload when reloads cannot be counted', async () => {
      spyStorage(window.sessionStorage, 'getItem').mockImplementation(() => {
        throw new Error('denied')
      })
      const { err } = await load()
      await expect(err(publicErr())).rejects.toBeTruthy()
      expect(reload).not.toHaveBeenCalled()
    })

    it('gives the budget back after the page survives 30 seconds', async () => {
      const { err } = await load()
      window.sessionStorage.setItem('auth.public401', '2')
      vi.advanceTimersByTime(30000)
      expect(window.sessionStorage.getItem('auth.public401')).toBeNull()
      expect(err).toBeTruthy()
    })

    it('keeps the budget when this load already triggered a reload', async () => {
      const { err } = await load()
      err(publicErr())
      vi.advanceTimersByTime(30000)
      expect(window.sessionStorage.getItem('auth.public401')).toBe('1')
    })

    it('survives a storage that throws while clearing the budget', async () => {
      await load()
      spyStorage(window.sessionStorage, 'getItem').mockImplementation(() => {
        throw new Error('denied')
      })
      expect(() => vi.advanceTimersByTime(30000)).not.toThrow()
    })

    it('does nothing at the 30 second mark when nothing is stored', async () => {
      await load()
      const remove = spyStorage(window.sessionStorage, 'removeItem')
      vi.advanceTimersByTime(30000)
      expect(remove).not.toHaveBeenCalled()
    })
  })

  describe('other failures', () => {
    it.each([
      ['server message', { response: { status: 500, data: { userMessage: 'Boom' } } }, 'Boom'],
      ['no response', {}, 'unable_to_connect_server'],
      ['response without a message', { response: { status: 500 } }, 'unable_to_connect_server'],
      [
        'timeout',
        {
          code: 'ECONNABORTED',
          message: 'timeout of 1ms exceeded',
          response: { data: { userMessage: 'x' } },
        },
        'Request timeout reached, Please Try again',
      ],
      [
        'aborted without timeout text',
        { code: 'ECONNABORTED', message: 'aborted' },
        'unable_to_connect_server',
      ],
    ])('toasts the %s', async (_n, extra, message) => {
      const { err } = await load()
      await expect(err(apiErr(extra))).rejects.toBeTruthy()
      expect(ui.errorToast).toHaveBeenCalledWith(message)
    })

    it('uses a configured error notification with the server description when present', async () => {
      const { err } = await load()
      const notification = { error: { message: 'Failed', description: 'fallback' } }
      await expect(
        err(
          apiErr({
            response: { status: 500, data: { userMessage: 'Server said' } },
            config: { notification },
          })
        )
      ).rejects.toBeTruthy()
      expect(ui.errorNotification).toHaveBeenCalledWith({
        message: 'Failed',
        description: 'Server said',
      })
      expect(ui.errorToast).not.toHaveBeenCalled()
    })

    it('falls back to the configured description when the server sends none', async () => {
      const { err } = await load()
      const notification = { error: { message: 'Failed', description: 'fallback' } }
      await expect(
        err(apiErr({ response: { status: 500, data: {} }, config: { notification } }))
      ).rejects.toBeTruthy()
      expect(ui.errorNotification).toHaveBeenCalledWith({
        message: 'Failed',
        description: 'fallback',
      })
    })

    it('stays silent for notify:false and for cancelled requests', async () => {
      const { err } = await load()
      await expect(
        err(apiErr({ response: { status: 500 }, config: { notify: false } }))
      ).rejects.toBeTruthy()
      axiosMock.isCancel.mockReturnValue(true)
      await expect(err(apiErr({ config: { loader: false } }))).rejects.toBeTruthy()
      expect(ui.errorToast).not.toHaveBeenCalled()
    })

    it('does not touch the loader counter for loader:false failures', async () => {
      const { err } = await load()
      await expect(
        err(apiErr({ response: { status: 500 }, config: { loader: false } }))
      ).rejects.toBeTruthy()
      expect(ui.errorToast).toHaveBeenCalled()
    })
  })
})

describe('client request helpers', () => {
  it('resolves response data with a parsed filename for header-aware requests', async () => {
    const { Api } = await load()
    inst.request.mockResolvedValue({
      data: 'blob',
      headers: { 'content-disposition': "attachment; filename*=UTF-8''a%20b.txt" },
    })
    expect(await Api.get('/f', { isResponseHeader: true })).toMatchObject({
      data: 'blob',
      fileName: 'a b.txt',
    })
  })

  it.each([
    ['ASCII', 'attachment; filename="plain.csv"', 'plain.csv'],
    ['unquoted', 'attachment; filename=plain.csv', 'plain.csv'],
    ['no filename', 'inline', undefined],
  ])('reads a %s content disposition', async (_n, header, fileName) => {
    const { Api } = await load()
    inst.request.mockResolvedValue({ data: 1, headers: { 'content-disposition': header } })
    const res = await Api.get('/f', { isResponseHeader: true })
    expect(res.fileName).toBe(fileName)
  })

  it('delete surfaces a network failure to the caller', async () => {
    const { Api } = await load()
    inst.request.mockRejectedValue(new Error('net'))
    await expect(Api.delete('/x', {})).rejects.toThrow('net')
  })

  it('delete merges config data into the body with the config as metadata', async () => {
    const { Api } = await load()
    inst.request.mockResolvedValue({ data: 1, headers: {} })
    await Api.delete('/x', { data: { ids: [1] }, notify: false })
    const sent = inst.request.mock.calls[0][0]
    expect(sent).toMatchObject({ url: '/x', method: 'delete' })
    expect(sent.data).toMatchObject({ ids: [1], __metadata: { data: { ids: [1] }, notify: false } })
  })

  it('applies a per-request timeout to the shared client', async () => {
    const { Api } = await load()
    inst.request.mockResolvedValue({ data: 1, headers: {} })
    await Api.post('/x', { a: 1 }, { timeout: 5 })
    expect(inst.defaults.timeout).toBe(5)
  })
})
