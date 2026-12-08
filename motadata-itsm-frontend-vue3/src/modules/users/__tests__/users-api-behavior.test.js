import { describe, it, expect, vi, beforeEach } from 'vitest'

const h = vi.hoisted(() => ({
  api: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
  successToast: vi.fn(),
  errorToast: vi.fn(),
  infoNotification: vi.fn(),
  showFile: vi.fn(),
  isPortal: vi.fn(() => false),
  isLoggedIn: vi.fn(() => true),
  removeCachedUser: vi.fn(),
  setCachedUser: vi.fn(),
}))

vi.mock('@api', () => ({ default: h.api }))
vi.mock('@ui', () => ({ successToast: h.successToast, errorToast: h.errorToast }))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ infoNotification: h.infoNotification }),
}))
vi.mock('@data/user', () => ({
  transformUserForList: (d) => ({ ...d, list: true }),
  transformUser: (d, t) => ({ ...d, single: t }),
  transformUserForServer: (d) => ({ ...d, forServer: true }),
  transformSuperAdminForServer: (d) => d,
  transformUserForVuex: (d) => ({ ...d, vuex: true }),
}))
vi.mock('@data/report', () => ({
  transformExportGridDataForServer: (d) => ({ exp: d }),
  transformDownloadForServer: (d) => ({ dl: d }),
}))
vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: (quals) => ({ flat: quals }),
  buildNameFilterQuery: (name, op) => ({ name, op }),
  buildRelationalQualificationStructure: (field, op, value) => ({ field, op, value }),
  transformBatchQualForServer: (quals, op) => ({ batch: quals, op }),
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (k) => k,
  getRootPluaralTranslator: () => (k) => k,
  getModuleTranslator: () => (k) => k,
}))
vi.mock('@utils/auth', () => ({ isPortalLogin: h.isPortal, isLoggedIn: h.isLoggedIn }))
vi.mock('../config', () => ({ default: { translationKey: 'users-module' } }))
vi.mock('@utils/notification-helpers', () => ({ showFileGenerationNotification: h.showFile }))
vi.mock('@/state/user/helpers', () => ({
  useUserCacheMethods: () => ({
    fetchCachedUser: vi.fn(),
    setCachedUser: h.setCachedUser,
    removeCachedUser: h.removeCachedUser,
  }),
}))

import * as usersApi from '../users-api'

const quals = (call) => call[1].qualDetails?.flat
const eq = (field, value, op = 'equal') => ({ field, op, value })

beforeEach(() => {
  vi.clearAllMocks()
  h.isPortal.mockReturnValue(false)
  h.isLoggedIn.mockReturnValue(true)
  h.api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
  h.api.patch.mockResolvedValue({})
  h.api.get.mockResolvedValue({ id: 5 })
  h.api.delete.mockResolvedValue({})
})

const listFilterCases = {
  verified: [{ verified: true }, [eq('verified', true)]],
  unverified: [{ unverified: true }, [eq('verified', false)]],
  cxoUser: [{ cxoUser: true }, [eq('cxoUser', true), eq('cxoUser', false)]],
  onlyCxoUser: [{ onlyCxoUser: true }, [eq('cxoUser', true)]],
  blocked: [{ blocked: true }, [eq('disabled', true)]],
  unblocked: [{ unblocked: true }, [eq('disabled', false)]],
  archivedAndUnarchived: [
    { archivedAndUnarchived: true },
    [eq('removed', true), eq('removed', false)],
  ],
  ids: [{ ids: [1, 2] }, [eq('id', [1, 2], 'in')]],
  excludedIds: [{ excludedIds: [3] }, [eq('id', [3], 'not_in')]],
  name: [{ name: 'bob' }, [{ name: 'bob', op: undefined }]],
  selectedName: [{ selectedName: 'bob' }, [{ name: 'bob', op: undefined }]],
}

describe.each([
  [
    'getUsersApi',
    (f, extra) => usersApi.getUsersApi('technician', f, ...extra),
    'technician/search/byqual',
  ],
  [
    'getUsersSeatchByQualApi',
    (f, extra) => usersApi.getUsersSeatchByQualApi('technician', f, ...extra),
    'technician/user-management/search/byqual',
  ],
])('%s', (_, call, url) => {
  it.each(Object.entries(listFilterCases))(
    'filter %s becomes the qualification',
    async (_k, [filters, expected]) => {
      await call(filters, [])
      expect(h.api.post.mock.calls[0][0]).toBe(url)
      expect(quals(h.api.post.mock.calls[0])).toEqual(expected)
    }
  )

  it('sends no qualification for empty filters and defaults the page size to 1000', async () => {
    const res = await call({}, [])
    const [, body, opts] = h.api.post.mock.calls[0]
    expect(body.qualDetails).toBeUndefined()
    expect(opts.params).toEqual({ offset: 0, size: 1000 })
    expect(res).toEqual({ items: [{ id: 1, list: true }], total: 1 })
  })

  it('keeps search criteria quals, honours limit 0 and offset, and tolerates an empty list', async () => {
    h.api.post.mockResolvedValue({ totalCount: 0 })
    const res = await call({ name: '' }, [{ quals: [{ q: 1 }] }, 0, 20, { extra: 'y' }])
    const [, body, opts] = h.api.post.mock.calls[0]
    expect(body.qualDetails.flat).toEqual([{ q: 1 }])
    expect(opts.params).toEqual({ offset: 20, size: 0, extra: 'y' })
    expect(res).toEqual({ items: [], total: 0 })
  })

  it('archived filter', async () => {
    await call({ archived: true }, [])
    const q = quals(h.api.post.mock.calls[0])
    expect(q[0]).toEqual(eq('removed', true))
    expect(q.length).toBe(url.includes('user-management') ? 2 : 1)
    if (url.includes('user-management')) {
      expect(q[1]).toEqual(eq('anonymizeStatus', ['requested', 'completed', 'failed'], 'not_in'))
    }
  })
})

describe('getUsersSeatchByQualApi anonymized', () => {
  it('requires removed plus an anonymize status', async () => {
    await usersApi.getUsersSeatchByQualApi('technician', { anonymized: true }, null)
    expect(quals(h.api.post.mock.calls[0])).toEqual([
      eq('removed', true),
      eq('anonymizeStatus', ['requested', 'completed', 'failed'], 'in'),
    ])
  })
})

describe('getUsersPublicApi', () => {
  it.each([
    [{ verified: 1 }, [eq('verified', true)]],
    [{ unverified: 1 }, [eq('verified', false)]],
    [{ archived: 1 }, [eq('removed', true)]],
    [{ archivedAndUnarchived: 1 }, [eq('removed', true), eq('removed', false)]],
    [{ ids: [9] }, [eq('id', [9], 'in')]],
    [{ name: 'a', selectedName: 'b' }, [{ name: 'a' }, { name: 'b' }]],
  ])('maps %j', async (filters, expected) => {
    await usersApi.getUsersPublicApi('x', filters)
    expect(h.api.post.mock.calls[0][0]).toBe('/user/search/byqual')
    expect(quals(h.api.post.mock.calls[0])).toMatchObject(expected)
  })

  it('uses the cportal path on portal login', async () => {
    h.isPortal.mockReturnValue(true)
    await usersApi.getUsersPublicApi('x', {})
    expect(h.api.post.mock.calls[0][0]).toBe('/cportal/user/search/byqual')
  })

  it('skips the request for guests', async () => {
    h.isLoggedIn.mockReturnValue(false)
    await expect(usersApi.getUsersPublicApi('x', {})).resolves.toEqual({ items: [], total: 0 })
    expect(h.api.post).not.toHaveBeenCalled()
  })

  it('omits qualification when there are no filters', async () => {
    await usersApi.getUsersPublicApi('x', {}, undefined, 5, 10)
    const [, body, opts] = h.api.post.mock.calls[0]
    expect(body.qualDetails).toBeUndefined()
    expect(opts.params).toEqual({ offset: 10, size: 5 })
  })
})

describe('getRequestersApi', () => {
  it.each([
    [false, '/requester/search'],
    [true, '/public/requester/search'],
  ])('publicApi=%s posts to %s', async (isPublic, url) => {
    await usersApi.getRequestersApi(isPublic, {})
    expect(h.api.post.mock.calls[0][0]).toBe(url)
  })

  it.each([
    [{ selectedName: ['a', 'b'] }, [{ name: ['a', 'b'], op: 'in' }]],
    [{ selectedName: 'a' }, [{ name: 'a' }]],
    [{ archivedAndUnarchived: 1 }, [eq('removed', true), eq('removed', false)]],
    [{ ids: [1] }, [eq('id', [1], 'in')]],
    [{ ids: [] }, undefined],
    [{ allowToLogin: false }, [eq('allowToLogin', false)]],
    [{ excludedIds: [4] }, [eq('id', [4], 'not_in')]],
    [{ excludedIds: [] }, undefined],
    [{ cxoUser: 1 }, [eq('cxoUser', true), eq('cxoUser', false)]],
  ])('maps %j', async (filters, expected) => {
    await usersApi.getRequestersApi(false, filters)
    if (expected) expect(quals(h.api.post.mock.calls[0])).toMatchObject(expected)
    else expect(h.api.post.mock.calls[0][1].qualDetails).toBeUndefined()
  })

  describe('batched id lookup', () => {
    it('coalesces concurrent lookups into one request and returns only each caller ids', async () => {
      h.api.post.mockResolvedValue({ objectList: [{ id: 1 }, { id: 2 }, { id: 3 }], totalCount: 3 })
      const [a, b] = await Promise.all([
        usersApi.getRequestersApi(false, { ids: [1, 2] }, 10, 0, {}, true),
        usersApi.getRequestersApi(false, { ids: [2, 3] }, 10, 0, {}, true),
      ])
      expect(h.api.post).toHaveBeenCalledTimes(1)
      expect(quals(h.api.post.mock.calls[0])).toEqual([eq('id', [1, 2, 3], 'in')])
      expect(a.items.map((i) => i.id)).toEqual([1, 2])
      expect(b).toMatchObject({ total: 2 })
    })

    it('rejects every waiter when the merged request fails', async () => {
      h.api.post.mockRejectedValue(new Error('boom'))
      const results = await Promise.allSettled([
        usersApi.getRequestersApi(false, { ids: [1] }, 10, 0, { k: undefined }, true),
        usersApi.getRequestersApi(false, { ids: [2] }, 10, 0, { k: undefined }, true),
      ])
      expect(results.map((r) => r.status)).toEqual(['rejected', 'rejected'])
      expect(h.api.post).toHaveBeenCalledTimes(1)
    })

    it.each([
      ['a later page', { ids: [1] }, 5],
      ['a name search', { ids: [1], name: 'x' }, 0],
      ['a selected-name search', { ids: [1], selectedName: 'x' }, 0],
      ['no ids', { ids: [] }, 0],
    ])('skips batching for %s', async (_n, filters, offset) => {
      await usersApi.getRequestersApi(false, filters, 10, offset, {}, true)
      expect(h.api.post).toHaveBeenCalledTimes(1)
    })
  })
})

describe('bulk actions toasts and failures', () => {
  const failer = { failerIds: { 7: { userMessage: 'nope' } } }

  it.each([
    ['one', [1], 'restored_successfully'],
    ['many', [1, 2], 'restored_successfully_multiple'],
  ])('restoreUsersApi %s', async (_n, ids, key) => {
    h.api.patch.mockResolvedValue({ successIds: ids, ...failer })
    const res = await usersApi.restoreUsersApi('technician', [1], { a: 1 }, false)
    expect(h.api.patch.mock.calls[0][1]).toEqual({ userIds: [1], updateMap: { a: 1 } })
    expect(h.successToast.mock.calls[0][0]).toContain(key)
    expect(h.successToast.mock.calls[0][0].startsWith(String(ids.length))).toBe(true)
    expect(res.failed).toEqual([{ id: 7, message: 'nope' }])
  })

  it('restoreUsersApi omits updateMap for empty data and count when ignoreCount', async () => {
    h.api.patch.mockResolvedValue({ successIds: [1] })
    await usersApi.restoreUsersApi('technician', [1], {}, true)
    expect(h.api.patch.mock.calls[0][1]).toEqual({ userIds: [1] })
    expect(h.successToast.mock.calls[0][0].trim().startsWith('restored')).toBe(true)
  })

  it('restoreUsersApi stays quiet when nothing succeeded', async () => {
    h.api.patch.mockResolvedValue({})
    expect(await usersApi.restoreUsersApi('technician', [1])).toEqual({ failed: [] })
    expect(h.successToast).not.toHaveBeenCalled()
  })

  it.each([
    [true, 1, 'blocked_successfully'],
    [true, 2, 'blocked_successfully_multiple'],
    [false, 1, 'unblocked_successfully'],
    [false, 2, 'unblocked_successfully_multiple'],
  ])('blockUsersApi isBlock=%s count=%s', async (isBlock, n, key) => {
    h.api.patch.mockResolvedValue({ successIds: Array(n).fill(1), ...failer })
    const res = await usersApi.blockUsersApi('technician', [1], isBlock)
    expect(h.api.patch.mock.calls[0][2]).toEqual({ params: { isBlock } })
    expect(h.successToast.mock.calls[0][0]).toContain(key)
    expect(res.failed).toHaveLength(1)
  })

  it('blockUsersApi does not toast for an undefined block flag or empty success', async () => {
    h.api.patch.mockResolvedValue({ successIds: [1] })
    await usersApi.blockUsersApi('technician', [1], undefined)
    h.api.patch.mockResolvedValue({})
    await usersApi.blockUsersApi('technician', [1], true)
    expect(h.successToast).not.toHaveBeenCalled()
  })

  it.each([
    ['requester', 'convert_to_technician_successfully'],
    ['technician', 'convert_to_requester_successfully'],
  ])('bulkConvertUsersApi from %s', async (type, msg) => {
    h.api.patch.mockResolvedValue({ successIds: [1], ...failer })
    const res = await usersApi.bulkConvertUsersApi(type, [1], 'technician')
    expect(h.api.patch.mock.calls[0][0]).toBe('/user/bulk/convert/technician')
    expect(h.successToast).toHaveBeenCalledWith(msg)
    expect(res.failed).toHaveLength(1)
  })

  it('bulkConvertUsersApi without successes does not toast', async () => {
    h.api.patch.mockResolvedValue({})
    expect(await usersApi.bulkConvertUsersApi('requester', [1], 'technician')).toEqual({
      failed: [],
    })
    expect(h.successToast).not.toHaveBeenCalled()
  })

  it.each([
    [
      'bulkUpdateApi',
      (ids) => usersApi.bulkUpdateApi('technician', ids, { a: 1 }),
      'data_cleared_successfully',
      '/user/bulk/update',
    ],
    [
      'bulkUpdateAnonymizeApi',
      (ids) => usersApi.bulkUpdateAnonymizeApi('technician', ids, { a: 1 }),
      'user_anonymize_requested',
      '/user/bulk/update',
    ],
    [
      'bulkUpdateUserApi',
      (ids) => usersApi.bulkUpdateUserApi('technician', ids, { a: 1 }),
      'updated_successfully',
      'technician/bulk/update',
    ],
  ])('%s', async (_n, run, key, url) => {
    h.api.patch.mockResolvedValue({ successIds: [1, 2], ...failer })
    const res = await run([1, 2])
    expect(h.api.patch.mock.calls[0][0]).toBe(url)
    expect(h.api.patch.mock.calls[0][1]).toMatchObject({ objectIds: [1, 2], updateMap: { a: 1 } })
    expect(h.successToast.mock.calls[0][0]).toContain(key)
    expect(res.failed).toEqual([{ id: 7, message: 'nope' }])

    h.successToast.mockClear()
    h.api.patch.mockResolvedValue({})
    expect(await run([1])).toEqual({ failed: [] })
    expect(h.successToast).not.toHaveBeenCalled()
  })

  it('bulkUpdateApi and anonymize drop the count when ignoreCount', async () => {
    h.api.patch.mockResolvedValue({ successIds: [1] })
    await usersApi.bulkUpdateApi('technician', [1], {}, true)
    await usersApi.bulkUpdateAnonymizeApi('technician', [1], {}, true)
    h.successToast.mock.calls.forEach(([m]) => expect(m).not.toMatch(/^\d/))
  })

  it('bulkUpdateUserApi sends append flags only when truthy', async () => {
    await usersApi.bulkUpdateUserApi('requester', [1], {}, { appendGroups: 1 })
    await usersApi.bulkUpdateUserApi('requester', [1], {})
    expect(h.api.patch.mock.calls[0][1]).toMatchObject({ appendGroups: true, appendRoles: false })
    expect(h.api.patch.mock.calls[1][1]).toMatchObject({ appendGroups: false, appendRoles: false })
  })

  it.each([
    [[1], 'archived_successfully'],
    [[1, 2], 'archived_successfully_multiple'],
  ])('bulkDeleteUserApi %j evicts caches and toasts', async (ids, key) => {
    h.api.delete.mockResolvedValue({ successIds: ids, ...failer })
    const res = await usersApi.bulkDeleteUserApi('technician', ids)
    expect(h.api.delete.mock.calls[0][1]).toEqual({ data: { userIds: ids } })
    ids.forEach((id) => expect(h.removeCachedUser).toHaveBeenCalledWith(id))
    expect(h.successToast.mock.calls[0][0]).toContain(key)
    expect(res.failed).toHaveLength(1)
  })

  it('bulkDeleteUserApi with no successes is silent', async () => {
    expect(await usersApi.bulkDeleteUserApi('technician', [1])).toEqual({ failed: [] })
    expect(h.removeCachedUser).not.toHaveBeenCalled()
    expect(h.successToast).not.toHaveBeenCalled()
  })
})

describe('single-user calls', () => {
  it('createUserApi posts the transformed payload and transforms the response', async () => {
    h.api.post.mockResolvedValue({ id: 2 })
    const res = await usersApi.createUserApi('technician', { name: 'n' })
    expect(h.api.post.mock.calls[0][0]).toBe('technician')
    expect(h.api.post.mock.calls[0][1]).toEqual({ name: 'n', forServer: true })
    expect(res).toMatchObject({ id: 2 })
  })

  it('getUserApi / getUserByIdApi use different endpoints', async () => {
    await usersApi.getUserApi('technician', 4)
    await usersApi.getUserByIdApi('technician', 4)
    expect(h.api.get.mock.calls[0][0]).toMatch(/^technician\/[^/]+$/)
    expect(h.api.get.mock.calls[1][0]).toMatch(/^technician\/user-management\/[^/]+$/)
  })

  it.each([
    ['updateUserApi', (n) => usersApi.updateUserApi('technician', { id: 4 }, n)],
    ['updateUserPartiallyApi', (n) => usersApi.updateUserPartiallyApi('technician', { id: 4 }, n)],
  ])(
    '%s targets /cportal when in the portal, otherwise by id, and caches the result',
    async (_n, run) => {
      await run()
      expect(h.api.patch.mock.calls[0][0]).toMatch(/^\/technician\/.+/)
      h.isPortal.mockReturnValue(true)
      await run('custom message')
      expect(h.api.patch.mock.calls[1][0]).toBe('/cportal/technician')
      expect(h.api.patch.mock.calls[1][2].message).toBe('custom message')
      expect(h.api.patch.mock.calls[0][2].message).toBe('updated_successfully')
      expect(h.setCachedUser).toHaveBeenCalledTimes(2)
    }
  )

  it('updateUserProfileApi respects notify and the portal prefix', async () => {
    await usersApi.updateUserProfileApi('technician', { id: 1 }, undefined, false)
    h.isPortal.mockReturnValue(true)
    await usersApi.updateUserProfileApi('technician', { id: 1 }, 'm')
    expect(h.api.patch.mock.calls[0][0]).toBe('/user/profilesetting')
    expect(h.api.patch.mock.calls[0][2].notify).toBe(false)
    expect(h.api.patch.mock.calls[1][0]).toBe('/cportal/user/profilesetting')
    expect(h.api.patch.mock.calls[1][2]).toMatchObject({ notify: true, message: 'm' })
  })

  it('convertUserApi and deleteUserApi evict the cached user', async () => {
    await usersApi.convertUserApi('technician', { id: 3, userType: 'requester' })
    await usersApi.deleteUserApi('technician', 3)
    expect(h.api.get.mock.calls[0][0]).toMatch(/\/convert\/requester$/)
    expect(h.removeCachedUser).toHaveBeenCalledTimes(2)
  })

  it('thin wrappers hit the expected endpoints', async () => {
    await usersApi.unLockUserApi(1)
    await usersApi.sendVerificationEmailApi(1)
    await usersApi.getActiveTechniciansApi()
    await usersApi.userMfaReserApi(1)
    await usersApi.mfaRegenerateRecoveyCodeApi('tok')
    await usersApi.changeSuperAdmin({ id: 1 })
    expect(h.api.get.mock.calls.map((c) => c[0])).toEqual([
      expect.stringMatching(/\/user\/.+\/unlock$/),
      expect.stringMatching(/^\/requester\/sendactivation\/email\//),
      '/technician/active/list',
    ])
    expect(h.api.post.mock.calls[1][2]).toEqual({ headers: { Authorization: 'Bearer tok' } })
    expect(h.api.post.mock.calls[2][0]).toBe('/convert/superadmin')
  })
})

describe('searchUserByEmailApi', () => {
  it.each([
    [{ name: 'a' }, [{ name: 'a' }]],
    [{ selectedName: ['a'] }, [{ name: ['a'], op: 'in' }]],
    [{ selectedName: 'a' }, [{ name: 'a' }]],
    [{ archivedAndUnarchived: 1 }, [eq('removed', true), eq('removed', false)]],
    [{ ids: [1] }, [eq('id', [1], 'in')]],
    [{ allowToLogin: true }, [eq('allowToLogin', true)]],
    [{ excludedIds: [2] }, [eq('id', [2], 'not_in')]],
    [{ cxoUser: 1 }, [eq('cxoUser', true), eq('cxoUser', false)]],
  ])('maps %j', async (filters, expected) => {
    h.api.post.mockResolvedValue([{ id: 1 }])
    await usersApi.searchUserByEmailApi(false, filters, 'a b', true, { x: 1 })
    expect(quals(h.api.post.mock.calls[0])).toMatchObject(expected)
    expect(h.api.post.mock.calls[0][2]).toEqual({ params: { x: 1 } })
  })

  it('encodes the query, switches to the public path and tolerates a null response', async () => {
    h.api.post.mockResolvedValue(null)
    const res = await usersApi.searchUserByEmailApi(true, {}, 'a b&c')
    expect(h.api.post.mock.calls[0][0]).toBe(
      '/public/requester/search/email?fullObject=true&query=a%20b%26c'
    )
    expect(h.api.post.mock.calls[0][1].qualDetails).toBeUndefined()
    expect(res).toEqual({ items: [], responseSearchTerm: 'a b&c' })
  })

  it('transforms hits for the store', async () => {
    h.api.post.mockResolvedValue([{ id: 1 }])
    const res = await usersApi.searchUserByEmailApi(false, {}, 'x')
    expect(res.items).toEqual([{ id: 1, vuex: true }])
  })
})

describe('exportUsersApi', () => {
  it.each([
    [{ name: 'a' }, [{ name: 'a' }]],
    [{ verified: 1 }, [eq('verified', true)]],
    [{ unverified: 1 }, [eq('verified', false)]],
    [{ archived: 1 }, [eq('removed', true)]],
    [{ blocked: 1 }, [eq('disabled', true)]],
    [{ unblocked: 1 }, [eq('disabled', false)]],
    [{ archivedAndUnarchived: 1 }, [eq('removed', true), eq('removed', false)]],
  ])('maps %j', async (filters, expected) => {
    await usersApi.exportUsersApi(filters, { quals: [{ q: 0 }] }, { model: 'technician' })
    const body = h.api.post.mock.calls[0][1]
    expect(body.qualification.flat).toEqual([{ q: 0 }, ...expected])
    expect(h.api.post.mock.calls[0][0]).toBe('/analytics/export/griddata')
  })

  it('omits qualification when nothing applies', async () => {
    await usersApi.exportUsersApi({}, null, { model: 'technician' })
    expect(h.api.post.mock.calls[0][1].qualification).toBeUndefined()
  })
})

describe('getManagersApi', () => {
  it('builds a name-or-email qualification only when a name filter exists', async () => {
    h.api.post.mockResolvedValue({ totalCount: 0 })
    const none = await usersApi.getManagersApi(1, {})
    expect(h.api.post.mock.calls[0][1].qualDetails).toBeUndefined()
    expect(none).toEqual({ items: [], total: 0 })

    await usersApi.getManagersApi(1, { name: 'bob', selectedName: [1, 2] }, 5, 10, { z: 1 })
    const [, body, opts] = h.api.post.mock.calls[1]
    expect(body.qualDetails.flat).toEqual([
      { batch: [{ name: 'bob', op: undefined }, eq('email', 'bob', 'contains')], op: 'or' },
      { name: [1, 2], op: 'in' },
    ])
    expect(opts.params).toEqual({ offset: 10, size: 5, z: 1 })
  })

  it('searches by selected name alone', async () => {
    await usersApi.getManagersApi(1, { selectedName: [9] })
    expect(h.api.post.mock.calls[0][1].qualDetails.flat).toEqual([{ name: [9], op: 'in' }])
  })

  it('ignores an empty selectedName list', async () => {
    await usersApi.getManagersApi(1, { name: 'x', selectedName: [] })
    expect(h.api.post.mock.calls[0][1].qualDetails.flat).toHaveLength(1)
  })
})

describe('downloadUsersApi', () => {
  const run = (filters = {}, data = {}) => usersApi.downloadUsersApi('technician', filters, data)

  it.each([
    [{ verified: 1 }, [eq('verified', true)]],
    [{ unverified: 1 }, [eq('verified', false)]],
    [{ archived: 1 }, [eq('removed', true)]],
    [{ blocked: 1 }, [eq('disabled', true)]],
    [{ unblocked: 1 }, [eq('disabled', false)]],
    [{ archivedAndUnarchived: 1 }, [eq('removed', true), eq('removed', false)]],
  ])('maps %j and notifies on success', async (filters, expected) => {
    h.api.post.mockResolvedValue({ ref: 1 })
    await run(filters, { qualification: { quals: [{ q: 0 }] } })
    expect(h.api.post.mock.calls[0][0]).toBe('analytics/download/technician/list')
    expect(h.api.post.mock.calls[0][1].dl.qualification.flat).toEqual([{ q: 0 }, ...expected])
    expect(h.showFile).toHaveBeenCalledWith(
      h.infoNotification,
      expect.any(String),
      { ref: 1 },
      expect.any(Object),
      'info-notification'
    )
  })

  it('toasts on throttling', async () => {
    h.api.post.mockRejectedValue({ response: { status: 429 } })
    await run()
    expect(h.errorToast).toHaveBeenCalledWith('too_many_download_process_requests')
  })

  it('surfaces the server message on a 500 with a blob body', async () => {
    h.api.post.mockRejectedValue({
      response: { status: 500, data: JSON.stringify({ userMessage: 'server said no' }) },
    })
    await run()
    await vi.waitFor(() => expect(h.errorToast).toHaveBeenCalledWith('server said no'))
  })

  it.each([[{ response: { status: 404 } }], [{}]])('ignores other failures %j', async (err) => {
    h.api.post.mockRejectedValue(err)
    await run()
    expect(h.errorToast).not.toHaveBeenCalled()
  })
})
