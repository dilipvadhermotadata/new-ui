import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => ({ flat: q })),
  buildRelationalQualificationStructure: vi.fn((f, op, v) => ({ field: f, op, value: v })),
  buildNameFilterQuery: vi.fn((n) => ({ name: n })),
  transformAvailableQualification: vi.fn((d) => d),
  transformBatchQualForServer: vi.fn((q, op) => ({ batch: q, op })),
}))

vi.mock('@data/discovery-agents', () => ({
  transformDiscoveryAgents: vi.fn((d) => d),
  transformAgentSetting: vi.fn((d) => d),
  transformAgentSettingForServer: vi.fn((d) => d),
  transformMobileAgentSetting: vi.fn((d) => d),
  transformMobileAgentSettingForServer: vi.fn((d) => d),
  transformDiscoveryPollerConfig: vi.fn((d) => d),
  transformDiscoveryPollerConfigSetting: vi.fn((d) => d),
  transformDiscoveryPollerConfigSettingForServer: vi.fn((d) => d),
  transformAgentLogRequest: vi.fn((d) => d),
  tranformCrendetialProfile: vi.fn((d) => d),
  transformCreateCredentialProfileForServer: vi.fn((d) => d),
  transformPollerBuild: vi.fn((d) => d),
  transformAgentOverviewKpi: vi.fn((d) => d),
  transformAgentActionsInstallations: vi.fn((d) => d),
  transformAgentTaskHistory: vi.fn((d) => d),
  transformEndpointSettings: vi.fn((d) => d),
  transformEndpointSettingsForServer: vi.fn((d) => d),
  transformEndpointAudit: vi.fn((d) => d),
}))

vi.mock('@ui', () => ({
  successToast: vi.fn(),
  errorToast: vi.fn(),
}))

import Api from '@api'
import {
  getDiscoveryAgentsApi,
  getEndpointsByQualApi,
  getMobileAgentsApi,
  deleteSingleCredentialProfileApi,
  deleteDiscoveryAgentsApi,
  getPollerUpgradeHistoryApi,
  restoreDiscoveryAgentsApi,
  getAgentByAssetApi,
  upgradePollerApi,
  updatePollerBuild,
  getAgentSettingApi,
  getEndpointSettingsApi,
  updateEndpointSettingsApi,
  getEndpointScopeQualificationSupportedDataApi,
  getEndpointAuditApi,
  bulkDeleteEndpointScopeApi,
  deleteAgentApi,
  updateAgentSetting,
  updateAgentServerCommnucationPrerernce,
  getMobileAgentSettingsApi,
  updateMobileAgentSettings,
  getMobileAgentSettingsQrCodeApi,
  getCredentialProfileApi,
  createCredentialProfileApi,
  toggleEnableCredentialProfileApi,
  updateCredentialProfileApi,
  getPollerBuildApi,
  getDiscoverPollerConfigApi,
  getDiscoveryPollerConfigSettingsApi,
  updateDiscoveryPollerConfigSettingsApi,
  deleteDiscoveryPollerConfigApi,
  deleteCredentialProfileApi,
  restoreCredentialProfileApi,
  requestLogApi,
  getAgentsLogApi,
  getAgentOverviewKpiApi,
  searchAgentActionsInstallationsApi,
  agentTaskHistoryApi,
  getUpgradeAgentApi,
  exportAgentActionHistoryApi,
} from '../../api/discovery-agents-api'

// @/api resolves to the same mock as @api (via global setup.js)
import api from '@api'
import { successToast } from '@ui'

describe('discovery-agents API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getDiscoveryAgentsApi', () => {
    it('posts to /endpoint/search/byqual and returns items/total', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 5 })
      const result = await getDiscoveryAgentsApi({}, {}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/endpoint/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total', 5)
    })

    it('pushes deletedQuery when archived filter present', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getDiscoveryAgentsApi({}, { archived: true }, 10, 0)
      expect(api.post).toHaveBeenCalled()
    })

    it('defaults size to 1000 when limit is undefined', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getDiscoveryAgentsApi({}, {}, undefined, 0)
      const [, , config] = api.post.mock.calls[0]
      expect(config.params.size).toBe(1000)
    })

    it('adds excludeArchivedAgent param when option is set (agent action)', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getDiscoveryAgentsApi({}, {}, 10, 0, { excludeArchivedAgent: true })
      const [, , config] = api.post.mock.calls[0]
      expect(config.params.excludeArchivedAgent).toBe(true)
    })

    it('omits excludeArchivedAgent param by default (other callers)', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getDiscoveryAgentsApi({}, {}, 10, 0)
      const [, , config] = api.post.mock.calls[0]
      expect(config.params).not.toHaveProperty('excludeArchivedAgent')
    })
  })

  describe('getEndpointsByQualApi', () => {
    it('posts to /agent/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const result = await getEndpointsByQualApi({}, {}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/agent/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
    })

    it('forwards sortedColumn as sort_by param', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getEndpointsByQualApi({}, {}, 10, 0, '-lastRefreshCallTime')
      const [, , config] = api.post.mock.calls[0]
      expect(config.params.sort_by).toBe('-lastRefreshCallTime')
    })

    it('omits sort_by when no sortedColumn given', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getEndpointsByQualApi({}, {}, 10, 0)
      const [, , config] = api.post.mock.calls[0]
      expect(config.params.sort_by).toBeUndefined()
    })
  })

  describe('getMobileAgentsApi', () => {
    it('posts to /agent/mobile/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 2 }], totalCount: 1 })
      const result = await getMobileAgentsApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/agent/mobile/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result.total).toBe(1)
    })

    it('forwards sortedColumn as sort_by param', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getMobileAgentsApi({}, 10, 0, 'agentVersion')
      const [, , config] = api.post.mock.calls[0]
      expect(config.params.sort_by).toBe('agentVersion')
    })
  })

  describe('deleteSingleCredentialProfileApi', () => {
    it('calls DELETE /credentialprofile/:id', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteSingleCredentialProfileApi(42)
      expect(api.delete).toHaveBeenCalledWith('/credentialprofile/42', expect.any(Object))
    })
  })

  describe('deleteDiscoveryAgentsApi', () => {
    it('calls DELETE /agent/bulk/delete and returns failed array', async () => {
      api.delete.mockResolvedValueOnce({ successIds: [1], failerIds: {} })
      const result = await deleteDiscoveryAgentsApi([1], true)
      expect(api.delete).toHaveBeenCalledWith('/agent/bulk/delete', expect.any(Object))
      expect(result).toHaveProperty('failed')
      expect(Array.isArray(result.failed)).toBe(true)
    })

    it('handles empty successIds without toast', async () => {
      api.delete.mockResolvedValueOnce({ successIds: [], failerIds: {} })
      const result = await deleteDiscoveryAgentsApi([1], false)
      expect(result.failed).toEqual([])
    })
  })

  describe('getPollerUpgradeHistoryApi', () => {
    it('posts to /pollerupgradehistory/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const result = await getPollerUpgradeHistoryApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/pollerupgradehistory/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total')
    })
  })

  describe('restoreDiscoveryAgentsApi', () => {
    it('patches /agent/bulk/restore and returns failed array', async () => {
      api.patch.mockResolvedValueOnce({ successIds: [5], failerIds: {} })
      const result = await restoreDiscoveryAgentsApi([5])
      expect(api.patch).toHaveBeenCalledWith('/agent/bulk/restore', { objectIds: [5] })
      expect(result).toHaveProperty('failed')
    })
  })

  describe('getAgentByAssetApi', () => {
    it('GETs /:id/agent', async () => {
      api.get.mockResolvedValueOnce({ id: 7 })
      await getAgentByAssetApi(7)
      expect(api.get).toHaveBeenCalledWith('/7/agent', expect.any(Object))
    })
  })

  describe('upgradePollerApi', () => {
    it('patches /poller/bulk/upgrade with objectIds', async () => {
      api.patch.mockResolvedValueOnce({})
      await upgradePollerApi([1, 2])
      expect(api.patch).toHaveBeenCalledWith('/poller/bulk/upgrade', { objectIds: [1, 2] })
    })

    it('returns failed items when failerIds present', async () => {
      api.patch.mockResolvedValueOnce({
        successIds: [],
        failerIds: { 5: { userMessage: 'Agent is offline' } },
      })
      const result = await upgradePollerApi([5])
      expect(result).toEqual({ failed: [{ id: 5, message: 'Agent is offline' }] })
    })

    it('returns an empty failed list and toasts when every id succeeds', async () => {
      api.patch.mockResolvedValueOnce({ successIds: [1, 2], failerIds: {} })
      const result = await upgradePollerApi([1, 2])
      expect(result.failed).toEqual([])
      expect(successToast).toHaveBeenCalledTimes(1)
    })

    // The `message` option this replaced toasted on any 2xx, so a fully
    // rejected batch still reported success.
    it('does not toast when nothing succeeded', async () => {
      api.patch.mockResolvedValueOnce({
        successIds: [],
        failerIds: { 5: { userMessage: 'Agent is offline' } },
      })
      await upgradePollerApi([5])
      expect(successToast).not.toHaveBeenCalled()
    })
  })

  describe('updatePollerBuild', () => {
    it('patches /pollerbuild/:id', async () => {
      api.patch.mockResolvedValueOnce({ id: 3 })
      await updatePollerBuild({ id: 3, files: ['file.zip'] })
      expect(api.patch).toHaveBeenCalledWith(
        '/pollerbuild/3',
        expect.any(Object),
        expect.any(Object)
      )
    })
  })

  describe('getAgentSettingApi', () => {
    it('GETs /agentpreference/setting', async () => {
      api.get.mockResolvedValueOnce({ heartbeat: 30 })
      await getAgentSettingApi()
      expect(api.get).toHaveBeenCalledWith('/agentpreference/setting', expect.any(Object))
    })
  })

  describe('getEndpointSettingsApi', () => {
    it('GETs /endpoint-settings', async () => {
      api.get.mockResolvedValueOnce({})
      await getEndpointSettingsApi()
      expect(api.get).toHaveBeenCalledWith('/endpoint-settings', expect.any(Object))
    })
  })

  describe('updateEndpointSettingsApi', () => {
    it('patches /endpoint-settings', async () => {
      api.patch.mockResolvedValueOnce({})
      await updateEndpointSettingsApi({ scope: 'all' })
      expect(api.patch).toHaveBeenCalledWith(
        '/endpoint-settings',
        expect.any(Object),
        expect.any(Object)
      )
    })
  })

  describe('getEndpointScopeQualificationSupportedDataApi', () => {
    it('GETs qualification supported data endpoint', async () => {
      api.get.mockResolvedValueOnce({ qualifications: [{ id: 1 }] })
      const result = await getEndpointScopeQualificationSupportedDataApi()
      expect(api.get).toHaveBeenCalledWith(
        '/endpoint_view/workflow/qualification/supportedData',
        expect.any(Object)
      )
      expect(Array.isArray(result)).toBe(true)
    })

    it('returns empty array when qualifications is undefined', async () => {
      api.get.mockResolvedValueOnce({})
      const result = await getEndpointScopeQualificationSupportedDataApi()
      expect(result).toEqual([])
    })
  })

  describe('getEndpointAuditApi', () => {
    it('posts to /configurationactivity and returns items/total', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{}], totalCount: 1 })
      const result = await getEndpointAuditApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/configurationactivity',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total')
    })
  })

  describe('bulkDeleteEndpointScopeApi', () => {
    it('calls DELETE /endpointscope/bulk/delete', async () => {
      api.delete.mockResolvedValueOnce({})
      await bulkDeleteEndpointScopeApi([1, 2])
      expect(api.delete).toHaveBeenCalledWith(
        '/endpointscope/bulk/delete',
        expect.objectContaining({ data: { objectIds: [1, 2] } })
      )
    })
  })

  describe('deleteAgentApi', () => {
    it('calls DELETE /agentbuildautomation/agentbuild/remove', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteAgentApi()
      expect(api.delete).toHaveBeenCalledWith(
        '/agentbuildautomation/agentbuild/remove',
        expect.any(Object)
      )
    })
  })

  describe('updateAgentSetting', () => {
    it('patches /agentpreference/setting', async () => {
      api.patch.mockResolvedValueOnce({})
      await updateAgentSetting({ heartbeat: 60 })
      expect(api.patch).toHaveBeenCalledWith(
        '/agentpreference/setting',
        expect.any(Object),
        expect.any(Object)
      )
    })
  })

  describe('updateAgentServerCommnucationPrerernce', () => {
    it('patches /agentpreference/setting with optForMoreSecureCommunication', async () => {
      api.patch.mockResolvedValueOnce({})
      await updateAgentServerCommnucationPrerernce(true)
      expect(api.patch).toHaveBeenCalledWith(
        '/agentpreference/setting',
        { optForMoreSecureCommunication: true },
        expect.any(Object)
      )
    })
  })

  describe('getMobileAgentSettingsApi', () => {
    it('GETs /mobilediscoveryconfig', async () => {
      api.get.mockResolvedValueOnce({})
      await getMobileAgentSettingsApi()
      expect(api.get).toHaveBeenCalledWith('/mobilediscoveryconfig', expect.any(Object))
    })
  })

  describe('updateMobileAgentSettings', () => {
    it('patches /mobilediscoveryconfig', async () => {
      api.patch.mockResolvedValueOnce({})
      await updateMobileAgentSettings({ timeout: 30 })
      expect(api.patch).toHaveBeenCalledWith(
        '/mobilediscoveryconfig',
        expect.any(Object),
        expect.any(Object)
      )
    })
  })

  describe('getMobileAgentSettingsQrCodeApi', () => {
    it('GETs /mobilediscoveryconfig/qrcode', async () => {
      api.get.mockResolvedValueOnce({ qr: 'data' })
      await getMobileAgentSettingsQrCodeApi()
      expect(api.get).toHaveBeenCalledWith('/mobilediscoveryconfig/qrcode')
    })
  })

  describe('getCredentialProfileApi', () => {
    it('posts to /credentialprofile/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const result = await getCredentialProfileApi({}, ['ssh'], 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/credentialprofile/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total')
    })
  })

  describe('createCredentialProfileApi', () => {
    it('posts to /credentialprofile', async () => {
      api.post.mockResolvedValueOnce({ id: 10 })
      await createCredentialProfileApi({ name: 'Test' }, 'ssh')
      expect(api.post).toHaveBeenCalledWith(
        '/credentialprofile',
        expect.any(Object),
        expect.any(Object)
      )
    })
  })

  describe('toggleEnableCredentialProfileApi', () => {
    it('patches credentialprofile/:id', async () => {
      api.patch.mockResolvedValueOnce({ id: 5, disabled: false })
      await toggleEnableCredentialProfileApi(5, { disabled: false })
      expect(api.patch).toHaveBeenCalledWith(
        'credentialprofile/5',
        { disabled: false },
        expect.any(Object)
      )
    })
  })

  describe('updateCredentialProfileApi', () => {
    it('patches /credentialprofile/:id', async () => {
      api.patch.mockResolvedValueOnce({ id: 5 })
      await updateCredentialProfileApi({ id: 5, name: 'Updated' })
      expect(api.patch).toHaveBeenCalledWith(
        '/credentialprofile/5',
        expect.any(Object),
        expect.any(Object)
      )
    })
  })

  describe('getPollerBuildApi', () => {
    it('posts to /pollerbuild/search/byqual and returns items/total', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getPollerBuildApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith('/pollerbuild/search/byqual', {}, expect.any(Object))
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total', 1)
    })
  })

  describe('getDiscoverPollerConfigApi', () => {
    it('posts to /poller/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const result = await getDiscoverPollerConfigApi({}, {}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/poller/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
    })

    it('forwards sortedColumn as sort_by param', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getDiscoverPollerConfigApi({}, {}, 10, 0, 'pollerVersion')
      const [, , config] = api.post.mock.calls[0]
      expect(config.params.sort_by).toBe('pollerVersion')
    })
  })

  describe('getDiscoveryPollerConfigSettingsApi', () => {
    it('GETs /poller/config', async () => {
      api.get.mockResolvedValueOnce({ interval: 60 })
      await getDiscoveryPollerConfigSettingsApi()
      expect(api.get).toHaveBeenCalledWith('/poller/config', expect.any(Object))
    })
  })

  describe('updateDiscoveryPollerConfigSettingsApi', () => {
    it('patches /poller/config', async () => {
      api.patch.mockResolvedValueOnce({})
      await updateDiscoveryPollerConfigSettingsApi({ interval: 60 })
      expect(api.patch).toHaveBeenCalledWith(
        '/poller/config',
        expect.any(Object),
        expect.any(Object)
      )
    })
  })

  describe('deleteDiscoveryPollerConfigApi', () => {
    it('calls DELETE /poller/bulk/delete', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteDiscoveryPollerConfigApi([1, 2])
      expect(api.delete).toHaveBeenCalledWith(
        '/poller/bulk/delete',
        expect.objectContaining({ data: { objectIds: [1, 2] } })
      )
    })
  })

  describe('deleteCredentialProfileApi', () => {
    it('calls DELETE /credentialprofile/bulk/delete and returns failed', async () => {
      api.delete.mockResolvedValueOnce({ successIds: [], failerIds: {} })
      const result = await deleteCredentialProfileApi([1], false)
      expect(api.delete).toHaveBeenCalledWith('/credentialprofile/bulk/delete', expect.any(Object))
      expect(result).toHaveProperty('failed')
    })
  })

  describe('restoreCredentialProfileApi', () => {
    it('patches /credentialprofile/bulk/restore', async () => {
      api.patch.mockResolvedValueOnce({ successIds: [], failerIds: {} })
      const result = await restoreCredentialProfileApi([1])
      expect(api.patch).toHaveBeenCalledWith('/credentialprofile/bulk/restore', { objectIds: [1] })
      expect(result).toHaveProperty('failed')
    })
  })

  describe('requestLogApi', () => {
    it('calls GET for agent type', async () => {
      api.get.mockResolvedValueOnce({})
      await requestLogApi(10, 'agent')
      expect(api.get).toHaveBeenCalledWith('/agent/log-download-request/10', expect.any(Object))
    })

    it('calls PATCH for rdp_agent type', async () => {
      api.patch.mockResolvedValueOnce({})
      await requestLogApi(10, 'rdp_agent')
      expect(api.patch).toHaveBeenCalledWith(
        '/rdpagent/10',
        { sendLogDownloadRequest: true },
        expect.any(Object)
      )
    })

    it('calls GET for integration_connector type', async () => {
      api.get.mockResolvedValueOnce({})
      await requestLogApi(10, 'integration_connector')
      expect(api.get).toHaveBeenCalledWith(
        '/integration_connector/log-download-request/10',
        expect.any(Object)
      )
    })

    it('returns undefined for unknown type', () => {
      const result = requestLogApi(10, 'unknown')
      expect(result).toBeUndefined()
    })
  })

  describe('getAgentsLogApi', () => {
    it('posts to /:type/:id/loghistory/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const result = await getAgentsLogApi('agent', 5, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/agent/5/loghistory/search/byqual',
        {},
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total')
    })
  })

  describe('getAgentOverviewKpiApi', () => {
    it('GETs /analytics/agent/overview/kpi', async () => {
      api.get.mockResolvedValueOnce({ total: 10 })
      await getAgentOverviewKpiApi()
      expect(api.get).toHaveBeenCalledWith('/analytics/agent/overview/kpi')
    })
  })

  describe('searchAgentActionsInstallationsApi', () => {
    it('posts to /remotedeployment/:id/installations', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const result = await searchAgentActionsInstallationsApi(99, {}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/remotedeployment/99/installations',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
    })
  })

  describe('agentTaskHistoryApi', () => {
    it('posts to /agent/:id/history', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const result = await agentTaskHistoryApi(7, null, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/agent/7/history',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
    })
  })

  describe('getUpgradeAgentApi', () => {
    it('posts to /endpoint/eligibleforupgrade', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const result = await getUpgradeAgentApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/endpoint/eligibleforupgrade',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
    })

    it('maps agent id from the response so it is not blank', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 5, name: 'agent-5' }],
        totalCount: 1,
      })
      const result = await getUpgradeAgentApi({}, 10, 0)
      expect(result.items[0].id).toBe(5)
      expect(result.total).toBe(1)
    })

    it('adds excludeArchivedAgent param when option is set (agent action)', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getUpgradeAgentApi({}, 10, 0, { excludeArchivedAgent: true })
      const [, , config] = api.post.mock.calls[0]
      expect(config.params.excludeArchivedAgent).toBe(true)
    })

    it('omits excludeArchivedAgent param by default', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getUpgradeAgentApi({}, 10, 0)
      const [, , config] = api.post.mock.calls[0]
      expect(config.params).not.toHaveProperty('excludeArchivedAgent')
    })
  })

  describe('exportAgentActionHistoryApi', () => {
    it('posts to /analytics/download/:moduleName/list', async () => {
      api.post.mockResolvedValueOnce({})
      await exportAgentActionHistoryApi('agent', { filters: {} })
      expect(api.post).toHaveBeenCalledWith('/analytics/download/agent/list', { filters: {} })
    })
  })
})
