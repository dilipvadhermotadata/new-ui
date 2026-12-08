import { describe, it, expect, vi, beforeEach } from 'vitest'

// --- hoisted mocks ---
const {
  mockApi,
  mockSuccessToast,
  mockErrorToast,
  mockInfoNotification,
  mockBuildNameFilterQuery,
  mockBuildRelational,
  mockBuildFlat,
  mockTransformBatchQual,
  mockTransformUserForList,
  mockTransformUser,
  mockTransformUserForServer,
  mockTransformSuperAdminForServer,
  mockTransformUserForVuex,
  mockTransformExportGridDataForServer,
  mockTransformDownloadForServer,
  mockIsPortalLogin,
  mockIsLoggedIn,
  mockShowFileGenerationNotification,
} = vi.hoisted(() => ({
  mockApi: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
  mockSuccessToast: vi.fn(),
  mockErrorToast: vi.fn(),
  mockInfoNotification: vi.fn(),
  mockBuildNameFilterQuery: vi.fn((name, op) => ({
    type: 'nameFilter',
    name,
    op,
  })),
  mockBuildRelational: vi.fn((...args) => ({ type: 'relational', args })),
  mockBuildFlat: vi.fn((arr) => ({
    type: 'FlatQualificationRest',
    quals: arr,
  })),
  mockTransformBatchQual: vi.fn((arr, op) => ({
    type: 'batch',
    arr,
    op,
  })),
  mockTransformUserForList: vi.fn((d) => d),
  mockTransformUser: vi.fn((d) => d),
  mockTransformUserForServer: vi.fn((d) => d),
  mockTransformSuperAdminForServer: vi.fn((d) => d),
  mockTransformUserForVuex: vi.fn((d) => d),
  mockTransformExportGridDataForServer: vi.fn((d) => d),
  mockTransformDownloadForServer: vi.fn((d) => d),
  mockIsPortalLogin: vi.fn(() => false),
  mockIsLoggedIn: vi.fn(() => true),
  mockShowFileGenerationNotification: vi.fn(),
}))

vi.mock('@api', () => ({ default: mockApi }))
vi.mock('@ui', () => ({
  successToast: mockSuccessToast,
  errorToast: mockErrorToast,
}))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ infoNotification: mockInfoNotification }),
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (key) => key,
  getRootPluaralTranslator: () => (key) => key,
  getModuleTranslator: () => (key) => key,
}))
vi.mock('@data/qualification', () => ({
  transformBatchQualForServer: mockTransformBatchQual,
  buildNameFilterQuery: mockBuildNameFilterQuery,
  buildRelationalQualificationStructure: mockBuildRelational,
  buildFlatQualificationStructure: mockBuildFlat,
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
vi.mock('@utils/auth', () => ({
  isPortalLogin: mockIsPortalLogin,
  isLoggedIn: mockIsLoggedIn,
}))
vi.mock('@utils/notification-helpers', () => ({
  showFileGenerationNotification: mockShowFileGenerationNotification,
}))

import config from '../config'
import {
  getUsersSeatchByQualApi,
  getUsersApi,
  getUsersPublicApi,
  getRequestersApi,
  restoreUsersApi,
  blockUsersApi,
  bulkConvertUsersApi,
  createUserApi,
  changeSuperAdmin,
  getUserApi,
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
  bulkUpdateAnonymizeApi,
  downloadUsersApi,
} from '../users-api'

describe('Users Module', () => {
  // ──────────────────────────────────────────────
  // config.js
  // ──────────────────────────────────────────────
  describe('config', () => {
    it('has correct name', () => {
      expect(config.name).toBe('users')
    })

    it('has correct translationKey', () => {
      expect(config.translationKey).toBe('users-module')
    })

    it('has correct routePrefix', () => {
      expect(config.routePrefix).toBe('users')
    })

    it('has correct routeNamePrefix', () => {
      expect(config.routeNamePrefix).toBe('admin.users')
    })

    it('has directRoutesAvailable set to false', () => {
      expect(config.directRoutesAvailable).toBe(false)
    })
  })

  // ──────────────────────────────────────────────
  // users-api.js
  // ──────────────────────────────────────────────
  describe('users-api', () => {
    beforeEach(() => {
      vi.clearAllMocks()
    })

    // getUsersSeatchByQualApi
    describe('getUsersSeatchByQualApi', () => {
      it('calls api.post with correct endpoint for user-management search', async () => {
        mockApi.post.mockResolvedValue({
          objectList: [{ id: 1, name: 'User1' }],
          totalCount: 1,
        })

        const result = await getUsersSeatchByQualApi('technician', {}, null, 10, 0)

        expect(mockApi.post).toHaveBeenCalledWith(
          'technician/user-management/search/byqual',
          expect.any(Object),
          expect.objectContaining({
            params: expect.objectContaining({ offset: 0, size: 10 }),
            notify: false,
          })
        )
        expect(result.items).toHaveLength(1)
        expect(result.total).toBe(1)
      })

      it('uses default limit of 1000 when undefined', async () => {
        mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })

        await getUsersSeatchByQualApi('technician', {}, null, undefined, 0)

        expect(mockApi.post).toHaveBeenCalledWith(
          expect.any(String),
          expect.any(Object),
          expect.objectContaining({
            params: expect.objectContaining({ size: 1000 }),
          })
        )
      })

      it('builds name filter when name is in filters', async () => {
        mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })

        await getUsersSeatchByQualApi('technician', { name: 'John' }, null, 10, 0)

        expect(mockBuildNameFilterQuery).toHaveBeenCalledWith('John')
      })

      it('builds verified filter when verified is in filters', async () => {
        mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })

        await getUsersSeatchByQualApi('technician', { verified: true }, null, 10, 0)

        expect(mockBuildRelational).toHaveBeenCalledWith('verified', 'equal', true, 'boolean', 'db')
      })

      it('builds blocked filter when blocked is in filters', async () => {
        mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })

        await getUsersSeatchByQualApi('technician', { blocked: true }, null, 10, 0)

        expect(mockBuildRelational).toHaveBeenCalledWith('disabled', 'equal', true, 'boolean', 'db')
      })

      it('builds archived filter with anonymize exclusion', async () => {
        mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })

        await getUsersSeatchByQualApi('technician', { archived: true }, null, 10, 0)

        expect(mockBuildRelational).toHaveBeenCalledWith('removed', 'equal', true, 'boolean', 'db')
        expect(mockBuildRelational).toHaveBeenCalledWith(
          'anonymizeStatus',
          'not_in',
          ['requested', 'completed', 'failed'],
          'enum',
          'db'
        )
      })

      it('builds ids filter when ids is in filters', async () => {
        mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })

        await getUsersSeatchByQualApi('technician', { ids: [1, 2, 3] }, null, 10, 0)

        expect(mockBuildRelational).toHaveBeenCalledWith('id', 'in', [1, 2, 3], 'long', 'db')
      })

      it('uses searchCriteria quals when provided', async () => {
        const existingQual = { type: 'existing' }
        mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })

        await getUsersSeatchByQualApi('technician', {}, { quals: [existingQual] }, 10, 0)

        expect(mockBuildFlat).toHaveBeenCalledWith(expect.arrayContaining([existingQual]))
      })

      it('transforms items using transformUserForList', async () => {
        const rawUser = { id: 1, name: 'User1' }
        mockApi.post.mockResolvedValue({
          objectList: [rawUser],
          totalCount: 1,
        })

        await getUsersSeatchByQualApi('technician', {}, null, 10, 0)

        expect(mockTransformUserForList).toHaveBeenCalledWith(rawUser, 0, [rawUser])
      })

      it('handles empty objectList', async () => {
        mockApi.post.mockResolvedValue({ objectList: null, totalCount: 0 })

        const result = await getUsersSeatchByQualApi('technician', {}, null, 10, 0)

        expect(result.items).toEqual([])
      })
    })

    // getUsersApi
    describe('getUsersApi', () => {
      it('calls api.post with type/search/byqual endpoint', async () => {
        mockApi.post.mockResolvedValue({
          objectList: [{ id: 1 }],
          totalCount: 1,
        })

        const result = await getUsersApi('technician', {}, null, 20, 5)

        expect(mockApi.post).toHaveBeenCalledWith(
          'technician/search/byqual',
          expect.any(Object),
          expect.objectContaining({
            params: expect.objectContaining({ offset: 5, size: 20 }),
            notify: false,
          })
        )
        expect(result.items).toHaveLength(1)
        expect(result.total).toBe(1)
      })

      it('builds name filter when name is provided', async () => {
        mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })

        await getUsersApi('technician', { name: 'Jane' }, null, 10, 0)

        expect(mockBuildNameFilterQuery).toHaveBeenCalledWith('Jane')
      })

      it('handles archived filter', async () => {
        mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })

        await getUsersApi('technician', { archived: true }, null, 10, 0)

        expect(mockBuildRelational).toHaveBeenCalledWith('removed', 'equal', true, 'boolean', 'db')
      })

      it('handles excludedIds filter', async () => {
        mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })

        await getUsersApi('technician', { excludedIds: [5, 6] }, null, 10, 0)

        expect(mockBuildRelational).toHaveBeenCalledWith('id', 'not_in', [5, 6], 'long', 'db')
      })
    })

    // getUsersPublicApi
    describe('getUsersPublicApi', () => {
      it('calls api.post with /user/search/byqual endpoint', async () => {
        mockApi.post.mockResolvedValue({
          objectList: [{ id: 2 }],
          totalCount: 1,
        })

        const result = await getUsersPublicApi('requester', {}, null, 15, 0)

        expect(mockApi.post).toHaveBeenCalledWith(
          '/user/search/byqual',
          expect.any(Object),
          expect.objectContaining({
            params: expect.objectContaining({ offset: 0, size: 15 }),
            notify: false,
          })
        )
        expect(result.items).toHaveLength(1)
      })

      it('builds ids filter', async () => {
        mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })

        await getUsersPublicApi('requester', { ids: [10, 20] }, null, 10, 0)

        expect(mockBuildRelational).toHaveBeenCalledWith('id', 'in', [10, 20], 'long', 'db')
      })
    })

    // getRequestersApi
    describe('getRequestersApi', () => {
      it('calls public endpoint when publicApi is true', async () => {
        mockApi.post.mockResolvedValue({
          objectList: [{ id: 3 }],
          totalCount: 1,
        })

        await getRequestersApi(true, {}, 10, 0)

        expect(mockApi.post).toHaveBeenCalledWith(
          '/public/requester/search',
          expect.any(Object),
          expect.objectContaining({
            params: expect.objectContaining({ offset: 0, size: 10 }),
            notify: false,
          })
        )
      })

      it('calls non-public endpoint when publicApi is false', async () => {
        mockApi.post.mockResolvedValue({
          objectList: [{ id: 4 }],
          totalCount: 1,
        })

        await getRequestersApi(false, {}, 10, 0)

        expect(mockApi.post).toHaveBeenCalledWith(
          '/requester/search',
          expect.any(Object),
          expect.any(Object)
        )
      })

      it('builds allowToLogin filter', async () => {
        mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })

        await getRequestersApi(false, { allowToLogin: true }, 10, 0)

        expect(mockBuildRelational).toHaveBeenCalledWith(
          'allowToLogin',
          'equal',
          true,
          'boolean',
          'db'
        )
      })

      it('builds cxoUser filter', async () => {
        mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })

        await getRequestersApi(false, { cxoUser: true }, 10, 0)

        expect(mockBuildRelational).toHaveBeenCalledWith('cxoUser', 'equal', true, 'boolean', 'db')
      })
    })

    // restoreUsersApi
    describe('restoreUsersApi', () => {
      it('calls api.patch with bulk/restore endpoint', async () => {
        mockApi.patch.mockResolvedValue({
          successIds: [1, 2],
          failerIds: {},
        })

        const result = await restoreUsersApi('technician', [1, 2], null)

        expect(mockApi.patch).toHaveBeenCalledWith(
          'technician/bulk/restore',
          expect.objectContaining({ userIds: [1, 2] })
        )
        expect(result.failed).toEqual([])
      })

      it('includes updateMap when data has keys', async () => {
        mockApi.patch.mockResolvedValue({
          successIds: [1],
          failerIds: {},
        })

        await restoreUsersApi('technician', [1], { roleId: 5 })

        expect(mockApi.patch).toHaveBeenCalledWith(
          'technician/bulk/restore',
          expect.objectContaining({
            userIds: [1],
            updateMap: { roleId: 5 },
          })
        )
      })

      it('shows success toast on successful restore', async () => {
        mockApi.patch.mockResolvedValue({
          successIds: [1],
          failerIds: {},
        })

        await restoreUsersApi('technician', [1], null)

        expect(mockSuccessToast).toHaveBeenCalled()
      })

      it('returns failed ids with messages', async () => {
        mockApi.patch.mockResolvedValue({
          successIds: [],
          failerIds: { 5: { userMessage: 'Cannot restore' } },
        })

        const result = await restoreUsersApi('technician', [5], null)

        expect(result.failed).toEqual([{ id: 5, message: 'Cannot restore' }])
      })
    })

    // blockUsersApi
    describe('blockUsersApi', () => {
      it('calls api.patch with bulk/block endpoint', async () => {
        mockApi.patch.mockResolvedValue({
          successIds: [1],
          failerIds: {},
        })

        await blockUsersApi('technician', [1], true)

        expect(mockApi.patch).toHaveBeenCalledWith(
          'technician/bulk/block',
          { userIds: [1] },
          { params: { isBlock: true } }
        )
      })

      it('shows blocked toast when isBlock is true', async () => {
        mockApi.patch.mockResolvedValue({
          successIds: [1],
          failerIds: {},
        })

        await blockUsersApi('technician', [1], true)

        expect(mockSuccessToast).toHaveBeenCalled()
      })

      it('shows unblocked toast when isBlock is false', async () => {
        mockApi.patch.mockResolvedValue({
          successIds: [1],
          failerIds: {},
        })

        await blockUsersApi('technician', [1], false)

        expect(mockSuccessToast).toHaveBeenCalled()
      })

      it('returns failed ids', async () => {
        mockApi.patch.mockResolvedValue({
          successIds: [],
          failerIds: { 10: { userMessage: 'Cannot block' } },
        })

        const result = await blockUsersApi('technician', [10], true)

        expect(result.failed).toEqual([{ id: 10, message: 'Cannot block' }])
      })
    })

    // createUserApi
    describe('createUserApi', () => {
      it('calls api.post with type endpoint and transforms data', async () => {
        const userData = { name: 'New User', email: 'user@test.com' }
        mockApi.post.mockResolvedValue({ id: 1, ...userData })

        const result = await createUserApi('technician', userData)

        expect(mockTransformUserForServer).toHaveBeenCalledWith(userData)
        expect(mockApi.post).toHaveBeenCalledWith(
          'technician',
          expect.any(Object),
          expect.objectContaining({ message: expect.any(String) })
        )
        expect(mockTransformUser).toHaveBeenCalled()
        expect(result).toHaveProperty('id', 1)
      })
    })

    // getUserApi
    describe('getUserApi', () => {
      it('calls api.get with type/id endpoint', async () => {
        mockApi.get.mockResolvedValue({ id: 5, name: 'User5' })

        const result = await getUserApi('technician', 5)

        expect(mockApi.get).toHaveBeenCalledWith('technician/5', {})
        expect(mockTransformUser).toHaveBeenCalledWith({ id: 5, name: 'User5' }, 'technician')
      })

      it('passes additional params', async () => {
        mockApi.get.mockResolvedValue({ id: 5 })

        await getUserApi('technician', 5, { include: 'details' })

        expect(mockApi.get).toHaveBeenCalledWith('technician/5', {
          include: 'details',
        })
      })
    })

    // updateUserApi
    describe('updateUserApi', () => {
      it('calls api.patch with type/id endpoint', async () => {
        const userData = { id: 10, name: 'Updated' }
        mockApi.patch.mockResolvedValue({ id: 10, name: 'Updated' })

        await updateUserApi('technician', userData)

        expect(mockTransformUserForServer).toHaveBeenCalledWith(userData)
        expect(mockApi.patch).toHaveBeenCalledWith(
          '/technician/10',
          expect.any(Object),
          expect.objectContaining({ message: expect.any(String) })
        )
      })

      it('uses cportal prefix when portal login', async () => {
        mockIsPortalLogin.mockReturnValue(true)
        const userData = { id: 10, name: 'Updated' }
        mockApi.patch.mockResolvedValue({ id: 10 })

        await updateUserApi('technician', userData)

        expect(mockApi.patch).toHaveBeenCalledWith(
          '/cportal/technician',
          expect.any(Object),
          expect.any(Object)
        )
      })

      it('uses custom message when provided', async () => {
        mockIsPortalLogin.mockReturnValue(false)
        const userData = { id: 10 }
        mockApi.patch.mockResolvedValue({ id: 10 })

        await updateUserApi('technician', userData, 'Custom message')

        expect(mockApi.patch).toHaveBeenCalledWith(
          '/technician/10',
          expect.any(Object),
          expect.objectContaining({ message: 'Custom message' })
        )
      })
    })

    // deleteUserApi
    describe('deleteUserApi', () => {
      it('calls api.delete with type/id endpoint', async () => {
        mockApi.delete.mockResolvedValue({})

        await deleteUserApi('technician', 7)

        expect(mockApi.delete).toHaveBeenCalledWith(
          'technician/7',
          expect.objectContaining({ message: expect.any(String) })
        )
      })
    })

    // bulkDeleteUserApi
    describe('bulkDeleteUserApi', () => {
      it('calls api.delete with type/bulk/delete endpoint', async () => {
        mockApi.delete.mockResolvedValue({
          successIds: [1, 2],
          failerIds: {},
        })

        const result = await bulkDeleteUserApi('technician', [1, 2])

        expect(mockApi.delete).toHaveBeenCalledWith(
          'technician/bulk/delete',
          expect.objectContaining({
            data: { userIds: [1, 2] },
          })
        )
        expect(result.failed).toEqual([])
      })

      it('shows success toast on bulk delete', async () => {
        mockApi.delete.mockResolvedValue({
          successIds: [1],
          failerIds: {},
        })

        await bulkDeleteUserApi('technician', [1])

        expect(mockSuccessToast).toHaveBeenCalled()
      })

      it('returns failed ids', async () => {
        mockApi.delete.mockResolvedValue({
          successIds: [],
          failerIds: { 3: { userMessage: 'Cannot delete' } },
        })

        const result = await bulkDeleteUserApi('technician', [3])

        expect(result.failed).toEqual([{ id: 3, message: 'Cannot delete' }])
      })
    })

    // sendVerificationEmailApi
    describe('sendVerificationEmailApi', () => {
      it('calls api.get with correct endpoint', async () => {
        mockApi.get.mockResolvedValue({})

        await sendVerificationEmailApi(42)

        expect(mockApi.get).toHaveBeenCalledWith(
          '/requester/sendactivation/email/42',
          expect.objectContaining({ message: expect.any(String) })
        )
      })
    })

    // getActiveTechniciansApi
    describe('getActiveTechniciansApi', () => {
      it('calls api.get with /technician/active/list', async () => {
        mockApi.get.mockResolvedValue([{ id: 1 }])

        await getActiveTechniciansApi()

        expect(mockApi.get).toHaveBeenCalledWith('/technician/active/list')
      })
    })

    // userMfaReserApi
    describe('userMfaReserApi', () => {
      it('calls api.post with /user/{id}/mfa/reset', async () => {
        mockApi.post.mockResolvedValue({})

        await userMfaReserApi(15)

        expect(mockApi.post).toHaveBeenCalledWith('/user/15/mfa/reset', {})
      })
    })

    // downloadUsersApi
    describe('downloadUsersApi', () => {
      it('calls api.post with analytics/download endpoint', async () => {
        mockApi.post.mockResolvedValue({ referenceId: 'ref-123' })

        await downloadUsersApi('technician', {}, { qualification: {} })

        expect(mockApi.post).toHaveBeenCalledWith(
          'analytics/download/technician/list',
          expect.any(Object)
        )
        expect(mockTransformDownloadForServer).toHaveBeenCalled()
      })

      it('builds verified filter for download', async () => {
        mockApi.post.mockResolvedValue({ referenceId: 'ref-123' })

        await downloadUsersApi('technician', { verified: true }, { qualification: {} })

        expect(mockBuildRelational).toHaveBeenCalledWith('verified', 'equal', true, 'boolean', 'db')
      })

      it('shows file generation notification on success', async () => {
        mockApi.post.mockResolvedValue({ referenceId: 'ref-123' })

        await downloadUsersApi('technician', {}, { qualification: {} })

        expect(mockShowFileGenerationNotification).toHaveBeenCalled()
      })
    })

    // changeSuperAdmin
    describe('changeSuperAdmin', () => {
      it('calls api.post with /convert/superadmin', async () => {
        const data = { userId: 1 }
        mockApi.post.mockResolvedValue({})

        await changeSuperAdmin(data)

        expect(mockTransformSuperAdminForServer).toHaveBeenCalledWith(data)
        expect(mockApi.post).toHaveBeenCalledWith(
          '/convert/superadmin',
          expect.any(Object),
          expect.objectContaining({ message: expect.any(String) })
        )
      })
    })

    // unLockUserApi
    describe('unLockUserApi', () => {
      it('calls api.get with /user/{id}/unlock', async () => {
        mockApi.get.mockResolvedValue({})

        await unLockUserApi(20)

        expect(mockApi.get).toHaveBeenCalledWith('/user/20/unlock')
      })
    })

    // getGlobalUserApi
    describe('getGlobalUserApi', () => {
      it('calls api.get with user/{id}', async () => {
        mockApi.get.mockResolvedValue({ id: 30 })

        await getGlobalUserApi(30)

        expect(mockApi.get).toHaveBeenCalledWith('user/30', {
          params: {},
        })
      })

      it('passes additional params', async () => {
        mockApi.get.mockResolvedValue({ id: 30 })

        await getGlobalUserApi(30, { full: true })

        expect(mockApi.get).toHaveBeenCalledWith('user/30', {
          params: { full: true },
        })
      })
    })

    // bulkConvertUsersApi
    describe('bulkConvertUsersApi', () => {
      it('calls api.patch with convert endpoint', async () => {
        mockApi.patch.mockResolvedValue({
          successIds: [1],
          failerIds: {},
        })

        await bulkConvertUsersApi('requester', [1], 'technician')

        expect(mockApi.patch).toHaveBeenCalledWith('/user/bulk/convert/technician', {
          userIds: [1],
        })
      })

      it('shows success toast for requester conversion', async () => {
        mockApi.patch.mockResolvedValue({
          successIds: [1],
          failerIds: {},
        })

        await bulkConvertUsersApi('requester', [1], 'technician')

        expect(mockSuccessToast).toHaveBeenCalled()
      })
    })

    // convertUserApi
    describe('convertUserApi', () => {
      it('calls api.get with convert endpoint', async () => {
        mockApi.get.mockResolvedValue({})

        await convertUserApi('technician', {
          id: 5,
          userType: 'requester',
        })

        expect(mockApi.get).toHaveBeenCalledWith(
          '/user/5/convert/requester',
          expect.objectContaining({ message: expect.any(String) })
        )
      })
    })

    // updateUserProfileApi
    describe('updateUserProfileApi', () => {
      it('calls api.patch with profilesetting endpoint', async () => {
        mockIsPortalLogin.mockReturnValue(false)
        mockApi.patch.mockResolvedValue({ id: 10 })

        await updateUserProfileApi('technician', { id: 10 })

        expect(mockApi.patch).toHaveBeenCalledWith(
          '/user/profilesetting',
          expect.any(Object),
          expect.objectContaining({ message: expect.any(String) })
        )
      })
    })

    // updateUserPartiallyApi
    describe('updateUserPartiallyApi', () => {
      it('calls api.patch with type/id endpoint', async () => {
        mockIsPortalLogin.mockReturnValue(false)
        const data = { id: 10, name: 'Partial' }
        mockApi.patch.mockResolvedValue({ id: 10 })

        await updateUserPartiallyApi('technician', data)

        expect(mockApi.patch).toHaveBeenCalledWith(
          '/technician/10',
          data,
          expect.objectContaining({ notify: false })
        )
      })
    })

    // searchUserByEmailApi
    describe('searchUserByEmailApi', () => {
      it('calls api.post with search/email endpoint', async () => {
        mockApi.post.mockResolvedValue([{ id: 1 }])

        const result = await searchUserByEmailApi(false, {}, 'test@test.com', true)

        expect(mockApi.post).toHaveBeenCalledWith(
          expect.stringContaining('/requester/search/email'),
          expect.any(Object),
          expect.any(Object)
        )
        expect(result.items).toHaveLength(1)
        expect(result.responseSearchTerm).toBe('test@test.com')
      })

      it('uses public prefix when publicApi is true', async () => {
        mockApi.post.mockResolvedValue([])

        await searchUserByEmailApi(true, {}, 'test@test.com', true)

        expect(mockApi.post).toHaveBeenCalledWith(
          expect.stringContaining('/public/requester/search/email'),
          expect.any(Object),
          expect.any(Object)
        )
      })
    })

    // exportUsersApi
    describe('exportUsersApi', () => {
      it('calls api.post with analytics/export/griddata', async () => {
        mockApi.post.mockResolvedValue({})

        await exportUsersApi({}, null, { model: 'technician' })

        expect(mockApi.post).toHaveBeenCalledWith(
          '/analytics/export/griddata',
          expect.any(Object),
          expect.objectContaining({ message: expect.any(String) }),
          expect.any(Object)
        )
      })
    })

    // getManagersApi
    describe('getManagersApi', () => {
      it('calls api.post with /user/manager/{userId}', async () => {
        mockApi.post.mockResolvedValue({
          objectList: [{ id: 1 }],
          totalCount: 1,
        })

        const result = await getManagersApi(5, {}, 10, 0)

        expect(mockApi.post).toHaveBeenCalledWith(
          '/user/manager/5',
          expect.any(Object),
          expect.objectContaining({
            params: expect.objectContaining({ offset: 0, size: 10 }),
          })
        )
        expect(result.items).toHaveLength(1)
        expect(result.total).toBe(1)
      })
    })

    // mfaRegenerateRecoveyCodeApi
    describe('mfaRegenerateRecoveyCodeApi', () => {
      it('calls api.post with mfa/regenerate/recoverycode', async () => {
        mockApi.post.mockResolvedValue({})

        await mfaRegenerateRecoveyCodeApi('token123')

        expect(mockApi.post).toHaveBeenCalledWith(
          '/mfa/regenerate/recoverycode',
          {},
          {
            headers: {
              Authorization: 'Bearer token123',
            },
          }
        )
      })
    })

    // bulkUpdateApi
    describe('bulkUpdateApi', () => {
      it('calls api.patch with /user/bulk/update', async () => {
        mockApi.patch.mockResolvedValue({
          successIds: [1],
          failerIds: {},
        })

        const result = await bulkUpdateApi('technician', [1], { field: 'value' })

        expect(mockApi.patch).toHaveBeenCalledWith(
          '/user/bulk/update',
          expect.objectContaining({
            objectIds: [1],
            updateMap: { field: 'value' },
          }),
          expect.objectContaining({ notify: false })
        )
        expect(result.failed).toEqual([])
      })
    })

    // bulkUpdateAnonymizeApi
    describe('bulkUpdateAnonymizeApi', () => {
      it('calls api.patch with /user/bulk/update', async () => {
        mockApi.patch.mockResolvedValue({
          successIds: [1],
          failerIds: {},
        })

        const result = await bulkUpdateAnonymizeApi('technician', [1], { anonymize: true })

        expect(mockApi.patch).toHaveBeenCalledWith(
          '/user/bulk/update',
          expect.objectContaining({
            objectIds: [1],
            updateMap: { anonymize: true },
          }),
          expect.objectContaining({ notify: false })
        )
        expect(result.failed).toEqual([])
      })
    })
  })
})
