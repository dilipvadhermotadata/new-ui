import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@data/qualification', () => ({
  transformQualification: vi.fn((q) => ({ ...q, qualTransformed: true })),
  transformQualificationForServer: vi.fn((q) => ({ ...q, qualForServer: true })),
}))

import {
  transformDiscoveryAgents,
  transformAgentSetting,
  transformAgentSettingForServer,
  transformMobileAgentSetting,
  transformMobileAgentSettingForServer,
  tranformCrendetialProfile,
  transformCreateCredentialProfileForServer,
  transformDiscoveryPollerConfig,
  transformDiscoveryPollerConfigSetting,
  transformDiscoveryPollerConfigSettingForServer,
  transformAgentLogRequest,
  transformPollerBuild,
  transformAgentOverviewKpi,
  transformAgentActionsInstallations,
  transformAgentTaskHistory,
  transformEndpointSettings,
  transformEndpointSettingsForServer,
  transformEndpointAudit,
} from '@data/discovery-agents'

describe('discovery-agents.js', () => {
  describe('transformDiscoveryAgents', () => {
    it('transforms discovery agent fields', () => {
      const result = transformDiscoveryAgents({
        id: 1,
        name: 'Agent-01',
        hostName: 'PC-01',
        ipAddress: '10.0.0.1',
        osName: 'Windows',
        agentVersion: '1.0',
        active: true,
        agentActiveStatus: 'online',
        removed: false,
        refreshCycle: 60,
        discoveryCycle: 120,
      })
      expect(result.id).toBe(1)
      expect(result.hostName).toBe('PC-01')
      expect(result.archived).toBe(false)
    })

    it('maps removed to archived', () => {
      expect(transformDiscoveryAgents({ removed: true }).archived).toBe(true)
    })

    // Reboot and Shutdown are scheduled against the endpoint, so the list rows must carry its id.
    it('keeps the endpoint id the power action task is created against', () => {
      expect(transformDiscoveryAgents({ id: 1, endPointId: 99 }).endPointId).toBe(99)
    })

    // Improvement 47529: Endpoint Scope / Remote Office / Asset Configuration lists
    // render the Reboot Required column from this transform.
    it('maps rebootRequired', () => {
      expect(transformDiscoveryAgents({ rebootRequired: true }).rebootRequired).toBe(true)
      expect(transformDiscoveryAgents({ rebootRequired: false }).rebootRequired).toBe(false)
    })

    it('maps linked asset and CI fields (id + display name)', () => {
      const result = transformDiscoveryAgents({
        id: 5,
        assetId: 50,
        assetName: 'AST-5',
        ciId: 70,
        ciName: 'CI-7',
      })
      expect(result.assetId).toBe(50)
      expect(result.assetName).toBe('AST-5')
      expect(result.ciId).toBe(70)
      expect(result.ciName).toBe('CI-7')
    })

    it('leaves asset/CI fields undefined when backend omits them', () => {
      const result = transformDiscoveryAgents({ id: 1 })
      expect(result.assetId).toBeUndefined()
      expect(result.assetName).toBeUndefined()
      expect(result.ciId).toBeUndefined()
      expect(result.ciName).toBeUndefined()
    })

    // CRED_001 — the Endpoint Scopes list bulk "Credential" action must be able to
    // tell which selected rows are macOS endpoints; that requires `platform` to
    // survive this transform (it previously did not).
    it('passes through platform so mac-only bulk actions can be scoped', () => {
      const result = transformDiscoveryAgents({ id: 1, platform: 'mac' })
      expect(result.platform).toBe('mac')
    })
  })

  describe('transformAgentSetting', () => {
    it('transforms agent settings', () => {
      const result = transformAgentSetting({
        id: 1,
        refreshCycle: 60,
        discoveryCycle: 120,
        meterCycle: 240,
        meterDataCycle: 480,
        patchCycle: 720,
        optForMoreSecureCommunication: true,
        allowAgentToDownloadFileFromInternet: false,
      })
      expect(result.id).toBe(1)
      expect(result.refreshCycle).toBe(60)
      expect(result.optForMoreSecureCommunication).toBe(true)
    })
  })

  describe('transformAgentSettingForServer', () => {
    it('does not include optForMoreSecureCommunication', () => {
      const result = transformAgentSettingForServer({
        id: 1,
        refreshCycle: 60,
        optForMoreSecureCommunication: true,
      })
      expect(result.id).toBe(1)
      expect(result).not.toHaveProperty('optForMoreSecureCommunication')
    })
  })

  describe('transformMobileAgentSetting', () => {
    it('transforms mobile agent setting', () => {
      const result = transformMobileAgentSetting({
        enabled: true,
        intervalTime: 30,
        barcode: true,
        discoveryCycle: 60,
        refreshCycle: 120,
      })
      expect(result.enabled).toBe(true)
      expect(result.intervalTime).toBe(30)
    })
  })

  describe('transformMobileAgentSettingForServer', () => {
    it('transforms mobile agent setting for server', () => {
      const result = transformMobileAgentSettingForServer({
        enabled: false,
        intervalTime: 60,
      })
      expect(result.enabled).toBe(false)
    })
  })

  describe('tranformCrendetialProfile', () => {
    it('transforms credential profile', () => {
      const result = tranformCrendetialProfile({
        id: 1,
        name: 'Profile-01',
        disabled: false,
        description: 'desc',
        basicAuth: true,
        removed: false,
        deleteableOob: true,
      })
      expect(result.id).toBe(1)
      expect(result.archived).toBe(false)
      expect(result.canDelete).toBe(true)
    })
  })

  describe('transformCreateCredentialProfileForServer', () => {
    it('includes id when present', () => {
      const result = transformCreateCredentialProfileForServer({
        name: 'Profile',
        description: 'desc',
        id: 5,
      })
      expect(result.id).toBe(5)
    })

    it('omits id when not present', () => {
      const result = transformCreateCredentialProfileForServer({
        name: 'Profile',
        description: 'desc',
      })
      expect(result).not.toHaveProperty('id')
    })
  })

  describe('transformDiscoveryPollerConfig', () => {
    it('transforms poller config', () => {
      const result = transformDiscoveryPollerConfig({
        id: 1,
        name: 'Poller-01',
        hostName: 'poller-host',
        ipAddress: '10.0.0.2',
        active: true,
        nmapEnabled: true,
        nmapVersion: '7.80',
      })
      expect(result.id).toBe(1)
      expect(result.nmapEnabled).toBe(true)
    })
  })

  describe('transformDiscoveryPollerConfigSetting', () => {
    it('returns refreshCycle', () => {
      const result = transformDiscoveryPollerConfigSetting({ refreshCycle: 60 })
      expect(result.refreshCycle).toBe(60)
    })
  })

  describe('transformDiscoveryPollerConfigSettingForServer', () => {
    it('returns refreshCycle', () => {
      const result = transformDiscoveryPollerConfigSettingForServer({ refreshCycle: 120 })
      expect(result.refreshCycle).toBe(120)
    })
  })

  describe('transformAgentLogRequest', () => {
    it('transforms log request fields', () => {
      const result = transformAgentLogRequest({
        id: 1,
        state: 'completed',
        fileExists: true,
        removed: false,
        inActive: false,
      })
      expect(result.id).toBe(1)
      expect(result.state).toBe('completed')
      expect(result.fileExists).toBe(true)
    })
  })

  describe('transformPollerBuild', () => {
    it('returns build attachment when refFileName exists', () => {
      const result = transformPollerBuild({
        id: 1,
        platform: 'linux',
        pollerBuildAttachment: { refFileName: 'poller.tar.gz' },
        version: '2.0',
      })
      expect(result.build).toHaveLength(1)
      expect(result.platform).toBe('linux')
    })

    it('returns empty build array when no attachment', () => {
      const result = transformPollerBuild({
        id: 2,
        platform: 'windows',
        pollerBuildAttachment: null,
        version: '1.0',
      })
      expect(result.build).toEqual([])
    })
  })

  describe('transformAgentOverviewKpi', () => {
    it('transforms agent overview KPI', () => {
      const result = transformAgentOverviewKpi({
        id: 1,
        totalAgents: 100,
        recentlyCreatedAgents: 10,
        activeAgents: 80,
        inactiveAgents: 20,
        outDatedAgents: 5,
        latestAgents: 75,
        inProgressUpgrades: 3,
        queuedUpgrades: 2,
        activeUpgrades: 1,
      })
      expect(result.totalAgents).toBe(100)
      expect(result.activeAgents).toBe(80)
      expect(result.outDatedAgents).toBe(5)
    })
  })

  describe('transformAgentActionsInstallations', () => {
    it('transforms agent actions installations', () => {
      const result = transformAgentActionsInstallations({
        id: 1,
        name: 'Install-01',
        hostName: 'host-01',
        ipAddress: '10.0.0.1',
        executionStatus: 'successful',
        agentName: 'Agent-01',
        osName: 'Windows',
        previousCredentialProfile: 'profile-old',
        updateCredentialProfile: 'profile-new',
        lastStateChangeTime: 1000,
        oldVersion: '1.0',
        upgradedVersion: '2.0',
        result: 'success',
      })
      expect(result.id).toBe(1)
      expect(result.executionStatus).toBe('successful')
      expect(result.agentName).toBe('Agent-01')
      expect(result.oldVersion).toBe('1.0')
      expect(result.upgradedVersion).toBe('2.0')
    })
  })

  describe('transformAgentTaskHistory', () => {
    it('transforms agent task history', () => {
      const result = transformAgentTaskHistory({
        id: 1,
        name: 'Task-01',
        state: 'completed',
        parentId: 10,
        lastStateChangeTime: 1000,
        result: 'OK',
        agentActionType: 'upgrade',
      })
      expect(result.id).toBe(1)
      expect(result.state).toBe('completed')
      expect(result.agentActionType).toBe('upgrade')
    })

    it('carries the execution status the Status column reads', () => {
      const result = transformAgentTaskHistory({
        id: 2,
        name: 'TA-2',
        executionStatus: 'successful',
        result: 'Rebooted at 1:25 PM',
      })
      expect(result.executionStatus).toBe('successful')
    })
  })

  describe('transformEndpointSettings', () => {
    it('returns defaults when called with null/undefined', () => {
      const result = transformEndpointSettings(null)
      expect(result.autoAddEndpointScope).toBe(true)
      expect(result.notifyTechnicianIds).toEqual([])
      expect(result.autoAddEndpointScopeQual).toEqual({
        groups: [],
        operators: [],
        qualType: 'batchQual',
      })
    })

    it('transforms endpoint settings from server data', () => {
      const result = transformEndpointSettings({
        enableAutoAddEndpointScope: false,
        notifyToUsersOnAddEndpointScope: [1, 2],
        autoAddEndpointScopeQual: { groups: [{ id: 1 }], operators: [] },
      })
      expect(result.autoAddEndpointScope).toBe(false)
      expect(result.notifyTechnicianIds).toEqual([1, 2])
      expect(result.autoAddEndpointScopeQual.qualTransformed).toBe(true)
    })

    it('defaults notifyTechnicianIds to empty array when absent', () => {
      const result = transformEndpointSettings({
        enableAutoAddEndpointScope: true,
      })
      expect(result.notifyTechnicianIds).toEqual([])
    })

    it('defaults autoAddEndpointScope to true when enableAutoAddEndpointScope is undefined', () => {
      const result = transformEndpointSettings({})
      expect(result.autoAddEndpointScope).toBe(true)
    })
  })

  describe('transformEndpointSettingsForServer', () => {
    it('returns empty object for null input', () => {
      expect(transformEndpointSettingsForServer(null)).toEqual({})
    })

    it('transforms endpoint settings for server', () => {
      const result = transformEndpointSettingsForServer({
        autoAddEndpointScope: false,
        notifyTechnicianIds: [1, 2],
        autoAddEndpointScopeQual: { groups: [], operators: [] },
      })
      expect(result.enableAutoAddEndpointScope).toBe(false)
      expect(result.notifyToUsersOnAddEndpointScope).toEqual([1, 2])
      expect(result.autoAddEndpointScopeQual.qualForServer).toBe(true)
    })

    it('defaults notifyToUsersOnAddEndpointScope to empty array when absent', () => {
      const result = transformEndpointSettingsForServer({
        autoAddEndpointScope: true,
      })
      expect(result.notifyToUsersOnAddEndpointScope).toEqual([])
    })
  })

  describe('transformEndpointAudit', () => {
    it('transforms all audit fields', () => {
      const result = transformEndpointAudit({
        auditString: 'Endpoint added',
        displayName: 'Endpoint Added',
        links: [{ text: 'Link1', url: '/link1' }],
        refModel: 'asset',
        model: 'endpoint',
        createdTime: 1000,
        id: 42,
        createdById: 5,
        ipAddress: '10.0.0.1',
        auditEvent: 'create',
        performerId: 3,
        userName: 'admin',
        objName: 'Endpoint-01',
        refId: 10,
      })
      expect(result.text).toBe('Endpoint added')
      expect(result.eventName).toBe('Endpoint Added')
      expect(result.links).toHaveLength(1)
      expect(result.moduleName).toBe('asset')
      expect(result.model).toBe('endpoint')
      expect(result.createdAt).toBe(1000)
      expect(result.id).toBe(42)
      expect(result.owner).toBe(5)
      expect(result.ipAddress).toBe('10.0.0.1')
      expect(result.event).toBe('create')
      expect(result.technicianId).toBe(3)
      expect(result.userName).toBe('admin')
      expect(result.resourceName).toBe('Endpoint-01')
      expect(result.resourceId).toBe(10)
    })

    it('defaults links to empty array when absent', () => {
      const result = transformEndpointAudit({ links: undefined })
      expect(result.links).toEqual([])
    })
  })
})
