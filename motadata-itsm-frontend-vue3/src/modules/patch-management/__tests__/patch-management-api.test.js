/**
 * @testType Unit
 * @covers src/modules/patch-management/api/patch-management-api.js
 * @description Tests the core patch management API layer, including proxy config, patch lifecycle,
 * system health settings, storage config, computer groups, languages, notifications, and bandwidth utilization.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'
import { successToast } from '@ui'

// Echo interpolated params and plural counts so toast assertions can prove which
// noun reached the {resource} placeholder and which branch of the plural ternary
// ran. A bare (key) => key mock renders both branches identically.
vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(
    () => (key, named) =>
      named && typeof named === 'object' ? `${key}:${Object.values(named).join(',')}` : key
  ),
  getRootPluaralTranslator: vi.fn(() => (key, count) => (count ? `${key}:${count}` : key)),
  getModuleTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@ui', () => ({
  successToast: vi.fn(),
}))

vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((quals) => ({ quals })),
  buildRelationalQualificationStructure: vi.fn((field, op, val) => ({ field, op, val })),
  buildNameFilterQuery: vi.fn((name, op) => ({ name, op: op || 'contains' })),
}))

vi.mock('@/data/patch-management', () => ({
  transformProxyConfig: vi.fn((d) => ({ ...d, _proxy: true })),
  transformProxyConfigForServer: vi.fn((d) => ({ ...d, _proxyServer: true })),
  transformPatch: vi.fn((d) => ({ ...d, _patch: true })),
  transformPatchForServer: vi.fn((d) => ({ ...d, _patchServer: true })),
  transformSystemHealthSettings: vi.fn((d) => ({ ...d, _health: true })),
  transformStorageConfig: vi.fn((d) => ({ ...d, _storage: true })),
  transformStorageConfigForServer: vi.fn((d) => ({
    ...d,
    _storageServer: true,
  })),
  transformComputerGroup: vi.fn((d) => ({ ...d, _group: true })),
  transformComputerGroupForServer: vi.fn((d) => ({
    ...d,
    _groupServer: true,
  })),
  transformLanguage: vi.fn((d) => ({ ...d, _lang: true })),
  transformAllLanguage: vi.fn((d) => ({ ...d, _allLang: true })),
  transformDeploymentNotification: vi.fn((d) => ({ ...d, _notif: true })),
  transformDeploymentNotificationForServer: vi.fn((d) => ({
    ...d,
    _notifServer: true,
  })),
  transformBandwidthUtilization: vi.fn((d) => ({ ...d, _bandwidth: true })),
  transformBandwidthUtilizationForServer: vi.fn((d) => ({
    ...d,
    _bandwidthServer: true,
  })),
  transformRelayServerConfiguration: vi.fn((d) => ({ ...d, _relay: true })),
  transformRelayServerConfigurationForServer: vi.fn((d) => ({
    ...d,
    _relayServer: true,
  })),
  transformPatchAudit: vi.fn((d) => ({ ...d, _audit: true })),
  transformFileServer: vi.fn((d) => ({ ...d, _fileServer: true })),
  transformFileServerForServer: vi.fn((d) => ({
    ...d,
    _fileServerServer: true,
  })),
  transformFileServerBuild: vi.fn((d) => ({ ...d, _build: true })),
  transformFileServerBuildHistory: vi.fn((d) => ({
    ...d,
    _buildHistory: true,
  })),
  transformThirdPartyApplication: vi.fn((d) => ({ ...d, _thirdParty: true })),
  transformThirdPartyApplicationSettings: vi.fn((d) => ({ ...d, _appSettings: true })),
  transformThirdPartyApplicationSettingsForServer: vi.fn((d) => ({
    ...d,
    _appSettingsServer: true,
  })),
}))

vi.mock('@/data/approval-policy', () => ({
  transformPatchApprovalPolicy: vi.fn((d) => ({ ...d, _approval: true })),
  transformPatchApprovalPolicyForServer: vi.fn((d) => ({
    ...d,
    _approvalServer: true,
  })),
}))

import {
  createProxyServerConfigApi,
  getProxyServerConfigApi,
  saveProxyServerConfigApi,
  deleteProxyServerApi,
  testProxyServerConfigApi,
  getPatchApprovalPolicyApi,
  updatePatchApprovalPolicyApi,
  getBandwidthUtilizationApi,
  updateBandwidthUtilizationApi,
  getRelayServerConfigurationApi,
  updateRelayServerConfigurationApi,
  getAgentsApi,
  updateComputerApi,
  deleteComputerApi,
  getPatchDetailsApi,
  getThirdPartyApplicationsApi,
  updatePatchApi,
  updatePatchManuallApi,
  getProcessStatusApi,
  getSystemHealthSettingsApi,
  updateSystemHealthSettingsApi,
  getStorageConfigApi,
  updateStorageConfigApi,
  getComputerGroupsApi,
  updateComputerGroupsApi,
  deleteComputerGroupApi,
  createComputerGroupApi,
  getComputerGroupDetailApi,
  getLanguagesApi,
  getAllLanguagesApi,
  getDeploymentNotificationApi,
  updateDeploymentNotificationApi,
  getPatchAuditApi,
  getFileServerApi,
  updateFileServerApi,
  deleteFileServerApi,
  upgradeFileServerApi,
  testFileServerApi,
  getFileServerListApi,
  getFileServerBuildApi,
  updateFileServerBuildApi,
  getFileServerBuildHistoryApi,
  getThirdPartyApplicationSettingsApi,
  updateThirdPartyApplicationSettingsApi,
} from '../patch-management-api'

describe('patch-management-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ── Proxy Server ──
  describe('createProxyServerConfigApi', () => {
    it('calls POST /proxyserver', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      await createProxyServerConfigApi({ name: 'Proxy1' })
      expect(Api.post).toHaveBeenCalledWith(
        '/proxyserver',
        expect.objectContaining({ _proxyServer: true }),
        expect.any(Object)
      )
    })
  })

  describe('getProxyServerConfigApi', () => {
    it('calls POST /proxyserver/search/byqual with no quals for empty filter', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getProxyServerConfigApi({}, 10, 0)
      expect(Api.post).toHaveBeenCalledWith(
        '/proxyserver/search/byqual',
        expect.objectContaining({ qualDetails: undefined }),
        expect.any(Object)
      )
    })

    it('builds qualifications when filter.name is set', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getProxyServerConfigApi({ name: 'test' }, 10, 0)
      expect(Api.post).toHaveBeenCalledWith(
        '/proxyserver/search/byqual',
        expect.objectContaining({
          qualDetails: expect.any(Object),
        }),
        expect.any(Object)
      )
    })

    it('builds qualifications when filter.enabled is set', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getProxyServerConfigApi({ enabled: true }, 10, 0)
      expect(Api.post).toHaveBeenCalledWith(
        '/proxyserver/search/byqual',
        expect.objectContaining({
          qualDetails: expect.any(Object),
        }),
        expect.any(Object)
      )
    })

    it('returns items and total', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await getProxyServerConfigApi({}, 10, 0)
      expect(result.items).toHaveLength(1)
      expect(result.items[0]).toHaveProperty('_proxy', true)
      expect(result.total).toBe(1)
    })

    it('defaults limit to 1000', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getProxyServerConfigApi({}, undefined, 0)
      expect(Api.post).toHaveBeenCalledWith(
        '/proxyserver/search/byqual',
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ size: 1000 }),
        })
      )
    })
  })

  describe('saveProxyServerConfigApi', () => {
    it('calls PATCH /proxyserver/:id', async () => {
      Api.patch.mockResolvedValueOnce({ id: 1 })
      await saveProxyServerConfigApi({ id: 1, name: 'Updated' })
      expect(Api.patch).toHaveBeenCalledWith(
        '/proxyserver/1',
        expect.objectContaining({ _proxyServer: true }),
        expect.any(Object)
      )
    })
  })

  describe('deleteProxyServerApi', () => {
    it('calls DELETE /proxyserver/:id', async () => {
      Api.delete.mockResolvedValueOnce({})
      await deleteProxyServerApi(5)
      expect(Api.delete).toHaveBeenCalledWith('/proxyserver/5', expect.any(Object))
    })
  })

  describe('testProxyServerConfigApi', () => {
    it('calls POST /proxyserver/testconnection', async () => {
      Api.post.mockResolvedValueOnce(true)
      await testProxyServerConfigApi({ id: 1, testUrl: 'http://test.com' })
      expect(Api.post).toHaveBeenCalledWith(
        '/proxyserver/testconnection',
        expect.objectContaining({ testUrl: 'http://test.com' }),
        expect.any(Object)
      )
    })
  })

  // ── Patch Approval Policy ──
  describe('getPatchApprovalPolicyApi', () => {
    it('calls GET /patchapprovalsetting', async () => {
      Api.get.mockResolvedValueOnce({})
      await getPatchApprovalPolicyApi()
      expect(Api.get).toHaveBeenCalledWith('/patchapprovalsetting')
    })
  })

  describe('updatePatchApprovalPolicyApi', () => {
    it('calls PATCH /patchapprovalsetting', async () => {
      Api.patch.mockResolvedValueOnce({})
      await updatePatchApprovalPolicyApi({ approvalType: 'pre_approved' })
      expect(Api.patch).toHaveBeenCalledWith(
        '/patchapprovalsetting',
        expect.objectContaining({ _approvalServer: true }),
        expect.any(Object)
      )
    })
  })

  // ── Bandwidth ──
  describe('getBandwidthUtilizationApi', () => {
    it('calls GET /bandwidthlimit/setting', async () => {
      Api.get.mockResolvedValueOnce({})
      await getBandwidthUtilizationApi()
      expect(Api.get).toHaveBeenCalledWith('/bandwidthlimit/setting')
    })
  })

  describe('updateBandwidthUtilizationApi', () => {
    it('calls PATCH /bandwidthlimit/setting', async () => {
      Api.patch.mockResolvedValueOnce({})
      await updateBandwidthUtilizationApi({ enableBandwidthSaver: true })
      expect(Api.patch).toHaveBeenCalledWith(
        '/bandwidthlimit/setting',
        expect.objectContaining({ _bandwidthServer: true }),
        expect.any(Object)
      )
    })
  })

  // ── Relay Server ──
  describe('getRelayServerConfigurationApi', () => {
    it('calls GET /relayserverconfiguration', async () => {
      Api.get.mockResolvedValueOnce({})
      await getRelayServerConfigurationApi()
      expect(Api.get).toHaveBeenCalledWith('/relayserverconfiguration')
    })
  })

  describe('updateRelayServerConfigurationApi', () => {
    it('calls PATCH /relayserverconfiguration', async () => {
      Api.patch.mockResolvedValueOnce({})
      await updateRelayServerConfigurationApi({ allowDownload: true })
      expect(Api.patch).toHaveBeenCalledWith(
        '/relayserverconfiguration',
        expect.objectContaining({ _relayServer: true }),
        expect.any(Object)
      )
    })
  })

  // ── Agents / Endpoint Scope ──
  describe('getAgentsApi', () => {
    it('calls GET /endpointscope', async () => {
      Api.get.mockResolvedValueOnce({})
      await getAgentsApi()
      expect(Api.get).toHaveBeenCalledWith('/endpointscope')
    })
  })

  describe('updateComputerApi', () => {
    it('calls POST /endpointscope/bulk/update with endPointEnabled true', async () => {
      Api.post.mockResolvedValueOnce({
        successIds: [1],
        failerIds: {},
      })
      await updateComputerApi({ endpointIds: [1] })
      expect(Api.post).toHaveBeenCalledWith('/endpointscope/bulk/update', {
        objectIds: [1],
        updateMap: { endPointEnabled: true },
      })
    })

    it('returns failed items when failerIds present', async () => {
      Api.post.mockResolvedValueOnce({
        successIds: [],
        failerIds: { 5: { userMessage: 'Error msg' } },
      })
      const result = await updateComputerApi({ endpointIds: [5] })
      expect(result.failed).toHaveLength(1)
      expect(result.failed[0]).toEqual({ id: 5, message: 'Error msg' })
    })

    // Bug 43057: the success toast must say Endpoint, matching the drawer that
    // triggers it. The plural branch reads endpointIds off the request payload,
    // so it only works while the .then() param stays un-shadowed.
    describe('endpoint terminology', () => {
      it('toasts the singular endpoint noun for one id', async () => {
        Api.post.mockResolvedValueOnce({ successIds: [1], failerIds: {} })
        await updateComputerApi({ endpointIds: [1] })
        expect(successToast).toHaveBeenCalledWith('added_successfully:endpoint')
      })

      it('toasts the plural endpoint noun for several ids', async () => {
        Api.post.mockResolvedValueOnce({ successIds: [1, 2], failerIds: {} })
        await updateComputerApi({ endpointIds: [1, 2] })
        expect(successToast).toHaveBeenCalledWith('added_successfully:endpoint:2')
      })

      it('does not toast when the response has no successIds', async () => {
        Api.post.mockResolvedValueOnce({ failerIds: {} })
        await updateComputerApi({ endpointIds: [1] })
        expect(successToast).not.toHaveBeenCalled()
      })
    })
  })

  describe('deleteComputerApi', () => {
    it('calls POST /endpointscope/bulk/update with endPointEnabled false', async () => {
      Api.post.mockResolvedValueOnce({})
      await deleteComputerApi([1, 2])
      expect(Api.post).toHaveBeenCalledWith(
        '/endpointscope/bulk/update',
        { objectIds: [1, 2], updateMap: { endPointEnabled: false } },
        expect.any(Object)
      )
    })

    // Bug 43057: the removal toast is worded here, not by the caller.
    it('words the removal message with the singular endpoint noun for one id', async () => {
      Api.post.mockResolvedValueOnce({})
      await deleteComputerApi([1])
      expect(Api.post).toHaveBeenCalledWith(expect.any(String), expect.any(Object), {
        message: 'removed_successfully:endpoint',
      })
    })

    it('words the removal message with the plural endpoint noun for several ids', async () => {
      Api.post.mockResolvedValueOnce({})
      await deleteComputerApi([1, 2])
      expect(Api.post).toHaveBeenCalledWith(expect.any(String), expect.any(Object), {
        message: 'removed_successfully:endpoint:2',
      })
    })
  })

  // ── Patch Details ──
  describe('getPatchDetailsApi', () => {
    it('calls GET /patchdbsettings', async () => {
      Api.get.mockResolvedValueOnce({})
      await getPatchDetailsApi()
      expect(Api.get).toHaveBeenCalledWith('/patchdbsettings')
    })
  })

  describe('updatePatchApi', () => {
    it('calls PATCH /patchdbsettings', async () => {
      Api.patch.mockResolvedValueOnce({})
      await updatePatchApi({ enableSchedule: true })
      expect(Api.patch).toHaveBeenCalledWith(
        '/patchdbsettings',
        expect.objectContaining({ _patchServer: true }),
        expect.any(Object)
      )
    })
  })

  describe('updatePatchManuallApi', () => {
    it('calls GET /patchdbsettings/manualupdate', async () => {
      Api.get.mockResolvedValueOnce({})
      await updatePatchManuallApi()
      expect(Api.get).toHaveBeenCalledWith('/patchdbsettings/manualupdate')
    })
  })

  describe('getProcessStatusApi', () => {
    it('calls GET /patchdbsettings/isrunning', async () => {
      Api.get.mockResolvedValueOnce(true)
      const result = await getProcessStatusApi()
      expect(Api.get).toHaveBeenCalledWith('/patchdbsettings/isrunning')
      expect(result).toBe(true)
    })
  })

  // ── Third Party Application Settings (TFS-47564) ──
  describe('getThirdPartyApplicationSettingsApi', () => {
    it('calls GET /thirdpartyapplicationsettings and transforms the response', async () => {
      Api.get.mockResolvedValueOnce({ id: 1, inUseAction: 'prompt' })
      const result = await getThirdPartyApplicationSettingsApi()
      expect(Api.get).toHaveBeenCalledWith('/thirdpartyapplicationsettings')
      expect(result).toEqual({ id: 1, inUseAction: 'prompt', _appSettings: true })
    })
  })

  describe('updateThirdPartyApplicationSettingsApi', () => {
    it('calls PATCH /thirdpartyapplicationsettings with the server shape and an installation behaviour toast', async () => {
      Api.patch.mockResolvedValueOnce({ id: 1, inUseAction: 'skip' })
      const result = await updateThirdPartyApplicationSettingsApi({ inUseAction: 'skip' })
      expect(Api.patch).toHaveBeenCalledWith(
        '/thirdpartyapplicationsettings',
        { inUseAction: 'skip', _appSettingsServer: true },
        { message: 'updated_successfully:installation_behaviour' }
      )
      expect(result).toEqual({ id: 1, inUseAction: 'skip', _appSettings: true })
    })
  })

  // ── Third Party Applications ──
  describe('getThirdPartyApplicationsApi', () => {
    it('calls POST /thirdparty-application/search/byqual', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getThirdPartyApplicationsApi(null, 10, 0)
      expect(Api.post).toHaveBeenCalledWith(
        '/thirdparty-application/search/byqual',
        {},
        expect.objectContaining({
          params: { offset: 0, size: 10 },
        })
      )
    })

    it('passes qualifications when provided', async () => {
      const qual = { field: 'name' }
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getThirdPartyApplicationsApi(qual, 10, 0)
      expect(Api.post).toHaveBeenCalledWith(
        '/thirdparty-application/search/byqual',
        expect.objectContaining({ qualDetails: qual }),
        expect.any(Object)
      )
    })

    it('returns transformed items', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await getThirdPartyApplicationsApi(null, 10, 0)
      expect(result.items[0]).toHaveProperty('_thirdParty', true)
    })
  })

  // ── System Health Settings ──
  describe('getSystemHealthSettingsApi', () => {
    it('calls GET /systemHealthPolicy', async () => {
      Api.get.mockResolvedValueOnce({})
      await getSystemHealthSettingsApi()
      expect(Api.get).toHaveBeenCalledWith('/systemHealthPolicy')
    })
  })

  describe('updateSystemHealthSettingsApi', () => {
    it('calls PATCH /systemHealthPolicy', async () => {
      Api.patch.mockResolvedValueOnce({})
      await updateSystemHealthSettingsApi({ criticalPatch: 5 })
      expect(Api.patch).toHaveBeenCalledWith(
        '/systemHealthPolicy',
        expect.objectContaining({ _health: true }),
        expect.any(Object)
      )
    })
  })

  // ── Storage Config ──
  describe('getStorageConfigApi', () => {
    it('calls GET /storageconfiguration', async () => {
      Api.get.mockResolvedValueOnce({})
      await getStorageConfigApi()
      expect(Api.get).toHaveBeenCalledWith('/storageconfiguration')
    })
  })

  describe('updateStorageConfigApi', () => {
    it('calls PATCH storageconfiguration', async () => {
      Api.patch.mockResolvedValueOnce({})
      await updateStorageConfigApi({ removeOldPatches: true })
      expect(Api.patch).toHaveBeenCalledWith(
        'storageconfiguration',
        expect.objectContaining({ _storageServer: true }),
        expect.any(Object)
      )
    })
  })

  // ── Computer Groups ──
  describe('getComputerGroupsApi', () => {
    it('calls POST /computergroup/search/byqual', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getComputerGroupsApi({}, 10, 0)
      expect(Api.post).toHaveBeenCalledWith(
        '/computergroup/search/byqual',
        expect.objectContaining({ qualDetails: undefined }),
        expect.any(Object)
      )
    })

    it('builds quals when filter.name is set', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getComputerGroupsApi({ name: 'Group1' }, 10, 0)
      expect(Api.post).toHaveBeenCalledWith(
        '/computergroup/search/byqual',
        expect.objectContaining({
          qualDetails: expect.any(Object),
        }),
        expect.any(Object)
      )
    })

    it('returns transformed items', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await getComputerGroupsApi({}, 10, 0)
      expect(result.items[0]).toHaveProperty('_group', true)
    })
  })

  describe('createComputerGroupApi', () => {
    it('calls POST /computergroup', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      await createComputerGroupApi({ name: 'Group1', agentIds: [] })
      expect(Api.post).toHaveBeenCalledWith(
        '/computergroup',
        expect.objectContaining({ _groupServer: true }),
        expect.any(Object)
      )
    })
  })

  describe('updateComputerGroupsApi', () => {
    it('calls PATCH /computergroup/:id', async () => {
      Api.patch.mockResolvedValueOnce({ id: 1 })
      await updateComputerGroupsApi({ id: 1, endPointIds: [1, 2] })
      expect(Api.patch).toHaveBeenCalledWith(
        '/computergroup/1',
        expect.objectContaining({ _groupServer: true }),
        expect.any(Object)
      )
    })

    it.each([
      ['no endpoints', []],
      ['one endpoint', [1]],
      ['several endpoints', [1, 2, 3]],
    ])('uses the singular resource in the success toast with %s', async (_, endPointIds) => {
      Api.patch.mockResolvedValueOnce({ id: 1 })
      await updateComputerGroupsApi({ id: 1, endPointIds })
      expect(Api.patch.mock.lastCall[2].message).toBe('updated_successfully:endpoint_group')
    })

    it('does not require endPointIds to build the success toast', async () => {
      Api.patch.mockResolvedValueOnce({ id: 1 })
      await updateComputerGroupsApi({ id: 1 })
      expect(Api.patch.mock.lastCall[2].message).toBe('updated_successfully:endpoint_group')
    })
  })

  describe('deleteComputerGroupApi', () => {
    it('calls DELETE /computergroup/:id', async () => {
      Api.delete.mockResolvedValueOnce({})
      await deleteComputerGroupApi(5)
      expect(Api.delete).toHaveBeenCalledWith('/computergroup/5', expect.any(Object))
    })
  })

  describe('getComputerGroupDetailApi', () => {
    it('calls GET /computergroup/:id', async () => {
      Api.get.mockResolvedValueOnce({ id: 5 })
      await getComputerGroupDetailApi(5)
      expect(Api.get).toHaveBeenCalledWith('/computergroup/5')
    })
  })

  // ── Languages ──
  describe('getLanguagesApi', () => {
    it('calls POST /patchlanguage/search/byqual', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getLanguagesApi({})
      expect(Api.post).toHaveBeenCalledWith('/patchlanguage/search/byqual', {}, expect.any(Object))
    })

    it('passes qualDetails when filters.ids provided', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getLanguagesApi({ ids: [1, 2] })
      expect(Api.post).toHaveBeenCalledWith(
        '/patchlanguage/search/byqual',
        expect.objectContaining({
          qualDetails: expect.any(Object),
        }),
        expect.any(Object)
      )
    })
  })

  describe('getAllLanguagesApi', () => {
    it('calls GET /patchlanguage/allname', async () => {
      Api.get.mockResolvedValueOnce({})
      await getAllLanguagesApi()
      expect(Api.get).toHaveBeenCalledWith('/patchlanguage/allname')
    })
  })

  // ── Deployment Notification ──
  describe('getDeploymentNotificationApi', () => {
    it('calls GET /deploymentnotification', async () => {
      Api.get.mockResolvedValueOnce({})
      await getDeploymentNotificationApi()
      expect(Api.get).toHaveBeenCalledWith('/deploymentnotification')
    })
  })

  describe('updateDeploymentNotificationApi', () => {
    it('calls PATCH /deploymentnotification', async () => {
      Api.patch.mockResolvedValueOnce({})
      await updateDeploymentNotificationApi({ timeInterval: 4 })
      expect(Api.patch).toHaveBeenCalledWith(
        '/deploymentnotification',
        expect.objectContaining({ _notifServer: true }),
        expect.any(Object)
      )
    })
  })

  // ── Patch Audit ──
  describe('getPatchAuditApi', () => {
    it('calls POST /configurationactivity', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getPatchAuditApi({ refModel: ['patch'] }, 10, 0)
      expect(Api.post).toHaveBeenCalledWith(
        '/configurationactivity',
        { refModel: ['patch'] },
        expect.objectContaining({
          params: { size: 10, offset: 0 },
        })
      )
    })

    it('returns transformed audit items', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await getPatchAuditApi({}, 10, 0)
      expect(result.items[0]).toHaveProperty('_audit', true)
    })
  })

  // ── File Server ──
  describe('getFileServerApi', () => {
    it('calls POST /fileserver/search/byqual', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getFileServerApi({}, {}, 10, 0)
      expect(Api.post).toHaveBeenCalledWith(
        '/fileserver/search/byqual',
        expect.any(Object),
        expect.objectContaining({
          params: { offset: 0, size: 10 },
        })
      )
    })

    it('adds archived qual when filters include archived', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getFileServerApi({}, { archived: true }, 10, 0)
      expect(Api.post).toHaveBeenCalledWith(
        '/fileserver/search/byqual',
        expect.objectContaining({
          qualDetails: expect.any(Object),
        }),
        expect.any(Object)
      )
    })
  })

  describe('updateFileServerApi', () => {
    it('calls PATCH /fileserver/:id', async () => {
      Api.patch.mockResolvedValueOnce({ id: 1 })
      await updateFileServerApi({ id: 1, name: 'FS1' })
      expect(Api.patch).toHaveBeenCalledWith(
        '/fileserver/1',
        expect.objectContaining({ _fileServerServer: true }),
        expect.any(Object)
      )
    })
  })

  describe('deleteFileServerApi', () => {
    it('calls DELETE /fileserver/bulk/delete', async () => {
      Api.delete.mockResolvedValueOnce({
        successIds: [1],
        failerIds: {},
      })
      await deleteFileServerApi([1], true)
      expect(Api.delete).toHaveBeenCalledWith(
        '/fileserver/bulk/delete',
        expect.objectContaining({
          data: { objectIds: [1] },
          params: { isPermanentDelete: true },
        })
      )
    })

    it('returns failed items when failerIds present', async () => {
      Api.delete.mockResolvedValueOnce({
        successIds: [],
        failerIds: { 5: { userMessage: 'Cannot delete' } },
      })
      const result = await deleteFileServerApi([5], true)
      expect(result.failed).toHaveLength(1)
      expect(result.failed[0]).toEqual({ id: 5, message: 'Cannot delete' })
    })
  })

  describe('upgradeFileServerApi', () => {
    it('calls PATCH /fileserver/bulk/upgrade', async () => {
      Api.patch.mockResolvedValueOnce({})
      await upgradeFileServerApi([1, 2])
      expect(Api.patch).toHaveBeenCalledWith(
        '/fileserver/bulk/upgrade',
        { objectIds: [1, 2] },
        expect.any(Object)
      )
    })
  })

  describe('testFileServerApi', () => {
    it('calls GET /fileserver/testconnection/:id', async () => {
      Api.get.mockResolvedValueOnce(true)
      await testFileServerApi({ id: 5 })
      expect(Api.get).toHaveBeenCalledWith('/fileserver/testconnection/5')
    })
  })

  describe('getFileServerListApi', () => {
    it('calls GET /fileserver/list', async () => {
      Api.get.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const result = await getFileServerListApi()
      expect(Api.get).toHaveBeenCalledWith('/fileserver/list')
      expect(result).toEqual({ items: [], total: 0 })
    })
  })

  // ── File Server Build ──
  describe('getFileServerBuildApi', () => {
    it('calls POST /fileServerBuild/search/byqual', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getFileServerBuildApi({}, 10, 0)
      expect(Api.post).toHaveBeenCalledWith(
        '/fileServerBuild/search/byqual',
        {},
        expect.objectContaining({
          params: { offset: 0, size: 10 },
        })
      )
    })
  })

  describe('updateFileServerBuildApi', () => {
    it('calls PATCH /fileServerBuild/:id with file attachment', async () => {
      Api.patch.mockResolvedValueOnce({ id: 1 })
      await updateFileServerBuildApi({ id: 1, files: ['file1'] })
      expect(Api.patch).toHaveBeenCalledWith(
        '/fileServerBuild/1',
        { fileServerBuildAttachment: 'file1' },
        expect.any(Object)
      )
    })

    it('sends null attachment when no files', async () => {
      Api.patch.mockResolvedValueOnce({ id: 1 })
      await updateFileServerBuildApi({ id: 1, files: [] })
      expect(Api.patch).toHaveBeenCalledWith(
        '/fileServerBuild/1',
        { fileServerBuildAttachment: null },
        expect.any(Object)
      )
    })
  })

  describe('getFileServerBuildHistoryApi', () => {
    it('calls POST /fileserver/upgrade/history/search/byqual', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getFileServerBuildHistoryApi(null, 10, 0)
      expect(Api.post).toHaveBeenCalledWith(
        '/fileserver/upgrade/history/search/byqual',
        expect.objectContaining({ qualDetails: undefined }),
        expect.objectContaining({
          params: { offset: 0, size: 10 },
        })
      )
    })
  })
})
