import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => ({ flat: q })),
  buildRelationalQualificationStructure: vi.fn((field, op, val, type, mode) => ({
    field,
    op,
    val,
    type,
    mode,
  })),
  transformAvailableQualification: vi.fn((q) => ({ ...q, qualTransformed: true })),
}))

vi.mock('@/data/discovery-agents', () => ({
  transformDiscoveryAgents: vi.fn((d) => ({ ...d, agentTransformed: true })),
  transformAgentSetting: vi.fn((d) => ({ ...d, agentSettingTransformed: true })),
  transformAgentSettingForServer: vi.fn((d) => ({ ...d, agentSettingForServer: true })),
  transformMobileAgentSetting: vi.fn((d) => ({ ...d, mobileSettingTransformed: true })),
  transformMobileAgentSettingForServer: vi.fn((d) => ({ ...d, mobileSettingForServer: true })),
  transformDiscoveryPollerConfig: vi.fn((d) => ({ ...d, pollerConfigTransformed: true })),
  transformDiscoveryPollerConfigSetting: vi.fn((d) => ({
    ...d,
    pollerConfigSettingTransformed: true,
  })),
  transformDiscoveryPollerConfigSettingForServer: vi.fn((d) => ({
    ...d,
    pollerConfigSettingForServer: true,
  })),
  transformAgentLogRequest: vi.fn((d) => ({ ...d, logTransformed: true })),
  tranformCrendetialProfile: vi.fn((d) => ({ ...d, credentialTransformed: true })),
  transformCreateCredentialProfileForServer: vi.fn((d) => ({ ...d, credentialForServer: true })),
  transformPollerBuild: vi.fn((d) => ({ ...d, pollerBuildTransformed: true })),
  transformAgentOverviewKpi: vi.fn((d) => ({ ...d, kpiTransformed: true })),
  transformAgentActionsInstallations: vi.fn((d) => ({ ...d, installationsTransformed: true })),
  transformAgentTaskHistory: vi.fn((d) => ({ ...d, taskHistoryTransformed: true })),
  transformEndpointSettings: vi.fn((d) => ({ ...d, endpointSettingsTransformed: true })),
  transformEndpointSettingsForServer: vi.fn((d) => ({ ...d, endpointSettingsForServer: true })),
  transformEndpointAudit: vi.fn((d) => ({ ...d, endpointAuditTransformed: true })),
}))

import api from '@/api'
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
} from '../discovery-agents-api.js'

import {
  transformDiscoveryAgents,
  transformAgentSetting,
  transformAgentSettingForServer,
  transformMobileAgentSetting,
  transformDiscoveryPollerConfig,
  transformPollerBuild,
  transformEndpointSettings,
  transformEndpointSettingsForServer,
  transformEndpointAudit,
  tranformCrendetialProfile,
  transformCreateCredentialProfileForServer,
} from '@/data/discovery-agents'

describe('discovery-agents-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getDiscoveryAgentsApi', () => {
    it('posts to /endpoint/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getDiscoveryAgentsApi({}, {}, 50, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/endpoint/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: { offset: 0, size: 50 } })
      )
    })

    it('returns structured items and total', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getDiscoveryAgentsApi({}, {}, 10, 0)
      expect(result.total).toBe(1)
      expect(result.items).toHaveLength(1)
      expect(transformDiscoveryAgents).toHaveBeenCalled()
    })

    it('defaults size to 1000 when limit is undefined', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getDiscoveryAgentsApi({}, {}, undefined, 0)
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ size: 1000 }) })
      )
    })

    it('includes archived qualifier when filters has archived key', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const { buildRelationalQualificationStructure } = await import('@/data/qualification')
      await getDiscoveryAgentsApi({}, { archived: true }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'removed',
        'equal',
        true,
        'boolean',
        'db'
      )
    })

    it('sends excludeArchivedAgent param only when additionalParams is passed', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getDiscoveryAgentsApi({}, {}, 50, 0, { excludeArchivedAgent: true })
      expect(api.post).toHaveBeenLastCalledWith(
        '/endpoint/search/byqual',
        expect.any(Object),
        expect.objectContaining({
          params: { offset: 0, size: 50, excludeArchivedAgent: true },
        })
      )
      await getDiscoveryAgentsApi({}, {}, 50, 0)
      expect(api.post).toHaveBeenLastCalledWith(
        '/endpoint/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: { offset: 0, size: 50 } })
      )
    })
  })

  describe('getEndpointsByQualApi', () => {
    it('posts to /agent/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getEndpointsByQualApi({}, {}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/agent/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })
  })

  describe('deleteSingleCredentialProfileApi', () => {
    it('calls DELETE on correct credential profile endpoint', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteSingleCredentialProfileApi(5)
      expect(api.delete).toHaveBeenCalledWith('/credentialprofile/5', expect.any(Object))
    })
  })

  describe('deleteDiscoveryAgentsApi', () => {
    it('calls DELETE on agent bulk/delete endpoint', async () => {
      api.delete.mockResolvedValueOnce({ successIds: [], failerIds: {} })
      await deleteDiscoveryAgentsApi([1, 2], true)
      expect(api.delete).toHaveBeenCalledWith(
        '/agent/bulk/delete',
        expect.objectContaining({ data: { objectIds: [1, 2] } })
      )
    })

    it('returns failed entries', async () => {
      api.delete.mockResolvedValueOnce({
        successIds: [],
        failerIds: { 3: { userMessage: 'cannot delete' } },
      })
      const result = await deleteDiscoveryAgentsApi([3], true)
      expect(result.failed).toEqual([{ id: 3, message: 'cannot delete' }])
    })

    it('sends archiveEndPointScope=true when archiving with the option checked', async () => {
      api.delete.mockResolvedValueOnce({ successIds: [], failerIds: {} })
      await deleteDiscoveryAgentsApi([1, 2], false, true)
      expect(api.delete).toHaveBeenCalledWith(
        '/agent/bulk/delete',
        expect.objectContaining({
          params: { isPermanentDelete: false, archiveEndPointScope: true },
        })
      )
    })

    it('sends archiveEndPointScope=false when archiving with the option unchecked', async () => {
      api.delete.mockResolvedValueOnce({ successIds: [], failerIds: {} })
      await deleteDiscoveryAgentsApi([1, 2], false, false)
      expect(api.delete).toHaveBeenCalledWith(
        '/agent/bulk/delete',
        expect.objectContaining({
          params: { isPermanentDelete: false, archiveEndPointScope: false },
        })
      )
    })

    it('omits archiveEndPointScope entirely when not supplied', async () => {
      api.delete.mockResolvedValueOnce({ successIds: [], failerIds: {} })
      await deleteDiscoveryAgentsApi([1, 2], true)
      expect(api.delete).toHaveBeenCalledWith(
        '/agent/bulk/delete',
        expect.objectContaining({ params: { isPermanentDelete: true } })
      )
    })
  })

  describe('getPollerUpgradeHistoryApi', () => {
    it('posts to /pollerupgradehistory/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getPollerUpgradeHistoryApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/pollerupgradehistory/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: { offset: 0, size: 10 } })
      )
    })

    it('returns items and total', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getPollerUpgradeHistoryApi({}, 10, 0)
      expect(result.total).toBe(1)
      expect(result.items).toHaveLength(1)
    })
  })

  describe('restoreDiscoveryAgentsApi', () => {
    it('calls PATCH on agent bulk/restore endpoint', async () => {
      api.patch.mockResolvedValueOnce({ successIds: [], failerIds: {} })
      await restoreDiscoveryAgentsApi([1, 2])
      expect(api.patch).toHaveBeenCalledWith(
        '/agent/bulk/restore',
        expect.objectContaining({ objectIds: [1, 2] })
      )
    })
  })

  describe('getAgentByAssetApi', () => {
    it('calls GET on asset agent endpoint', async () => {
      api.get.mockResolvedValueOnce({ id: 1 })
      await getAgentByAssetApi(42)
      expect(api.get).toHaveBeenCalledWith('/42/agent', expect.objectContaining({ notify: false }))
    })

    it('transforms response with transformDiscoveryAgents', async () => {
      api.get.mockResolvedValueOnce({ id: 1 })
      const result = await getAgentByAssetApi(1)
      expect(transformDiscoveryAgents).toHaveBeenCalledWith({ id: 1 })
      expect(result.agentTransformed).toBe(true)
    })
  })

  describe('upgradePollerApi', () => {
    it('calls PATCH on /poller/bulk/upgrade', async () => {
      api.patch.mockResolvedValueOnce({})
      await upgradePollerApi([1, 2])
      expect(api.patch).toHaveBeenCalledWith(
        '/poller/bulk/upgrade',
        expect.objectContaining({ objectIds: [1, 2] })
      )
    })

    // bulk-actions.vue reads `response.failed` straight off this — the shape is
    // the contract, not an implementation detail.
    it('maps failerIds to a failed list of { id, message }', async () => {
      api.patch.mockResolvedValueOnce({
        successIds: [1],
        failerIds: { 2: { userMessage: 'Poller unreachable' } },
      })
      const result = await upgradePollerApi([1, 2])
      expect(result).toEqual({ failed: [{ id: 2, message: 'Poller unreachable' }] })
    })

    it('returns an empty failed list when the response carries no failerIds', async () => {
      api.patch.mockResolvedValueOnce({ successIds: [1, 2] })
      await expect(upgradePollerApi([1, 2])).resolves.toEqual({ failed: [] })
    })

    it('tolerates an empty response body', async () => {
      api.patch.mockResolvedValueOnce(undefined)
      await expect(upgradePollerApi([1])).resolves.toEqual({ failed: [] })
    })
  })

  describe('getAgentSettingApi', () => {
    it('calls GET on /agentpreference/setting', async () => {
      api.get.mockResolvedValueOnce({ setting: 'value' })
      await getAgentSettingApi()
      expect(api.get).toHaveBeenCalledWith(
        '/agentpreference/setting',
        expect.objectContaining({ notify: false })
      )
    })

    it('transforms response with transformAgentSetting', async () => {
      api.get.mockResolvedValueOnce({ setting: 'value' })
      const result = await getAgentSettingApi()
      expect(transformAgentSetting).toHaveBeenCalledWith({ setting: 'value' })
      expect(result.agentSettingTransformed).toBe(true)
    })
  })

  describe('getEndpointSettingsApi', () => {
    it('calls GET on /endpoint-settings', async () => {
      api.get.mockResolvedValueOnce({ scope: 'all' })
      await getEndpointSettingsApi()
      expect(api.get).toHaveBeenCalledWith(
        '/endpoint-settings',
        expect.objectContaining({ notify: false })
      )
    })

    it('transforms response with transformEndpointSettings', async () => {
      api.get.mockResolvedValueOnce({ scope: 'all' })
      const result = await getEndpointSettingsApi()
      expect(transformEndpointSettings).toHaveBeenCalled()
      expect(result.endpointSettingsTransformed).toBe(true)
    })
  })

  describe('updateEndpointSettingsApi', () => {
    it('calls PATCH on /endpoint-settings with transformed data', async () => {
      api.patch.mockResolvedValueOnce({ scope: 'all' })
      await updateEndpointSettingsApi({ scope: 'limited' })
      expect(transformEndpointSettingsForServer).toHaveBeenCalledWith({ scope: 'limited' })
      expect(api.patch).toHaveBeenCalledWith(
        '/endpoint-settings',
        expect.objectContaining({ endpointSettingsForServer: true }),
        expect.any(Object)
      )
    })
  })

  describe('getEndpointAuditApi', () => {
    it('posts to /configurationactivity', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getEndpointAuditApi({ filter: 'x' }, 20, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/configurationactivity',
        { filter: 'x' },
        expect.objectContaining({ params: { size: 20, offset: 0 } })
      )
    })

    it('transforms items with transformEndpointAudit', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getEndpointAuditApi({}, 10, 0)
      expect(transformEndpointAudit).toHaveBeenCalled()
      expect(result.items[0].endpointAuditTransformed).toBe(true)
    })
  })

  describe('updateAgentSetting', () => {
    it('calls PATCH with transformed setting and transforms response', async () => {
      api.patch.mockResolvedValueOnce({ pref: 'val' })
      const result = await updateAgentSetting({ heartbeat: 60 })
      expect(transformAgentSettingForServer).toHaveBeenCalledWith({ heartbeat: 60 })
      expect(api.patch).toHaveBeenCalledWith(
        '/agentpreference/setting',
        expect.objectContaining({ agentSettingForServer: true }),
        expect.any(Object)
      )
      expect(result.agentSettingTransformed).toBe(true)
    })
  })

  describe('getMobileAgentSettingsApi', () => {
    it('calls GET on /mobilediscoveryconfig', async () => {
      api.get.mockResolvedValueOnce({ config: 'val' })
      await getMobileAgentSettingsApi()
      expect(api.get).toHaveBeenCalledWith(
        '/mobilediscoveryconfig',
        expect.objectContaining({ notify: false })
      )
    })

    it('transforms response with transformMobileAgentSetting', async () => {
      api.get.mockResolvedValueOnce({ config: 'val' })
      const result = await getMobileAgentSettingsApi()
      expect(transformMobileAgentSetting).toHaveBeenCalled()
      expect(result.mobileSettingTransformed).toBe(true)
    })
  })

  describe('getCredentialProfileApi', () => {
    it('posts to /credentialprofile/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getCredentialProfileApi({}, ['snmp'], 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/credentialprofile/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ offset: 0, size: 10 }) })
      )
    })

    it('transforms items with tranformCrendetialProfile', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getCredentialProfileApi({}, ['snmp'], 10, 0)
      expect(tranformCrendetialProfile).toHaveBeenCalled()
      expect(result.items[0].credentialTransformed).toBe(true)
    })
  })

  describe('createCredentialProfileApi', () => {
    it('posts to /credentialprofile with transformed data', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await createCredentialProfileApi({ name: 'cred' }, 'snmp')
      expect(transformCreateCredentialProfileForServer).toHaveBeenCalledWith({ name: 'cred' })
      expect(api.post).toHaveBeenCalledWith(
        '/credentialprofile',
        expect.objectContaining({ credentialType: 'snmp', credentialForServer: true }),
        expect.any(Object)
      )
    })
  })

  describe('getPollerBuildApi', () => {
    it('posts to /pollerbuild/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getPollerBuildApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/pollerbuild/search/byqual',
        {},
        expect.objectContaining({ params: { offset: 0, size: 10 } })
      )
    })

    it('transforms items with transformPollerBuild', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getPollerBuildApi({}, 10, 0)
      expect(transformPollerBuild).toHaveBeenCalled()
      expect(result.items[0].pollerBuildTransformed).toBe(true)
    })
  })

  describe('getDiscoverPollerConfigApi', () => {
    it('posts to /poller/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getDiscoverPollerConfigApi({}, {}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/poller/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('transforms items with transformDiscoveryPollerConfig', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getDiscoverPollerConfigApi({}, {}, 10, 0)
      expect(transformDiscoveryPollerConfig).toHaveBeenCalled()
      expect(result.items[0].pollerConfigTransformed).toBe(true)
    })
  })

  describe('getDiscoveryPollerConfigSettingsApi', () => {
    it('calls GET on /poller/config', async () => {
      api.get.mockResolvedValueOnce({ config: 'val' })
      await getDiscoveryPollerConfigSettingsApi()
      expect(api.get).toHaveBeenCalledWith(
        '/poller/config',
        expect.objectContaining({ notify: false })
      )
    })
  })

  describe('deleteDiscoveryPollerConfigApi', () => {
    it('calls DELETE on /poller/bulk/delete', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteDiscoveryPollerConfigApi([1, 2])
      expect(api.delete).toHaveBeenCalledWith(
        '/poller/bulk/delete',
        expect.objectContaining({ data: { objectIds: [1, 2] } })
      )
    })
  })

  describe('deleteCredentialProfileApi', () => {
    it('calls DELETE on /credentialprofile/bulk/delete', async () => {
      api.delete.mockResolvedValueOnce({ successIds: [], failerIds: {} })
      await deleteCredentialProfileApi([1], true)
      expect(api.delete).toHaveBeenCalledWith(
        '/credentialprofile/bulk/delete',
        expect.objectContaining({ data: { objectIds: [1] } })
      )
    })
  })

  describe('requestLogApi', () => {
    it('calls GET for agent type', async () => {
      api.get.mockResolvedValueOnce({})
      await requestLogApi(5, 'agent')
      expect(api.get).toHaveBeenCalledWith('/agent/log-download-request/5', expect.any(Object))
    })

    it('calls PATCH for rdp_agent type', async () => {
      api.patch.mockResolvedValueOnce({})
      await requestLogApi(5, 'rdp_agent')
      expect(api.patch).toHaveBeenCalledWith(
        '/rdpagent/5',
        expect.objectContaining({ sendLogDownloadRequest: true }),
        expect.any(Object)
      )
    })

    it('calls GET for integration_connector type', async () => {
      api.get.mockResolvedValueOnce({})
      await requestLogApi(5, 'integration_connector')
      expect(api.get).toHaveBeenCalledWith(
        '/integration_connector/log-download-request/5',
        expect.any(Object)
      )
    })

    it('returns undefined for unknown type', async () => {
      const result = await requestLogApi(5, 'unknown')
      expect(result).toBeUndefined()
    })
  })

  describe('getAgentOverviewKpiApi', () => {
    it('calls GET on /analytics/agent/overview/kpi', async () => {
      api.get.mockResolvedValueOnce({ total: 10 })
      await getAgentOverviewKpiApi()
      expect(api.get).toHaveBeenCalledWith('/analytics/agent/overview/kpi')
    })
  })

  describe('getEndpointScopeQualificationSupportedDataApi', () => {
    it('calls GET on endpoint_view qualification endpoint', async () => {
      api.get.mockResolvedValueOnce({ qualifications: [] })
      await getEndpointScopeQualificationSupportedDataApi()
      expect(api.get).toHaveBeenCalledWith(
        '/endpoint_view/workflow/qualification/supportedData',
        expect.objectContaining({ notify: false })
      )
    })

    it('transforms qualifications', async () => {
      const { transformAvailableQualification } = await import('@/data/qualification')
      api.get.mockResolvedValueOnce({ qualifications: [{ id: 1 }] })
      const result = await getEndpointScopeQualificationSupportedDataApi()
      expect(transformAvailableQualification).toHaveBeenCalled()
      expect(result).toHaveLength(1)
      expect(result[0].qualTransformed).toBe(true)
    })
  })

  describe('bulkDeleteEndpointScopeApi', () => {
    it('calls DELETE on /endpointscope/bulk/delete', async () => {
      api.delete.mockResolvedValueOnce({})
      await bulkDeleteEndpointScopeApi([1, 2])
      expect(api.delete).toHaveBeenCalledWith(
        '/endpointscope/bulk/delete',
        expect.objectContaining({ data: { objectIds: [1, 2] } })
      )
    })
  })

  describe('deleteAgentApi', () => {
    it('calls DELETE on /agentbuildautomation/agentbuild/remove', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteAgentApi()
      expect(api.delete).toHaveBeenCalledWith(
        '/agentbuildautomation/agentbuild/remove',
        expect.any(Object)
      )
    })
  })

  describe('getAgentsLogApi', () => {
    it('posts to type/id/loghistory/search/byqual endpoint', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAgentsLogApi('agent', 5, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/agent/5/loghistory/search/byqual',
        {},
        expect.objectContaining({ params: { offset: 0, size: 10 } })
      )
    })
  })

  describe('getMobileAgentSettingsQrCodeApi', () => {
    it('calls GET on /mobilediscoveryconfig/qrcode', async () => {
      api.get.mockResolvedValueOnce({ qrcode: 'data' })
      await getMobileAgentSettingsQrCodeApi()
      expect(api.get).toHaveBeenCalledWith('/mobilediscoveryconfig/qrcode')
    })
  })

  describe('updatePollerBuild', () => {
    it('calls PATCH on /pollerbuild/:id', async () => {
      api.patch.mockResolvedValueOnce({ id: 1 })
      await updatePollerBuild({ id: 1, files: [{ name: 'build.zip' }] })
      expect(api.patch).toHaveBeenCalledWith(
        '/pollerbuild/1',
        expect.objectContaining({ pollerBuildAttachment: { name: 'build.zip' } }),
        expect.any(Object)
      )
    })

    it('transforms response with transformPollerBuild', async () => {
      api.patch.mockResolvedValueOnce({ id: 1 })
      const result = await updatePollerBuild({ id: 1, files: [] })
      expect(transformPollerBuild).toHaveBeenCalled()
      expect(result.pollerBuildTransformed).toBe(true)
    })
  })

  describe('restoreCredentialProfileApi', () => {
    it('calls PATCH on /credentialprofile/bulk/restore', async () => {
      api.patch.mockResolvedValueOnce({ successIds: [], failerIds: {} })
      await restoreCredentialProfileApi([1, 2])
      expect(api.patch).toHaveBeenCalledWith(
        '/credentialprofile/bulk/restore',
        expect.objectContaining({ objectIds: [1, 2] })
      )
    })
  })

  describe('toggleEnableCredentialProfileApi', () => {
    it('calls PATCH on credentialprofile/:id', async () => {
      api.patch.mockResolvedValueOnce({ id: 1 })
      await toggleEnableCredentialProfileApi(5, { disabled: false })
      expect(api.patch).toHaveBeenCalledWith(
        'credentialprofile/5',
        { disabled: false },
        expect.any(Object)
      )
    })

    it('transforms response with tranformCrendetialProfile', async () => {
      api.patch.mockResolvedValueOnce({ id: 1 })
      const result = await toggleEnableCredentialProfileApi(5, { disabled: false })
      expect(tranformCrendetialProfile).toHaveBeenCalled()
      expect(result.credentialTransformed).toBe(true)
    })
  })

  describe('updateCredentialProfileApi', () => {
    it('calls PATCH on /credentialprofile/:id', async () => {
      api.patch.mockResolvedValueOnce({ id: 1 })
      await updateCredentialProfileApi({ id: 1, name: 'updated' })
      expect(transformCreateCredentialProfileForServer).toHaveBeenCalled()
      expect(api.patch).toHaveBeenCalledWith(
        '/credentialprofile/1',
        expect.objectContaining({ credentialForServer: true }),
        expect.any(Object)
      )
    })
  })

  describe('updateDiscoveryPollerConfigSettingsApi', () => {
    it('calls PATCH on /poller/config', async () => {
      api.patch.mockResolvedValueOnce({ config: 'updated' })
      await updateDiscoveryPollerConfigSettingsApi({ interval: 60 })
      expect(api.patch).toHaveBeenCalledWith(
        '/poller/config',
        expect.objectContaining({ pollerConfigSettingForServer: true }),
        expect.any(Object)
      )
    })
  })
})
