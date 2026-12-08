import { describe, it, expect, vi, beforeEach } from 'vitest'

const { mockApi } = vi.hoisted(() => ({
  mockApi: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

const { mockSuccessToast, mockErrorToast, mockInfoNotification } = vi.hoisted(() => ({
  mockSuccessToast: vi.fn(),
  mockErrorToast: vi.fn(),
  mockInfoNotification: vi.fn(),
}))

const {
  mockTransformUserForList,
  mockTransformUser,
  mockTransformUserForServer,
  mockTransformSuperAdminForServer,
  mockTransformUserForVuex,
} = vi.hoisted(() => ({
  mockTransformUserForList: vi.fn((d) => ({ ...d, list: true })),
  mockTransformUser: vi.fn((d) => ({ ...d, single: true })),
  mockTransformUserForServer: vi.fn((d) => ({ ...d, forServer: true })),
  mockTransformSuperAdminForServer: vi.fn((d) => ({ ...d, saForServer: true })),
  mockTransformUserForVuex: vi.fn((d) => ({ ...d, forVuex: true })),
}))

const { mockTransformExportGridDataForServer, mockTransformDownloadForServer } = vi.hoisted(() => ({
  mockTransformExportGridDataForServer: vi.fn((d) => ({ ...d, exportForServer: true })),
  mockTransformDownloadForServer: vi.fn((d) => ({ ...d, downloadForServer: true })),
}))

const { mockBuildFlat, mockBuildName, mockBuildRel, mockTransformBatchQual } = vi.hoisted(() => ({
  mockBuildFlat: vi.fn((quals) => ({ flat: quals })),
  mockBuildName: vi.fn((name, op) => ({ nameQual: { name, op } })),
  mockBuildRel: vi.fn((field, op, value) => ({ relQual: { field, op, value } })),
  mockTransformBatchQual: vi.fn((quals, op) => ({ batch: quals, op })),
}))

const { mockGetRootTranslator, mockGetRootPluaralTranslator, mockGetModuleTranslator } = vi.hoisted(
  () => ({
    mockGetRootTranslator: vi.fn(() => (key) => key),
    mockGetRootPluaralTranslator: vi.fn(() => (key) => key),
    mockGetModuleTranslator: vi.fn(() => (key) => key),
  })
)

const { mockIsPortalLogin, mockIsLoggedIn } = vi.hoisted(() => ({
  mockIsPortalLogin: vi.fn(() => false),
  mockIsLoggedIn: vi.fn(() => true),
}))

const { mockShowFileGenerationNotification } = vi.hoisted(() => ({
  mockShowFileGenerationNotification: vi.fn(),
}))

vi.mock('@api', () => ({ default: mockApi }))
vi.mock('@ui', () => ({ successToast: mockSuccessToast, errorToast: mockErrorToast }))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ infoNotification: mockInfoNotification }),
}))
vi.mock('@data/user', () => ({
  transformUserForList: mockTransformUserForList,
  transformUser: mockTransformUser,
  transformUserForServer: mockTransformUserForServer,
  transformSuperAdminForServer: mockTransformSuperAdminForServer,
  transformUserForVuex: mockTransformUserForVuex,
}))
vi.mock('@data/report', () => ({
  transformExportGridDataForServer: mockTransformExportGridDataForServer,
  transformDownloadForServer: mockTransformDownloadForServer,
}))
vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: mockBuildFlat,
  buildNameFilterQuery: mockBuildName,
  buildRelationalQualificationStructure: mockBuildRel,
  transformBatchQualForServer: mockTransformBatchQual,
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: mockGetRootTranslator,
  getRootPluaralTranslator: mockGetRootPluaralTranslator,
  getModuleTranslator: mockGetModuleTranslator,
}))
vi.mock('@utils/auth', () => ({ isPortalLogin: mockIsPortalLogin, isLoggedIn: mockIsLoggedIn }))
vi.mock('../config', () => ({
  default: { translationKey: 'users-module' },
}))
vi.mock('@utils/notification-helpers', () => ({
  showFileGenerationNotification: mockShowFileGenerationNotification,
}))

const { mockFetchCachedUser, mockSetCachedUser, mockRemoveCachedUser } = vi.hoisted(() => ({
  mockFetchCachedUser: vi.fn(),
  mockSetCachedUser: vi.fn(),
  mockRemoveCachedUser: vi.fn(),
}))
vi.mock('@/state/user/helpers', () => ({
  useUserCacheMethods: () => ({
    fetchCachedUser: mockFetchCachedUser,
    setCachedUser: mockSetCachedUser,
    removeCachedUser: mockRemoveCachedUser,
  }),
}))

import {
  getUsersApi,
  getUsersExtendedInfoApi,
  getUsersSeatchByQualApi,
  getUsersPublicApi,
  getRequestersApi,
  restoreUsersApi,
  blockUsersApi,
  bulkConvertUsersApi,
  createUserApi,
  changeSuperAdmin,
  getUserApi,
  getUserByIdApi,
  unLockUserApi,
  getGlobalUserApi,
  updateUserApi,
  updateUserProfileApi,
  updateUserPartiallyApi,
  convertUserApi,
  deleteUserApi,
  bulkDeleteUserApi,
  sendVerificationEmailApi,
  searchUserByEmailApi,
  exportUsersApi,
  getManagersApi,
  getActiveTechniciansApi,
  userMfaReserApi,
  mfaRegenerateRecoveyCodeApi,
  bulkUpdateApi,
  bulkUpdateUserApi,
  bulkUpdateAnonymizeApi,
  downloadUsersApi,
} from '../users-api'
import { encodePublicId } from '@utils/public-id-codec'

describe('users-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockIsPortalLogin.mockReturnValue(false)
    mockIsLoggedIn.mockReset()
    mockIsLoggedIn.mockReturnValue(true)
  })

  describe('createUserApi', () => {
    it('POSTs {type} with transformed payload and transforms response', async () => {
      mockApi.post.mockResolvedValue({ id: 1 })
      const r = await createUserApi('requester', { name: 'A' })
      expect(mockApi.post.mock.calls[0][0]).toBe('requester')
      expect(mockApi.post.mock.calls[0][1]).toMatchObject({ forServer: true })
      expect(r).toMatchObject({ single: true })
    })
  })

  describe('changeSuperAdmin', () => {
    it('POSTs /convert/superadmin with transformed payload', async () => {
      mockApi.post.mockResolvedValue({})
      await changeSuperAdmin({ id: 1 })
      expect(mockApi.post.mock.calls[0][0]).toBe('/convert/superadmin')
      expect(mockApi.post.mock.calls[0][1]).toMatchObject({ saForServer: true })
    })
  })

  describe('getUserApi', () => {
    it('GETs {type}/{id} with params and transforms with type context', async () => {
      mockApi.get.mockResolvedValue({ id: 5 })
      await getUserApi('technician', 5, { lang: 'en' })
      expect(mockApi.get).toHaveBeenCalledWith('technician/5', { lang: 'en' })
      expect(mockTransformUser).toHaveBeenCalledWith({ id: 5 }, 'technician')
    })

    it('encodes the id before putting it in the path', async () => {
      mockApi.get.mockResolvedValue({ id: 5 })
      await getUserApi('technician', 5)
      expect(encodePublicId).toHaveBeenCalledWith(5)
    })

    it('GETs /cportal/user/{id} for a requester on the support portal', async () => {
      mockIsPortalLogin.mockReturnValue(true)
      mockApi.get.mockResolvedValue({ id: 5 })
      await getUserApi('requester', 5, { notify: false })
      expect(mockApi.get).toHaveBeenCalledWith('/cportal/user/5', { notify: false })
      expect(mockTransformUser).toHaveBeenCalledWith({ id: 5 }, 'requester')
    })

    it('GETs /cportal/technician/{id} for a technician on the support portal', async () => {
      mockIsPortalLogin.mockReturnValue(true)
      mockApi.get.mockResolvedValue({ id: 5 })
      await getUserApi('technician', 5)
      expect(mockApi.get).toHaveBeenCalledWith('/cportal/technician/5', {})
    })
  })

  describe('getUserByIdApi', () => {
    it('GETs {type}/user-management/{id} with params and transforms with type context', async () => {
      mockApi.get.mockResolvedValue({ id: 5 })
      await getUserByIdApi('technician', 5, { lang: 'en' })
      expect(mockApi.get).toHaveBeenCalledWith('technician/user-management/5', { lang: 'en' })
      expect(mockTransformUser).toHaveBeenCalledWith({ id: 5 }, 'technician')
    })

    it('defaults params to an empty object', async () => {
      mockApi.get.mockResolvedValue({ id: 6 })
      await getUserByIdApi('requester', 6)
      expect(mockApi.get).toHaveBeenCalledWith('requester/user-management/6', {})
    })

    it('encodes the id before putting it in the path', async () => {
      mockApi.get.mockResolvedValue({ id: 5 })
      await getUserByIdApi('technician', 5)
      expect(encodePublicId).toHaveBeenCalledWith(5)
    })
  })

  describe('unLockUserApi', () => {
    it('GETs /user/{id}/unlock', async () => {
      mockApi.get.mockResolvedValue({})
      await unLockUserApi(7)
      expect(mockApi.get).toHaveBeenCalledWith('/user/7/unlock')
      expect(encodePublicId).toHaveBeenCalledWith(7)
    })
  })

  describe('getGlobalUserApi', () => {
    it('delegates to fetchCachedUser with id and additionalParams', async () => {
      mockFetchCachedUser.mockResolvedValue({ id: 9, single: true })
      const result = await getGlobalUserApi(9, { extra: 'x' })
      expect(mockFetchCachedUser).toHaveBeenCalledWith(9, { extra: 'x' })
      expect(result).toMatchObject({ id: 9, single: true })
    })

    it('works with no additionalParams', async () => {
      mockFetchCachedUser.mockResolvedValue({ id: 3 })
      await getGlobalUserApi(3)
      expect(mockFetchCachedUser).toHaveBeenCalledWith(3, {})
    })
  })

  describe('updateUserApi', () => {
    it('PATCHes {type}/{id} when not portal login', async () => {
      mockIsPortalLogin.mockReturnValue(false)
      mockApi.patch.mockResolvedValue({ id: 5 })
      await updateUserApi('technician', { id: 5, name: 'X' })
      expect(mockApi.patch.mock.calls[0][0]).toBe('/technician/5')
    })

    it('PATCHes /cportal/{type} (no id segment) when portal login', async () => {
      mockIsPortalLogin.mockReturnValue(true)
      mockApi.patch.mockResolvedValue({ id: 5 })
      await updateUserApi('requester', { id: 5, name: 'X' })
      expect(mockApi.patch.mock.calls[0][0]).toBe('/cportal/requester')
    })

    it('uses provided message override', async () => {
      mockApi.patch.mockResolvedValue({})
      await updateUserApi('technician', { id: 5 }, 'custom message')
      expect(mockApi.patch.mock.calls[0][2].message).toBe('custom message')
    })
  })

  describe('updateUserPartiallyApi', () => {
    it('PATCHes with raw data (no transform) and notify=false', async () => {
      mockApi.patch.mockResolvedValue({})
      await updateUserPartiallyApi('technician', { id: 5, partial: true })
      expect(mockApi.patch.mock.calls[0][1]).toEqual({ id: 5, partial: true })
      expect(mockApi.patch.mock.calls[0][2].notify).toBe(false)
    })
  })

  describe('convertUserApi', () => {
    it('GETs /user/{id}/convert/{userType}', async () => {
      mockApi.get.mockResolvedValue({})
      await convertUserApi('technician', { id: 5, userType: 'requester' })
      expect(mockApi.get).toHaveBeenCalledWith(
        '/user/5/convert/requester',
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })

  describe('deleteUserApi', () => {
    it('DELETEs {type}/{id} with archived message', async () => {
      mockApi.delete.mockResolvedValue({})
      await deleteUserApi('requester', 7)
      expect(mockApi.delete).toHaveBeenCalledWith(
        'requester/7',
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })

  describe('bulkDeleteUserApi', () => {
    it('DELETEs {type}/bulk/delete with userIds payload', async () => {
      mockApi.delete.mockResolvedValue({ successIds: [1, 2], failerIds: {} })
      await bulkDeleteUserApi('requester', [1, 2])
      expect(mockApi.delete).toHaveBeenCalledWith('requester/bulk/delete', {
        data: { userIds: [1, 2] },
      })
    })

    it('shows success toast for non-empty successIds', async () => {
      mockApi.delete.mockResolvedValue({ successIds: [1], failerIds: {} })
      await bulkDeleteUserApi('requester', [1])
      expect(mockSuccessToast).toHaveBeenCalled()
    })

    it('returns failed array mapping failerIds keys to ids with messages', async () => {
      mockApi.delete.mockResolvedValue({
        successIds: [],
        failerIds: { 9: { userMessage: 'in use' }, 10: { userMessage: 'locked' } },
      })
      const r = await bulkDeleteUserApi('requester', [9, 10])
      expect(r.failed).toEqual([
        { id: 9, message: 'in use' },
        { id: 10, message: 'locked' },
      ])
    })

    it('returns empty failed array when failerIds missing', async () => {
      mockApi.delete.mockResolvedValue({ successIds: [1] })
      const r = await bulkDeleteUserApi('requester', [1])
      expect(r.failed).toEqual([])
    })
  })

  describe('sendVerificationEmailApi', () => {
    it('GETs /requester/sendactivation/email/{id}', async () => {
      mockApi.get.mockResolvedValue({})
      await sendVerificationEmailApi(5)
      expect(mockApi.get).toHaveBeenCalledWith(
        '/requester/sendactivation/email/5',
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })

  describe('blockUsersApi', () => {
    it('PATCHes {type}/bulk/block with userIds and isBlock param', async () => {
      mockApi.patch.mockResolvedValue({ successIds: [1] })
      await blockUsersApi('technician', [1, 2], true)
      expect(mockApi.patch).toHaveBeenCalledWith(
        'technician/bulk/block',
        { userIds: [1, 2] },
        expect.objectContaining({ params: { isBlock: true } })
      )
    })
  })

  describe('restoreUsersApi', () => {
    it('PATCHes {type}/bulk/restore with userIds payload', async () => {
      mockApi.patch.mockResolvedValue({ successIds: [1] })
      await restoreUsersApi('technician', [1], {})
      expect(mockApi.patch.mock.calls[0][0]).toBe('technician/bulk/restore')
      expect(mockApi.patch.mock.calls[0][1]).toEqual({ userIds: [1] })
    })

    it('includes updateMap when data has keys', async () => {
      mockApi.patch.mockResolvedValue({ successIds: [1] })
      await restoreUsersApi('technician', [1], { extraField: 'value' })
      expect(mockApi.patch.mock.calls[0][1]).toEqual({
        userIds: [1],
        updateMap: { extraField: 'value' },
      })
    })
  })

  describe('bulkConvertUsersApi', () => {
    it('PATCHes /user/bulk/convert/{usertype} with userIds', async () => {
      mockApi.patch.mockResolvedValue({ successIds: [1] })
      await bulkConvertUsersApi('requester', [1, 2], 'technician')
      expect(mockApi.patch).toHaveBeenCalledWith('/user/bulk/convert/technician', {
        userIds: [1, 2],
      })
    })
  })

  describe('getActiveTechniciansApi', () => {
    it('GETs /technician/active/list', async () => {
      mockApi.get.mockResolvedValue([])
      await getActiveTechniciansApi()
      expect(mockApi.get).toHaveBeenCalledWith('/technician/active/list')
    })
  })

  describe('userMfaReserApi', () => {
    it('POSTs /user/{id}/mfa/reset', async () => {
      mockApi.post.mockResolvedValue({})
      await userMfaReserApi(11)
      expect(mockApi.post).toHaveBeenCalledWith('/user/11/mfa/reset', {})
    })
  })

  describe('bulkUpdateApi', () => {
    it('PATCHes /user/bulk/update with objectIds + updateMap shape', async () => {
      mockApi.patch.mockResolvedValue({ successIds: [1, 2] })
      await bulkUpdateApi('technician', [1, 2], { tags: ['x'] })
      expect(mockApi.patch.mock.calls[0][0]).toBe('/user/bulk/update')
      expect(mockApi.patch.mock.calls[0][1]).toEqual({
        objectIds: [1, 2],
        updateMap: { tags: ['x'] },
      })
    })

    it('defaults to the clear-details toast so existing callers are unchanged', async () => {
      mockApi.patch.mockResolvedValue({ successIds: [1, 2] })
      await bulkUpdateApi('technician', [1, 2], { email: '' })
      expect(mockSuccessToast).toHaveBeenCalledWith('2 data_cleared_successfully')
    })

    it('omits the count when ignoreCount is set', async () => {
      mockApi.patch.mockResolvedValue({ successIds: [1] })
      await bulkUpdateApi('technician', [1], { locationId: 3 }, true)
      expect(mockSuccessToast).toHaveBeenCalledWith(' data_cleared_successfully')
    })

    it('does not toast when every user failed', async () => {
      mockApi.patch.mockResolvedValue({
        successIds: [],
        failerIds: { 7: { userMessage: 'license limit reached' } },
      })
      const result = await bulkUpdateApi('technician', [7], { roles: [1] })
      expect(mockSuccessToast).not.toHaveBeenCalled()
      expect(result.failed).toEqual([{ id: 7, message: 'license limit reached' }])
    })
  })

  describe('bulkUpdateUserApi', () => {
    it('PATCHes the technician endpoint with the append flags beside updateMap', async () => {
      mockApi.patch.mockResolvedValue({ successIds: [1, 2] })
      await bulkUpdateUserApi('technician', [1, 2], { locationId: 3 }, { appendGroups: true })
      expect(mockApi.patch.mock.calls[0][0]).toBe('technician/bulk/update')
      expect(mockApi.patch.mock.calls[0][1]).toEqual({
        objectIds: [1, 2],
        updateMap: { locationId: 3 },
        appendGroups: true,
        appendRoles: false,
        appendAccessScopes: false,
      })
    })

    it('PATCHes the requester endpoint for requesters', async () => {
      mockApi.patch.mockResolvedValue({ successIds: [1] })
      await bulkUpdateUserApi('requester', [1], { locationId: 3 })
      expect(mockApi.patch.mock.calls[0][0]).toBe('requester/bulk/update')
    })

    it('defaults every append flag to false when no options are passed', async () => {
      mockApi.patch.mockResolvedValue({ successIds: [1] })
      await bulkUpdateUserApi('technician', [1], { locationId: 3 })
      expect(mockApi.patch.mock.calls[0][1]).toMatchObject({
        appendGroups: false,
        appendRoles: false,
      })
    })

    it('toasts the updated message with the success count', async () => {
      mockApi.patch.mockResolvedValue({ successIds: [1, 2] })
      await bulkUpdateUserApi('technician', [1, 2], { locationId: 3 })
      expect(mockSuccessToast).toHaveBeenCalledWith('2 updated_successfully')
    })

    it('maps per-user failures for the bulk update error drawer', async () => {
      mockApi.patch.mockResolvedValue({
        successIds: [],
        failerIds: { 7: { userMessage: 'license limit reached' } },
      })
      const result = await bulkUpdateUserApi('technician', [7], { roles: [1] })
      expect(mockSuccessToast).not.toHaveBeenCalled()
      expect(result.failed).toEqual([{ id: 7, message: 'license limit reached' }])
    })
  })

  describe('getRequestersApi', () => {
    it('POSTs /public/requester/search when publicApi=true', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getRequestersApi(true, {}, 10, 0)
      expect(mockApi.post.mock.calls[0][0]).toBe('/public/requester/search')
    })

    it('POSTs /requester/search when not public', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getRequestersApi(false, {}, 10, 0)
      expect(mockApi.post.mock.calls[0][0]).toBe('/requester/search')
    })

    it('does not batch id-only lookups by default (no 6th arg)', async () => {
      mockApi.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
      await Promise.all([
        getRequestersApi(false, { ids: [1] }, 1, 0, {}),
        getRequestersApi(false, { ids: [2] }, 1, 0, {}),
      ])
      expect(mockApi.post).toHaveBeenCalledTimes(2)
    })

    it('coalesces concurrent id-only lookups into a single request when batch=true is passed (e.g. N list rows on mount)', async () => {
      mockApi.post.mockResolvedValue({ objectList: [{ id: 1 }, { id: 2 }], totalCount: 2 })
      const filters = { ids: [], archivedAndUnarchived: true, cxoUser: true }
      const params = { archived: true, fullObject: false }
      const [a, b] = await Promise.all([
        getRequestersApi(false, { ...filters, ids: [1] }, 1, 0, params, true),
        getRequestersApi(false, { ...filters, ids: [2] }, 1, 0, params, true),
      ])
      expect(mockApi.post).toHaveBeenCalledTimes(1)
      expect(a.items.map((i) => i.id)).toEqual([1])
      expect(b.items.map((i) => i.id)).toEqual([2])
      expect([a.total, b.total]).toEqual([1, 1])
    })

    it('reports total as the ids actually found, not the ids asked for', async () => {
      mockApi.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
      const { items, total } = await getRequestersApi(false, { ids: [1, 404] }, 2, 0, {}, true)
      expect(items.map((i) => i.id)).toEqual([1])
      expect(total).toBe(1)
    })

    it('does not batch id lookups that differ in non-id filters (e.g. fullObject) even with batch=true', async () => {
      mockApi.post.mockResolvedValue({ objectList: [{ id: 3 }], totalCount: 1 })
      await Promise.all([
        getRequestersApi(false, { ids: [3] }, 1, 0, { fullObject: false }, true),
        getRequestersApi(false, { ids: [3] }, 1, 0, { fullObject: true }, true),
      ])
      expect(mockApi.post).toHaveBeenCalledTimes(2)
    })

    it('splits the batch on a filter that is present but undefined, since the qual builder keys off presence not value (regression)', async () => {
      mockApi.post.mockResolvedValue({ objectList: [{ id: 4 }], totalCount: 1 })
      await Promise.all([
        getRequestersApi(false, { ids: [4], cxoUser: undefined }, 1, 0, {}, true),
        getRequestersApi(false, { ids: [4] }, 1, 0, {}, true),
      ])
      expect(mockApi.post).toHaveBeenCalledTimes(2)
    })

    it('splits the batch on an unrecognised param, since params are spread into the request verbatim (regression)', async () => {
      mockApi.post.mockResolvedValue({ objectList: [{ id: 5 }], totalCount: 1 })
      await Promise.all([
        getRequestersApi(false, { ids: [5] }, 1, 0, { sortBy: 'name' }, true),
        getRequestersApi(false, { ids: [5] }, 1, 0, {}, true),
      ])
      expect(mockApi.post).toHaveBeenCalledTimes(2)
    })

    it('does not batch a paged call, since the merged request is one page-0 query', async () => {
      mockApi.post.mockResolvedValue({ objectList: [{ id: 6 }], totalCount: 1 })
      await Promise.all([
        getRequestersApi(false, { ids: [6] }, 1, 10, {}, true),
        getRequestersApi(false, { ids: [6] }, 1, 0, {}, true),
      ])
      expect(mockApi.post).toHaveBeenCalledTimes(2)
      expect(mockApi.post.mock.calls.map((call) => call[2].params.offset).sort()).toEqual([0, 10])
    })
  })

  describe('getUsersApi', () => {
    it('POSTs {type}/search/byqual with default size when limit undefined', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getUsersApi('technician', {}, null, undefined, 0)
      expect(mockApi.post.mock.calls[0][2].params.size).toBe(1000)
    })

    it('returns transformed items and total', async () => {
      mockApi.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
      const r = await getUsersApi('technician', {}, null, 10, 0)
      expect(r.total).toBe(1)
      expect(mockTransformUserForList).toHaveBeenCalled()
    })

    it('POSTs /cportal/user/search/byqual for requesters on the support portal', async () => {
      mockIsPortalLogin.mockReturnValue(true)
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getUsersApi('requester', { ids: [3] }, null, 10, 0)
      expect(mockApi.post.mock.calls[0][0]).toBe('/cportal/user/search/byqual')
      expect(mockBuildRel).not.toHaveBeenCalledWith(
        'userType',
        expect.anything(),
        expect.anything(),
        expect.anything(),
        expect.anything()
      )
    })

    it('POSTs /cportal/user/search/byqual narrowed to technicians on the support portal', async () => {
      mockIsPortalLogin.mockReturnValue(true)
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getUsersApi('technician', {}, null, 10, 0)
      expect(mockApi.post.mock.calls[0][0]).toBe('/cportal/user/search/byqual')
      expect(mockBuildRel).toHaveBeenCalledWith('userType', 'equal', 'technician', 'enum', 'db')
      expect(mockApi.post.mock.calls[0][1].qualDetails.flat).toContainEqual({
        relQual: { field: 'userType', op: 'equal', value: 'technician' },
      })
    })

    it('never calls the technician search for a guest', async () => {
      mockIsLoggedIn.mockReturnValueOnce(false)
      const r = await getUsersApi('technician', {}, null, 10, 0)
      expect(r).toEqual({ items: [], total: 0 })
      expect(mockApi.post).not.toHaveBeenCalled()
    })

    it('still searches requesters for a guest', async () => {
      mockIsLoggedIn.mockReturnValue(false)
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getUsersApi('requester', {}, null, 10, 0)
      expect(mockApi.post).toHaveBeenCalledTimes(1)
    })

    it('POSTs {type}/search/byqual for non-portal login', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getUsersApi('requester', {}, null, 10, 0)
      expect(mockApi.post.mock.calls[0][0]).toBe('requester/search/byqual')
    })

    it('restricts portal technician search to technician users, after the filter quals', async () => {
      mockIsPortalLogin.mockReturnValue(true)
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getUsersApi('technician', { name: 'jo' }, null, 10, 0)
      const quals = mockBuildFlat.mock.calls[0][0]
      expect(quals[0]).toEqual({ nameQual: { name: 'jo', op: undefined } })
      expect(quals.at(-1)).toEqual({
        relQual: { field: 'userType', op: 'equal', value: 'technician' },
      })
    })

    it('does not add the technician userType qual outside the portal', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getUsersApi('technician', {}, null, 10, 0)
      expect(mockBuildRel).not.toHaveBeenCalledWith('userType', 'equal', 'technician', 'enum', 'db')
    })
  })

  describe('getUsersExtendedInfoApi', () => {
    it('keeps the picker endpoint and adds no portal qual on portal login', async () => {
      mockIsPortalLogin.mockReturnValue(true)
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getUsersExtendedInfoApi('technician', {}, null, 10, 0)
      expect(mockApi.post.mock.calls[0][0]).toBe('technician/picker/search/byqual')
      expect(mockApi.post.mock.calls[0][1].qualDetails).toBeUndefined()
    })

    it('POSTs {type}/picker/search/byqual without a columns param', async () => {
      mockApi.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
      const r = await getUsersExtendedInfoApi('requester', { cxoUser: true }, null, 10, 0)
      const [url, body, config] = mockApi.post.mock.calls[0]
      expect(url).toBe('requester/picker/search/byqual')
      expect(body.qualDetails).toBeDefined()
      expect(config.params).toEqual({ offset: 0, size: 10 })
      expect(r.total).toBe(1)
    })
  })

  describe('getUsersSeatchByQualApi', () => {
    it('POSTs {type}/user-management/search/byqual', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getUsersSeatchByQualApi('technician', {}, null, 10, 0)
      expect(mockApi.post.mock.calls[0][0]).toBe('technician/user-management/search/byqual')
    })

    it('returns transformed items and total', async () => {
      mockApi.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 5 })
      const r = await getUsersSeatchByQualApi('technician', {}, null, 10, 0)
      expect(r.total).toBe(5)
      expect(mockTransformUserForList).toHaveBeenCalled()
    })

    it('applies name filter qual', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getUsersSeatchByQualApi('technician', { name: 'John' }, null, 10, 0)
      expect(mockBuildName).toHaveBeenCalled()
    })

    it('applies verified filter qual', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getUsersSeatchByQualApi('technician', { verified: true }, null, 10, 0)
      expect(mockBuildRel).toHaveBeenCalledWith('verified', 'equal', true, 'boolean', 'db')
    })

    it('applies blocked filter qual', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getUsersSeatchByQualApi('technician', { blocked: true }, null, 10, 0)
      expect(mockBuildRel).toHaveBeenCalledWith('disabled', 'equal', true, 'boolean', 'db')
    })

    it('applies ids filter qual', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getUsersSeatchByQualApi('technician', { ids: [1, 2] }, null, 10, 0)
      expect(mockBuildRel).toHaveBeenCalledWith('id', 'in', [1, 2], 'long', 'db')
    })

    it('applies excludedIds filter qual', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getUsersSeatchByQualApi('technician', { excludedIds: [3] }, null, 10, 0)
      expect(mockBuildRel).toHaveBeenCalledWith('id', 'not_in', [3], 'long', 'db')
    })
  })

  describe('getUsersPublicApi', () => {
    it('POSTs /user/search/byqual for non-portal login', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getUsersPublicApi('technician', {}, null, 10, 0)
      expect(mockApi.post.mock.calls[0][0]).toBe('/user/search/byqual')
    })

    it('POSTs /cportal/user/search/byqual for portal login', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      mockIsPortalLogin.mockReturnValue(true)
      await getUsersPublicApi('technician', {}, null, 10, 0)
      expect(mockApi.post.mock.calls[0][0]).toBe('/cportal/user/search/byqual')
    })

    it('never calls the user search for a guest', async () => {
      mockIsLoggedIn.mockReturnValueOnce(false)
      const r = await getUsersPublicApi('technician', { ids: [1] }, null, 1, 0)
      expect(r).toEqual({ items: [], total: 0 })
      expect(mockApi.post).not.toHaveBeenCalled()
    })

    it('applies name filter qual', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getUsersPublicApi('technician', { name: 'Alice' }, null, 10, 0)
      expect(mockBuildName).toHaveBeenCalledWith('Alice')
    })

    it('applies ids filter qual', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getUsersPublicApi('technician', { ids: [5] }, null, 10, 0)
      expect(mockBuildRel).toHaveBeenCalledWith('id', 'in', [5], 'long', 'db')
    })

    it('returns items and total', async () => {
      mockApi.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
      const r = await getUsersPublicApi('technician', {}, null, 10, 0)
      expect(r.total).toBe(1)
    })
  })

  describe('updateUserProfileApi', () => {
    it('PATCHes /user/profilesetting when not portal login', async () => {
      mockIsPortalLogin.mockReturnValue(false)
      mockApi.patch.mockResolvedValue({ id: 5 })
      await updateUserProfileApi('technician', { id: 5 })
      expect(mockApi.patch.mock.calls[0][0]).toBe('/user/profilesetting')
    })

    it('PATCHes /cportal/user/profilesetting when portal login', async () => {
      mockIsPortalLogin.mockReturnValue(true)
      mockApi.patch.mockResolvedValue({ id: 5 })
      await updateUserProfileApi('technician', { id: 5 })
      expect(mockApi.patch.mock.calls[0][0]).toBe('/cportal/user/profilesetting')
    })

    it('calls setCachedUser and returns transformed user', async () => {
      mockApi.patch.mockResolvedValue({ id: 5 })
      const result = await updateUserProfileApi('technician', { id: 5 })
      expect(mockSetCachedUser).toHaveBeenCalled()
      expect(result).toMatchObject({ single: true })
    })

    it('defaults notify to true when not provided', async () => {
      mockApi.patch.mockResolvedValue({ id: 5 })
      await updateUserProfileApi('technician', { id: 5 })
      expect(mockApi.patch.mock.calls[0][2].notify).toBe(true)
    })

    it('forwards notify=false to the request config when passed', async () => {
      mockApi.patch.mockResolvedValue({ id: 5 })
      await updateUserProfileApi('technician', { id: 5 }, undefined, false)
      expect(mockApi.patch.mock.calls[0][2].notify).toBe(false)
    })

    it('uses the provided message over the default', async () => {
      mockApi.patch.mockResolvedValue({ id: 5 })
      await updateUserProfileApi('technician', { id: 5 }, 'custom message')
      expect(mockApi.patch.mock.calls[0][2].message).toBe('custom message')
    })
  })

  describe('searchUserByEmailApi', () => {
    it('POSTs /requester/search/email with query param', async () => {
      mockApi.post.mockResolvedValue([{ id: 1 }])
      await searchUserByEmailApi(false, {}, 'john@example.com', true)
      expect(mockApi.post.mock.calls[0][0]).toContain('/requester/search/email')
      expect(mockApi.post.mock.calls[0][0]).toContain('john%40example.com')
    })

    it('uses /public prefix when publicApi=true', async () => {
      mockApi.post.mockResolvedValue([])
      await searchUserByEmailApi(true, {}, 'test@test.com', false)
      expect(mockApi.post.mock.calls[0][0]).toContain('/public/')
    })

    it('returns items and responseSearchTerm', async () => {
      mockApi.post.mockResolvedValue([{ id: 1 }])
      const r = await searchUserByEmailApi(false, {}, 'q', false)
      expect(r.items).toHaveLength(1)
      expect(r.items[0]).toMatchObject({ forVuex: true })
      expect(r.responseSearchTerm).toBe('q')
    })

    it('applies name filter when present', async () => {
      mockApi.post.mockResolvedValue([])
      await searchUserByEmailApi(false, { name: 'Joe' }, 'q', false)
      expect(mockBuildName).toHaveBeenCalledWith('Joe')
    })

    it('applies ids filter when ids has values', async () => {
      mockApi.post.mockResolvedValue([])
      await searchUserByEmailApi(false, { ids: [1, 2] }, 'q', false)
      expect(mockBuildRel).toHaveBeenCalledWith('id', 'in', [1, 2], 'long', 'db')
    })
  })

  describe('exportUsersApi', () => {
    it('POSTs /analytics/export/griddata with transformed data', async () => {
      mockApi.post.mockResolvedValue({})
      await exportUsersApi({}, null, { model: 'technician' })
      expect(mockApi.post.mock.calls[0][0]).toBe('/analytics/export/griddata')
      expect(mockTransformExportGridDataForServer).toHaveBeenCalled()
    })

    it('applies verified filter qual', async () => {
      mockApi.post.mockResolvedValue({})
      await exportUsersApi({ verified: true }, null, { model: 'technician' })
      expect(mockBuildRel).toHaveBeenCalledWith('verified', 'equal', true, 'boolean', 'db')
    })

    it('applies archived filter qual', async () => {
      mockApi.post.mockResolvedValue({})
      await exportUsersApi({ archived: true }, null, { model: 'requester' })
      expect(mockBuildRel).toHaveBeenCalledWith('removed', 'equal', true, 'boolean', 'db')
    })
  })

  describe('getManagersApi', () => {
    it('POSTs /user/manager/{userId} with paging', async () => {
      mockApi.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
      const r = await getManagersApi(5, {}, 10, 0)
      expect(mockApi.post.mock.calls[0][0]).toBe('/user/manager/5')
      expect(r.total).toBe(1)
      expect(r.items).toHaveLength(1)
    })

    it('POSTs /cportal/user/manager/{userId} for a requester on the support portal', async () => {
      mockIsPortalLogin.mockReturnValue(true)
      mockApi.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
      await getManagersApi(5, {}, 10, 0)
      expect(mockApi.post.mock.calls[0][0]).toBe('/cportal/user/manager/5')
    })

    it('includes qualDetails when filter has selectedName', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getManagersApi(5, { selectedName: 'Jane' }, 10, 0)
      const body = mockApi.post.mock.calls[0][1]
      expect(body.qualDetails).toBeDefined()
    })

    it('omits qualDetails when filter has no name', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getManagersApi(5, {}, 10, 0)
      const body = mockApi.post.mock.calls[0][1]
      expect(body.qualDetails).toBeUndefined()
    })
  })

  describe('mfaRegenerateRecoveyCodeApi', () => {
    it('POSTs /mfa/regenerate/recoverycode with Authorization header', async () => {
      mockApi.post.mockResolvedValue({})
      await mfaRegenerateRecoveyCodeApi('my-token')
      expect(mockApi.post).toHaveBeenCalledWith(
        '/mfa/regenerate/recoverycode',
        {},
        { headers: { Authorization: 'Bearer my-token' } }
      )
    })
  })

  describe('bulkUpdateAnonymizeApi', () => {
    it('PATCHes /user/bulk/update with objectIds + updateMap', async () => {
      mockApi.patch.mockResolvedValue({ successIds: [1], failerIds: {} })
      await bulkUpdateAnonymizeApi('requester', [1], { anonymizeStatus: 'requested' })
      expect(mockApi.patch.mock.calls[0][0]).toBe('/user/bulk/update')
      expect(mockApi.patch.mock.calls[0][1]).toEqual({
        objectIds: [1],
        updateMap: { anonymizeStatus: 'requested' },
      })
    })

    it('shows toast on success', async () => {
      mockApi.patch.mockResolvedValue({ successIds: [1], failerIds: {} })
      await bulkUpdateAnonymizeApi('requester', [1], {})
      expect(mockSuccessToast).toHaveBeenCalled()
    })

    it('returns failed list', async () => {
      mockApi.patch.mockResolvedValue({
        successIds: [],
        failerIds: { 7: { userMessage: 'err' } },
      })
      const r = await bulkUpdateAnonymizeApi('requester', [7], {})
      expect(r.failed).toEqual([{ id: 7, message: 'err' }])
    })
  })

  describe('downloadUsersApi', () => {
    it('POSTs analytics/download/{moduleName}/list with transformed data', async () => {
      mockApi.post.mockResolvedValue({ referenceId: 'abc' })
      await downloadUsersApi('requester', {}, { qualification: {} })
      expect(mockApi.post.mock.calls[0][0]).toBe('analytics/download/requester/list')
      expect(mockTransformDownloadForServer).toHaveBeenCalled()
    })

    it('applies verified filter qual', async () => {
      mockApi.post.mockResolvedValue({ referenceId: 'x' })
      await downloadUsersApi('technician', { verified: true }, { qualification: {} })
      expect(mockBuildRel).toHaveBeenCalledWith('verified', 'equal', true, 'boolean', 'db')
    })

    it('applies blocked filter qual', async () => {
      mockApi.post.mockResolvedValue({ referenceId: 'x' })
      await downloadUsersApi('technician', { blocked: true }, { qualification: {} })
      expect(mockBuildRel).toHaveBeenCalledWith('disabled', 'equal', true, 'boolean', 'db')
    })

    it('calls showFileGenerationNotification on success', async () => {
      mockApi.post.mockResolvedValue({ referenceId: 'ref-123' })
      await downloadUsersApi('technician', {}, { qualification: {} })
      expect(mockShowFileGenerationNotification).toHaveBeenCalled()
    })
  })
})
