import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: () => (key, p) => (p ? `${key}(${p.resource})` : key),
  getRootPluaralTranslator: () => (key, n) => (n ? `${key}#${n}` : key),
}))
vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: (q) => ({ flat: q }),
  buildRelationalQualificationStructure: (field, op, val, type, mode) => ({
    field,
    op,
    val,
    type,
    mode,
  }),
  transformAvailableQualification: (q) => ({ ...q, qualT: true }),
}))
vi.mock('@/data/discovery-agents', () => {
  const t = (tag) => (d) => ({ ...d, [tag]: true })
  const s = (tag) => (d) => ({ server: tag, ...d })
  return {
    transformDiscoveryAgents: t('agentT'),
    transformAgentSetting: t('settingT'),
    transformAgentSettingForServer: s('agentSetting'),
    transformMobileAgentSetting: t('mobileT'),
    transformMobileAgentSettingForServer: s('mobile'),
    transformDiscoveryPollerConfig: t('pollerT'),
    transformDiscoveryPollerConfigSetting: t('pollerSettingT'),
    transformDiscoveryPollerConfigSettingForServer: s('pollerSetting'),
    transformAgentLogRequest: t('logT'),
    tranformCrendetialProfile: t('credT'),
    transformCreateCredentialProfileForServer: s('cred'),
    transformPollerBuild: t('buildT'),
    transformAgentOverviewKpi: t('kpiT'),
    transformAgentActionsInstallations: t('instT'),
    transformAgentTaskHistory: t('historyT'),
    transformEndpointSettings: t('endpointT'),
    transformEndpointSettingsForServer: s('endpoint'),
    transformEndpointAudit: t('auditT'),
  }
})

import api from '@/api'
import { successToast } from '@ui'
import * as A from '../discovery-agents-api'

const removed = { field: 'removed', op: 'equal', val: true, type: 'boolean', mode: 'db' }
const flat = (q) => ({ qualDetails: { flat: q } })

describe('discovery-agents-api branches', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    ;['get', 'post', 'patch', 'delete'].forEach((m) => api[m].mockResolvedValue({}))
  })

  describe('search-by-qual paging and qualifications', () => {
    const quals = [{ field: 'name' }]
    it.each([
      [
        'getDiscoveryAgentsApi',
        (a) => A.getDiscoveryAgentsApi({ quals }, {}, ...a),
        '/endpoint/search/byqual',
      ],
      [
        'getEndpointsByQualApi',
        (a) => A.getEndpointsByQualApi({ quals }, {}, ...a),
        '/agent/search/byqual',
      ],
      [
        'getMobileAgentsApi',
        (a) => A.getMobileAgentsApi({ quals }, ...a),
        '/agent/mobile/search/byqual',
      ],
      [
        'getDiscoverPollerConfigApi',
        (a) => A.getDiscoverPollerConfigApi({}, { quals }, ...a),
        '/poller/search/byqual',
      ],
      [
        'getUpgradeAgentApi',
        (a) => A.getUpgradeAgentApi({ quals }, ...a),
        '/endpoint/eligibleforupgrade',
      ],
      [
        'searchAgentActionsInstallationsApi',
        (a) => A.searchAgentActionsInstallationsApi(7, { quals }, ...a),
        '/remotedeployment/7/installations',
      ],
    ])('%s', async (_, call, url) => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 9 })
      const result = await call([undefined, undefined])
      expect(api.post).toHaveBeenLastCalledWith(url, flat(quals), {
        params: { offset: 0, size: 1000 },
        notify: false,
      })
      expect(result.total).toBe(9)
      expect(result.items).toHaveLength(1)

      await call([25, 50])
      expect(api.post.mock.calls.at(-1)[2].params).toEqual({ offset: 50, size: 25 })

      await call([0, 0])
      expect(api.post.mock.calls.at(-1)[2].params.size).toBe(0)
    })

    it.each([
      ['getDiscoveryAgentsApi', () => A.getDiscoveryAgentsApi(undefined, {}, 5, 0)],
      ['getEndpointsByQualApi', () => A.getEndpointsByQualApi(undefined, undefined, 5, 0)],
      ['getMobileAgentsApi', () => A.getMobileAgentsApi(undefined, 5, 0)],
      ['getDiscoverPollerConfigApi', () => A.getDiscoverPollerConfigApi({}, undefined, 5, 0)],
      ['getUpgradeAgentApi', () => A.getUpgradeAgentApi(undefined, 5, 0)],
      [
        'searchAgentActionsInstallationsApi',
        () => A.searchAgentActionsInstallationsApi(1, undefined, 5, 0),
      ],
    ])('%s omits qualDetails when there is no criteria', async (_, call) => {
      await call()
      expect(api.post.mock.calls.at(-1)[1]).toEqual({ qualDetails: undefined })
    })

    it('missing objectList yields an empty list', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })
      await expect(A.getMobileAgentsApi({}, 5, 0)).resolves.toEqual({ items: [], total: 0 })
      await expect(A.getUpgradeAgentApi({}, 5, 0)).resolves.toEqual({ items: [], total: 0 })
      await expect(A.searchAgentActionsInstallationsApi(1, {}, 5, 0)).resolves.toEqual({
        items: [],
        total: 0,
      })
      await expect(A.agentTaskHistoryApi(1, undefined, 5, 0)).resolves.toEqual({
        items: [],
        total: 0,
      })
    })

    it.each([
      ['getEndpointsByQualApi', (s) => A.getEndpointsByQualApi({}, {}, 5, 0, s)],
      ['getMobileAgentsApi', (s) => A.getMobileAgentsApi({}, 5, 0, s)],
      ['getDiscoverPollerConfigApi', (s) => A.getDiscoverPollerConfigApi({}, {}, 5, 0, s)],
    ])('%s forwards sort_by only when a column is given', async (_, call) => {
      await call('name')
      expect(api.post.mock.calls.at(-1)[2].params.sort_by).toBe('name')
      await call(undefined)
      expect(api.post.mock.calls.at(-1)[2].params).not.toHaveProperty('sort_by')
    })

    it('transforms items with the matching transformer', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
      expect((await A.getMobileAgentsApi({}, 5, 0)).items[0].agentT).toBe(true)
      expect((await A.getDiscoverPollerConfigApi({}, {}, 5, 0)).items[0].pollerT).toBe(true)
      expect((await A.searchAgentActionsInstallationsApi(1, {}, 5, 0)).items[0].instT).toBe(true)
      expect((await A.agentTaskHistoryApi(1, undefined, 5, 0)).items[0].historyT).toBe(true)
    })
  })

  describe('archived filters', () => {
    it('getDiscoveryAgentsApi appends removed=true after existing quals', async () => {
      await A.getDiscoveryAgentsApi({ quals: [{ field: 'x' }] }, { archived: true }, 5, 0)
      expect(api.post.mock.calls[0][1]).toEqual(flat([{ field: 'x' }, removed]))
    })

    it.each([
      ['no filters', undefined, [{ field: 'x' }]],
      ['archived', { archived: true }, [{ field: 'x' }, removed]],
      ['other keys', { foo: 1 }, [{ field: 'x' }]],
    ])('getEndpointsByQualApi with %s', async (_, filters, expected) => {
      await A.getEndpointsByQualApi({ quals: [{ field: 'x' }] }, filters, 5, 0)
      expect(api.post.mock.calls[0][1]).toEqual(flat(expected))
    })

    it('does not mutate the caller quals', async () => {
      const quals = [{ field: 'x' }]
      await A.getDiscoveryAgentsApi({ quals }, { archived: true }, 5, 0)
      expect(quals).toHaveLength(1)
    })
  })

  describe('getDiscoverPollerConfigApi filters', () => {
    it.each([
      [
        'name',
        { name: 'p1' },
        [{ field: 'name', op: 'contains', val: 'p1', type: 'string', mode: 'db' }],
      ],
      [
        'nmapEnabled',
        { nmapEnabled: true },
        [{ field: 'nmapEnabled', op: 'equal', val: true, type: 'boolean', mode: 'db' }],
      ],
      [
        'selectedItemNames',
        { selectedItemNames: ['a'] },
        [{ field: 'name', op: 'in', val: ['a'], type: 'string', mode: 'db' }],
      ],
      ['ids', { ids: [1, 2] }, [{ field: 'id', op: 'in', val: [1, 2], type: 'long', mode: 'db' }]],
      ['empty selectedItemNames', { selectedItemNames: [] }, []],
      ['empty name', { name: '' }, []],
    ])('%s', async (_, filters, quals) => {
      await A.getDiscoverPollerConfigApi(filters, undefined, 5, 0)
      expect(api.post.mock.calls[0][1]).toEqual({
        qualDetails: quals.length ? { flat: quals } : undefined,
      })
    })
  })

  describe('getCredentialProfileApi filters', () => {
    const type = { field: 'credentialType', op: 'in', val: ['snmp'], type: 'enum', mode: 'db' }
    it.each([
      ['none', {}, [type]],
      [
        'name',
        { name: 'n' },
        [type, { field: 'name', op: 'contains', val: 'n', type: 'string', mode: 'db' }],
      ],
      ['archived', { filterType: 'archived' }, [type, removed]],
      [
        'enabled',
        { filterType: 'enabled' },
        [type, { field: 'disabled', op: 'equal', val: false, type: 'boolean', mode: 'db' }],
      ],
      [
        'disabled',
        { filterType: 'disabled' },
        [type, { field: 'disabled', op: 'equal', val: true, type: 'boolean', mode: 'db' }],
      ],
      ['ids', { ids: [4] }, [type, { field: 'id', op: 'in', val: [4], type: 'long', mode: 'db' }]],
    ])('%s', async (_, filters, quals) => {
      await A.getCredentialProfileApi(filters, ['snmp'], 5, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/credentialprofile/search/byqual',
        { qualDetails: { flat: quals } },
        { params: { offset: 0, size: 5 }, notify: false }
      )
    })

    it('extra params are merged after paging', async () => {
      await A.getCredentialProfileApi({}, ['snmp'], 5, 3, { foo: 1 })
      expect(api.post.mock.calls[0][2].params).toEqual({ offset: 3, size: 5, foo: 1 })
    })
  })

  describe('getDiscoveryAgentsApi / getUpgradeAgentApi extra params', () => {
    it.each([
      ['agents', (p) => A.getDiscoveryAgentsApi({}, {}, 5, 2, p)],
      ['upgrade', (p) => A.getUpgradeAgentApi({}, 5, 2, p)],
    ])('%s: explicit paging beats caller params', async (_, call) => {
      await call({ offset: 99, size: 99, extra: 'e' })
      expect(api.post.mock.calls[0][2].params).toEqual({ offset: 2, size: 5, extra: 'e' })
    })
  })

  describe('getPollerUpgradeHistoryApi', () => {
    it('filters by poller name', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
      const r = await A.getPollerUpgradeHistoryApi({ name: 'p' }, 5, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/pollerupgradehistory/search/byqual',
        {
          qualDetails: {
            flat: [{ field: 'pollerName', op: 'contains', val: 'p', type: 'string', mode: 'db' }],
          },
        },
        { params: { offset: 0, size: 5 } }
      )
      expect(r).toEqual({ items: [{ id: 1 }], total: 1 })
    })

    it.each([
      ['no name key', {}],
      ['empty name', { name: '' }],
    ])('sends no qualification for %s', async (_, filters) => {
      api.post.mockResolvedValue({})
      const r = await A.getPollerUpgradeHistoryApi(filters, undefined, undefined)
      expect(api.post.mock.calls[0][1]).toEqual({ qualDetails: undefined })
      expect(api.post.mock.calls[0][2].params).toEqual({ offset: 0, size: 1000 })
      expect(r).toEqual({ items: [], total: undefined })
    })
  })

  describe('bulk delete / archive toasts', () => {
    it.each([
      ['permanent single', true, [1], 'deleted_successfully(discovery_agent#1)'],
      ['permanent multiple', true, [1, 2], 'deleted_successfully_multiple(discovery_agent#2)'],
      ['archive single', false, [1], 'archived_successfully(discovery_agent#1)'],
      ['archive multiple', false, [1, 2], 'archived_successfully_multiple(discovery_agent#2)'],
      ['unspecified single', undefined, [1], 'archived_successfully(discovery_agent#1)'],
      [
        'unspecified multiple',
        undefined,
        [1, 2],
        'archived_successfully_multiple(discovery_agent#2)',
      ],
    ])('deleteDiscoveryAgentsApi %s', async (_, perm, successIds, text) => {
      api.delete.mockResolvedValue({ successIds })
      await A.deleteDiscoveryAgentsApi(successIds, perm)
      expect(successToast).toHaveBeenCalledWith(`${successIds.length} ${text}`)
      expect(api.delete.mock.calls[0][1].params).toEqual({ isPermanentDelete: perm })
    })

    it('does not toast when nothing succeeded and reports failures with numeric ids', async () => {
      api.delete.mockResolvedValue({ successIds: [], failerIds: { 5: { userMessage: 'nope' } } })
      const r = await A.deleteDiscoveryAgentsApi([5], true)
      expect(successToast).not.toHaveBeenCalled()
      expect(r).toEqual({ failed: [{ id: 5, message: 'nope' }] })
    })

    it('tolerates a response without success or failure lists', async () => {
      api.delete.mockResolvedValue({})
      await expect(A.deleteDiscoveryAgentsApi([1], true)).resolves.toEqual({ failed: [] })
    })

    it.each([
      ['single', [1], 'archived_successfully(credential_profile#1)'],
      ['multiple', [1, 2], 'archived_successfully_multiple(credential_profile#2)'],
    ])('deleteCredentialProfileApi %s', async (_, ids, text) => {
      api.delete.mockResolvedValue({ successIds: ids, failerIds: { 9: { userMessage: 'm' } } })
      const r = await A.deleteCredentialProfileApi(ids, false)
      expect(api.delete).toHaveBeenCalledWith('/credentialprofile/bulk/delete', {
        data: { objectIds: ids },
        params: { isPermanentDelete: false },
      })
      expect(successToast).toHaveBeenCalledWith(`${ids.length} ${text}`)
      expect(r).toEqual({ failed: [{ id: 9, message: 'm' }] })
    })

    it('deleteCredentialProfileApi stays quiet without successes', async () => {
      api.delete.mockResolvedValue({})
      await expect(A.deleteCredentialProfileApi([1], true)).resolves.toEqual({ failed: [] })
      expect(successToast).not.toHaveBeenCalled()
    })
  })

  describe('restore', () => {
    it.each([
      [
        'restoreDiscoveryAgentsApi',
        A.restoreDiscoveryAgentsApi,
        '/agent/bulk/restore',
        'discovery_agent',
      ],
      [
        'restoreCredentialProfileApi',
        A.restoreCredentialProfileApi,
        '/credentialprofile/bulk/restore',
        'credential_profile',
      ],
    ])('%s', async (_, fn, url, resource) => {
      api.patch.mockResolvedValue({ successIds: [1], failerIds: { 2: { userMessage: 'x' } } })
      const r = await fn([1, 2])
      expect(api.patch).toHaveBeenCalledWith(url, { objectIds: [1, 2] })
      expect(successToast).toHaveBeenCalledWith(`1 updated_successfully(${resource}#1)`)
      expect(r.failed).toEqual([{ id: 2, message: 'x' }])

      api.patch.mockResolvedValue({ successIds: [1, 2] })
      await fn([1, 2])
      expect(successToast).toHaveBeenLastCalledWith(
        `2 updated_successfully_multiple(${resource}#2)`
      )

      successToast.mockClear()
      api.patch.mockResolvedValue({})
      await expect(fn([1])).resolves.toEqual({ failed: [] })
      expect(successToast).not.toHaveBeenCalled()
    })
  })

  describe('upgradePollerApi', () => {
    it('toasts only when the server accepted some ids', async () => {
      api.patch.mockResolvedValue({ successIds: [1] })
      await A.upgradePollerApi([1])
      expect(api.patch).toHaveBeenCalledWith('/poller/bulk/upgrade', { objectIds: [1] })
      expect(successToast).toHaveBeenCalledWith('upgrade_started_successfully')
    })

    it.each([[{ successIds: [] }], [{}], [undefined]])('no toast for %j', async (resp) => {
      api.patch.mockResolvedValue(resp)
      await A.upgradePollerApi([1])
      expect(successToast).not.toHaveBeenCalled()
    })
  })

  describe('single-resource endpoints', () => {
    it('getAgentByAssetApi uses the asset id and transforms', async () => {
      api.get.mockResolvedValue({ id: 3 })
      expect(await A.getAgentByAssetApi(8)).toEqual({ id: 3, agentT: true })
      expect(api.get).toHaveBeenCalledWith('/8/agent', { notify: false })
    })

    it('updatePollerBuild sends the first file or null', async () => {
      api.patch.mockResolvedValue({ id: 2 })
      const r = await A.updatePollerBuild({ id: 2, files: ['f1', 'f2'] })
      expect(api.patch.mock.calls[0][0]).toBe('/pollerbuild/2')
      expect(api.patch.mock.calls[0][1]).toEqual({ pollerBuildAttachment: 'f1' })
      expect(api.patch.mock.calls[0][2].message).toBe('updated_successfully(poller_installation)')
      expect(r.buildT).toBe(true)
      await A.updatePollerBuild({ id: 2, files: [] })
      expect(api.patch.mock.calls[1][1]).toEqual({ pollerBuildAttachment: null })
      await A.updatePollerBuild({ id: 2 })
      expect(api.patch.mock.calls[2][1]).toEqual({ pollerBuildAttachment: null })
    })

    it('getPollerBuildApi posts an empty body with paging', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
      const r = await A.getPollerBuildApi({}, undefined, 4)
      expect(api.post).toHaveBeenCalledWith(
        '/pollerbuild/search/byqual',
        {},
        { params: { offset: 4, size: 1000 } }
      )
      expect(r.items[0].buildT).toBe(true)
    })

    it('getAgentOverviewKpiApi transforms the KPI', async () => {
      api.get.mockResolvedValue({ a: 1 })
      expect(await A.getAgentOverviewKpiApi()).toEqual({ a: 1, kpiT: true })
      expect(api.get).toHaveBeenCalledWith('/analytics/agent/overview/kpi')
    })

    it.each([
      ['getAgentSettingApi', () => A.getAgentSettingApi(), '/agentpreference/setting', 'settingT'],
      [
        'getEndpointSettingsApi',
        () => A.getEndpointSettingsApi(),
        '/endpoint-settings',
        'endpointT',
      ],
      [
        'getMobileAgentSettingsApi',
        () => A.getMobileAgentSettingsApi(),
        '/mobilediscoveryconfig',
        'mobileT',
      ],
      [
        'getDiscoveryPollerConfigSettingsApi',
        () => A.getDiscoveryPollerConfigSettingsApi(),
        '/poller/config',
        'pollerSettingT',
      ],
    ])('%s GETs %s silently and transforms', async (_, call, url, tag) => {
      api.get.mockResolvedValue({ v: 1 })
      expect((await call())[tag]).toBe(true)
      expect(api.get).toHaveBeenCalledWith(url, { notify: false })
    })

    it('getMobileAgentSettingsQrCodeApi hits the qrcode endpoint', async () => {
      api.get.mockResolvedValue('qr')
      expect(await A.getMobileAgentSettingsQrCodeApi()).toBe('qr')
      expect(api.get).toHaveBeenCalledWith('/mobilediscoveryconfig/qrcode')
    })

    it('getEndpointScopeQualificationSupportedDataApi maps qualifications', async () => {
      api.get.mockResolvedValue({ qualifications: [{ k: 1 }] })
      expect(await A.getEndpointScopeQualificationSupportedDataApi()).toEqual([
        { k: 1, qualT: true },
      ])
      expect(api.get.mock.calls[0][0]).toBe('/endpoint_view/workflow/qualification/supportedData')
      api.get.mockResolvedValue({})
      expect(await A.getEndpointScopeQualificationSupportedDataApi()).toEqual([])
    })
  })

  describe('updates with notifications', () => {
    it.each([
      [
        'updateEndpointSettingsApi',
        () => A.updateEndpointSettingsApi({ a: 1 }),
        '/endpoint-settings',
        { server: 'endpoint', a: 1 },
        'updated_successfully(endpoint_scope_policy)',
      ],
      [
        'updateAgentSetting default key',
        () => A.updateAgentSetting({ a: 1 }),
        '/agentpreference/setting',
        { server: 'agentSetting', a: 1 },
        'updated_successfully(agent_setting)',
      ],
      [
        'updateAgentSetting custom key',
        () => A.updateAgentSetting({ a: 1 }, 'other'),
        '/agentpreference/setting',
        { server: 'agentSetting', a: 1 },
        'updated_successfully(other)',
      ],
      [
        'updateMobileAgentSettings',
        () => A.updateMobileAgentSettings({ a: 1 }),
        '/mobilediscoveryconfig',
        { server: 'mobile', a: 1 },
        'updated_successfully(mobile_agent_setting)',
      ],
      [
        'updateDiscoveryPollerConfigSettingsApi',
        () => A.updateDiscoveryPollerConfigSettingsApi({ a: 1 }),
        '/poller/config',
        { server: 'pollerSetting', a: 1 },
        'updated_successfully(discovery_poller)',
      ],
      [
        'updateAgentServerCommnucationPrerernce',
        () => A.updateAgentServerCommnucationPrerernce(true),
        '/agentpreference/setting',
        { optForMoreSecureCommunication: true },
        'updated_successfully(agent_setting)',
      ],
      [
        'updateCredentialProfileApi',
        () => A.updateCredentialProfileApi({ id: 4 }),
        '/credentialprofile/4',
        { server: 'cred', id: 4 },
        'updated_successfully(credential_profile)',
      ],
      [
        'toggleEnableCredentialProfileApi',
        () => A.toggleEnableCredentialProfileApi(6, { disabled: true }),
        'credentialprofile/6',
        { disabled: true },
        'updated_successfully(credential_profile)',
      ],
    ])('%s', async (_, call, url, body, message) => {
      api.patch.mockResolvedValue({ r: 1 })
      await call()
      expect(api.patch).toHaveBeenCalledWith(url, body, { message })
    })

    it('createCredentialProfileApi adds the credential type to the transformed body', async () => {
      await A.createCredentialProfileApi({ n: 1 }, 'snmp')
      expect(api.post).toHaveBeenCalledWith(
        '/credentialprofile',
        { server: 'cred', n: 1, credentialType: 'snmp' },
        { message: 'created_successfully(credential_profile)' }
      )
    })
  })

  describe('deletes', () => {
    it.each([
      [
        'deleteSingleCredentialProfileApi',
        () => A.deleteSingleCredentialProfileApi(3),
        '/credentialprofile/3',
        'deleted_successfully(credential_profile)',
      ],
      [
        'deleteAgentApi',
        () => A.deleteAgentApi(),
        '/agentbuildautomation/agentbuild/remove',
        'deleted_successfully(agent)',
      ],
    ])('%s', async (_, call, url, message) => {
      await call()
      expect(api.delete).toHaveBeenCalledWith(url, { message })
    })

    it.each([
      [
        'deleteDiscoveryPollerConfigApi',
        A.deleteDiscoveryPollerConfigApi,
        '/poller/bulk/delete',
        'deleted_successfully(discovery_poller)',
      ],
    ])('%s', async (_, fn, url, message) => {
      await fn([1, 2])
      expect(api.delete).toHaveBeenCalledWith(url, { data: { objectIds: [1, 2] }, message })
    })

    it.each([
      [[1], 'computer'],
      [[1, 2], 'computer#2'],
    ])('bulkDeleteEndpointScopeApi with %j labels %s', async (ids, label) => {
      await A.bulkDeleteEndpointScopeApi(ids)
      expect(api.delete).toHaveBeenCalledWith('/endpointscope/bulk/delete', {
        data: { objectIds: ids },
        message: `removed_successfully(${label})`,
      })
    })

    it.each([
      [undefined, {}],
      [true, { archiveEndPointScope: true }],
      [false, { archiveEndPointScope: false }],
    ])('archiveEndPointScope %s', async (flag, extra) => {
      await A.deleteDiscoveryAgentsApi([1], false, flag)
      expect(api.delete.mock.calls[0][1].params).toEqual({ isPermanentDelete: false, ...extra })
    })
  })

  describe('requestLogApi', () => {
    it.each([
      [
        'agent',
        'get',
        '/agent/log-download-request/5',
        undefined,
        'sent_successfully(request_agent_log)',
      ],
      [
        'rdp_agent',
        'patch',
        '/rdpagent/5',
        { sendLogDownloadRequest: true },
        'sent_successfully(request_rdp_log)',
      ],
      [
        'integration_connector',
        'get',
        '/integration_connector/log-download-request/5',
        undefined,
        'sent_successfully(request_integration_connector_log)',
      ],
      [
        'poller',
        'get',
        '/poller/log-download-request/5',
        undefined,
        'sent_successfully(request_poller_log)',
      ],
    ])('%s', (type, method, url, body, message) => {
      A.requestLogApi(5, type)
      const args = api[method].mock.calls[0]
      expect(args[0]).toBe(url)
      if (body) {
        expect(args[1]).toEqual(body)
        expect(args[2]).toEqual({ message })
      } else {
        expect(args[1]).toEqual({ message })
      }
    })

    it('unknown types do nothing', () => {
      expect(A.requestLogApi(5, 'x')).toBeUndefined()
      ;['get', 'patch', 'post'].forEach((m) => expect(api[m]).not.toHaveBeenCalled())
    })
  })

  describe('logs, history and audit', () => {
    it('getAgentsLogApi builds the typed URL', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
      const r = await A.getAgentsLogApi('poller', 4, undefined, 2)
      expect(api.post).toHaveBeenCalledWith(
        '/poller/4/loghistory/search/byqual',
        {},
        { params: { offset: 2, size: 1000 }, notify: false }
      )
      expect(r.items[0].logT).toBe(true)
    })

    it.each([
      ['with qualifications', [{ q: 1 }], { qualDetails: [{ q: 1 }] }],
      ['without', undefined, {}],
    ])('agentTaskHistoryApi %s', async (_, quals, body) => {
      await A.agentTaskHistoryApi(3, quals, 10, 0)
      expect(api.post).toHaveBeenCalledWith('/agent/3/history', body, {
        params: { offset: 0, size: 10 },
        notify: false,
      })
    })

    it.each([
      ['given', 20, 5, { size: 20, offset: 5 }],
      ['defaults', undefined, undefined, { size: 1000, offset: 0 }],
    ])('getEndpointAuditApi paging %s', async (_, size, offset, params) => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 3 })
      const r = await A.getEndpointAuditApi({ f: 1 }, size, offset)
      expect(api.post).toHaveBeenCalledWith('/configurationactivity', { f: 1 }, { params })
      expect(r).toEqual({ items: [{ id: 1, auditT: true }], total: 3 })
    })

    it('getEndpointAuditApi tolerates a missing objectList', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })
      expect((await A.getEndpointAuditApi({}, 1, 0)).items).toEqual([])
    })
  })

  describe('exportAgentActionHistoryApi', () => {
    it('toasts on success', async () => {
      await A.exportAgentActionHistoryApi('agent', { a: 1 })
      expect(api.post).toHaveBeenCalledWith('/analytics/download/agent/list', { a: 1 })
      expect(successToast).toHaveBeenCalledWith('file_generation_iniated')
    })

    it('toasts the throttling message on HTTP 429', async () => {
      api.post.mockRejectedValue({ response: { status: 429 } })
      await A.exportAgentActionHistoryApi('agent', {})
      expect(successToast).toHaveBeenCalledWith('too_many_download_process_requests')
    })

    it.each([
      ['another status', { response: { status: 500 } }],
      ['no response', {}],
    ])('stays silent on %s', async (_, err) => {
      api.post.mockRejectedValue(err)
      await expect(A.exportAgentActionHistoryApi('agent', {})).resolves.toBeUndefined()
      expect(successToast).not.toHaveBeenCalled()
    })
  })
})
