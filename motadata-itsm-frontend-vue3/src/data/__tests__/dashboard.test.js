import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))
vi.mock('@constants', () => ({
  default: {
    ASSET: 'asset',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    CMDB: 'cmdb',
    SERVICE_CATALOG: 'service_catalog',
    PATCH: 'patch',
    REMOTE_DEPLOYMENT: 'remote_deployment',
    VULN: 'vuln',
  },
}))
vi.mock('@data/qualification', () => ({
  transformQualification: vi.fn((q) => ({ clientQual: true })),
  transformQualificationForServer: vi.fn((q) => ({ serverQual: true })),
}))

import {
  transformDashlet,
  transformDashletForServer,
  transformDashletDetail,
  transformDashletDetailForServer,
  transformDashboard,
  transformDashboardPreference,
  transformDashboardPreferenceForServer,
  transformManagedDashboard,
  transformManagedDashboardList,
  transformManagedDashboardForServer,
  transformDashboardForServer,
  transformAllDashletsForServer,
  transformDashboardMetaForServer,
  transformLayoutSettings,
  transformKpi,
  transformKpiForServer,
  transformWidget,
  transformWidgetForServer,
  transformChart,
  transformChartForServer,
  transformCreateDashboard,
  transformCreateDashboardForServer,
  transformWidgetTable,
  transformShortcut,
  transformShortcutForServer,
} from '@data/dashboard'

describe('dashboard.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('transformDashlet', () => {
    it('transforms dashlet with parsed integers', () => {
      const result = transformDashlet({
        dashLets: 1,
        attributes: { h: '4', w: '6', x: '0', y: '0', guid: 'g1' },
        type: 'kpi',
        visualizationType: 'PIE',
        dashLetsOrder: 1,
      })
      expect(result.id).toBe(1)
      expect(result.h).toBe(4)
      expect(result.w).toBe(6)
      expect(result.i).toBe('g1')
      expect(result.visulizationType).toBe('pie')
    })

    it('generates guid when not present', () => {
      const result = transformDashlet({
        dashLets: 1,
        attributes: { h: '4', w: '6', x: '0', y: '0' },
        type: 'kpi',
      })
      expect(result.i).toBe('mock-guid')
    })
  })

  describe('transformDashletForServer', () => {
    it('transforms dashlet for server with string attributes', () => {
      const result = transformDashletForServer({
        id: 1,
        size: 'large',
        h: 4,
        w: 6,
        x: 0,
        y: 0,
        i: 'g1',
        type: 'kpi',
        visulizationType: 'pie',
        shortCutType: 'myRequests',
      })
      expect(result.dashLets).toBe(1)
      expect(result.attributes.h).toBe('4')
      expect(result.attributes.guid).toBe('g1')
      expect(result.attributes.shortCutType).toBe('myRequests')
    })
  })

  describe('transformDashletDetail', () => {
    it('transforms dashlet detail with dashletDetail', () => {
      const result = transformDashletDetail({
        dashletDetail: {
          assetTypeId: 1,
          ciTypeId: 2,
          serviceCatalogId: 3,
          patchType: 'os',
        },
      })
      expect(result.assetTypeId).toBe(1)
      expect(result.ciTypeId).toBe(2)
    })

    it('returns empty object without dashletDetail', () => {
      const result = transformDashletDetail({})
      expect(Object.keys(result)).toHaveLength(0)
    })
  })

  describe('transformDashboard', () => {
    it('transforms dashboard', () => {
      const result = transformDashboard({
        id: 1,
        name: 'Dashboard 1',
        startDate: 1000,
        endDate: 2000,
        timeScale: 'weekly',
        dashletsSet: [{ dashLets: 1, attributes: { h: '4', w: '6', x: '0', y: '0' }, type: 'kpi' }],
        updatebleOob: true,
        deleteableOob: false,
        autorefreshMin: 5,
        userIds: [1],
        groupIds: [2],
        dashboardAccessLevel: 'restricted',
      })
      expect(result.id).toBe(1)
      expect(result.timeType).toBe('weekly')
      expect(result.dashlets).toHaveLength(1)
      expect(result.canEdit).toBe(true)
      expect(result.canDelete).toBe(false)
    })
  })

  describe('transformDashboardPreference', () => {
    it('transforms dashboard preference', () => {
      const result = transformDashboardPreference({
        id: 1,
        startDate: 1000,
        endDate: 2000,
        timeScale: 'monthly',
        autorefreshMin: 10,
        objOrder: 1,
      })
      expect(result.timeType).toBe('monthly')
      expect(result.objOrder).toBe(1)
    })
  })

  describe('transformDashboardPreferenceForServer', () => {
    it('transforms for server', () => {
      const result = transformDashboardPreferenceForServer({
        startDate: 1000,
        endDate: 2000,
        timeType: 'monthly',
        autorefreshMin: 10,
        objOrder: 1,
      })
      expect(result.timeScale).toBe('monthly')
    })
  })

  describe('transformManagedDashboard', () => {
    it('transforms managed dashboard', () => {
      const result = transformManagedDashboard({
        id: 1,
        name: 'Managed',
        dashletsSet: [],
        disabled: false,
        updatebleOob: true,
        deleteableOob: true,
      })
      expect(result.enabled).toBe(true)
      expect(result.canEdit).toBe(true)
    })
  })

  describe('transformManagedDashboardList', () => {
    it('adds text and key from name and id', () => {
      const result = transformManagedDashboardList({
        id: 1,
        name: 'Dashboard',
        deleteableOob: true,
      })
      expect(result.text).toBe('Dashboard')
      expect(result.key).toBe(1)
      expect(result.canDelete).toBe(true)
    })
  })

  describe('transformManagedDashboardForServer', () => {
    it('uses empty arrays for non-restricted access', () => {
      const result = transformManagedDashboardForServer({
        id: 1,
        name: 'Managed',
        dashboardAccessLevel: 'all',
        userIds: [1],
        groupIds: [2],
      })
      expect(result.userIds).toEqual([])
      expect(result.groupIds).toEqual([])
    })

    it('passes userIds/groupIds for restricted access', () => {
      const result = transformManagedDashboardForServer({
        id: 1,
        name: 'Managed',
        dashboardAccessLevel: 'restricted',
        userIds: [1],
        groupIds: [2],
      })
      expect(result.userIds).toEqual([1])
      expect(result.groupIds).toEqual([2])
    })
  })

  describe('transformDashboardForServer', () => {
    it('transforms dashboard for server', () => {
      const result = transformDashboardForServer({
        id: 1,
        name: 'Dashboard',
        timeType: 'weekly',
        dashboardAccessLevel: 'restricted',
        userIds: [1],
        groupIds: [2],
      })
      expect(result.timeScale).toBe('weekly')
      expect(result.userIds).toEqual([1])
    })
  })

  describe('transformAllDashletsForServer', () => {
    it('wraps dashlets in dashletsSet', () => {
      const result = transformAllDashletsForServer([
        { id: 1, h: 4, w: 6, x: 0, y: 0, i: 'g1', type: 'kpi', visulizationType: 'pie' },
      ])
      expect(result.dashletsSet).toHaveLength(1)
    })
  })

  describe('transformKpi', () => {
    it('transforms KPI', () => {
      const result = transformKpi({
        id: 1,
        name: 'KPI 1',
        model: 'request',
        qualification: { groups: [] },
        updatebleOob: true,
        deleteableOob: false,
        kpiThreshold: [{ thresholdValue: 10, color: '#red', label: 'Bad' }],
      })
      expect(result.moduleName).toBe('request')
      expect(result.colorConfig).toHaveLength(1)
      expect(result.canEdit).toBe(true)
    })
  })

  describe('transformKpiForServer', () => {
    it('transforms KPI for server', () => {
      const result = transformKpiForServer({
        id: 1,
        moduleName: 'request',
        name: 'KPI',
        qualifications: { groups: [] },
        colorConfig: [{ thresholdValue: 10, color: '#red', label: 'Bad' }],
      })
      expect(result.model).toBe('request')
      expect(result.kpiThreshold).toHaveLength(1)
    })
  })

  describe('transformWidget', () => {
    it('transforms widget', () => {
      const result = transformWidget({
        id: 1,
        name: 'Widget',
        model: 'request',
        qualification: { groups: [] },
        topCount: 10,
        top: 10,
        updatebleOob: true,
        deleteableOob: false,
      })
      expect(result.moduleName).toBe('request')
      expect(result.canEdit).toBe(true)
      expect(result.canDelete).toBe(false)
      expect(result.top).toBe(10)
    })

    it('defaults drillDownSupported to true when flag is absent', () => {
      const result = transformWidget({
        id: 1,
        name: 'Widget',
        model: 'request',
        qualification: {},
      })
      expect(result.drillDownSupported).toBe(true)
    })

    it('sets drillDownSupported false only when flag is explicitly false', () => {
      const result = transformWidget({
        id: 1,
        name: 'Widget',
        model: 'request',
        qualification: {},
        drillDownSupported: false,
      })
      expect(result.drillDownSupported).toBe(false)
    })

    it('keeps drillDownSupported true when flag is explicitly true', () => {
      const result = transformWidget({
        id: 1,
        name: 'Widget',
        model: 'request',
        qualification: {},
        drillDownSupported: true,
      })
      expect(result.drillDownSupported).toBe(true)
    })
  })

  describe('transformChart', () => {
    it('transforms chart with axes', () => {
      const result = transformChart({
        xPropKey: { propKey: 'status', selectedValues: ['open'] },
        yPropKey: { aggregatedFunction: 'count', propKey: 'id', selectedValues: [] },
        visualizationType: 'BAR',
        top: 5,
        sort: { sort: 'desc', columnValue: 'count', columnKey: 'id' },
      })
      expect(result.xAxisColumn).toBe('status')
      expect(result.yAxisFunction).toBe('count')
      expect(result.visulizationType).toBe('bar')
      expect(result.topType).toBe('desc')
    })

    it('defaults topType to none when no sort', () => {
      const result = transformChart({
        visualizationType: 'PIE',
      })
      expect(result.topType).toBe('none')
    })
  })

  describe('transformWidgetTable', () => {
    it('returns noData when null groupList', () => {
      const result = transformWidgetTable({ groupList: null })
      expect(result.noData).toBe(true)
    })

    it('returns noData when empty groupList', () => {
      const result = transformWidgetTable({ groupList: [] })
      expect(result.noData).toBe(true)
    })

    it('transforms table data', () => {
      const result = transformWidgetTable({
        groupTitle: 'Status',
        groupList: [
          {
            title: 'Open',
            columnList: [
              { columnKey: 'count', parentTitle: 'Count', title: 'Total', data: ['10'], qual: {} },
            ],
          },
          {
            title: 'Closed',
            columnList: [
              { columnKey: 'count', parentTitle: 'Count', title: 'Total', data: ['5'], qual: {} },
            ],
          },
        ],
      })
      expect(result.xAxis.name).toBe('Status')
      expect(result.xAxis.keys).toEqual(['Open', 'Closed'])
      expect(result.yAxis.datasets[0].values).toEqual([10, 5])
    })

    it('sets noData when all values are 0', () => {
      const result = transformWidgetTable({
        groupTitle: 'Status',
        groupList: [
          {
            title: 'Open',
            columnList: [{ columnKey: 'count', title: 'Total', data: ['0'], qual: {} }],
          },
        ],
      })
      expect(result.noData).toBe(true)
    })
  })

  describe('transformShortcut', () => {
    it('transforms shortcut', () => {
      const result = transformShortcut({
        id: 1,
        name: 'Shortcut',
        model: 'request',
        shortCutType: 'myRequests',
        updatebleOob: true,
        deleteableOob: false,
      })
      expect(result.moduleName).toBe('request')
      expect(result.shortCutType).toBe('myRequests')
    })
  })

  describe('transformShortcutForServer', () => {
    it('transforms shortcut for server', () => {
      const result = transformShortcutForServer({
        id: 1,
        moduleName: 'request',
        name: 'Shortcut',
      })
      expect(result.model).toBe('request')
    })
  })

  describe('transformDashletForServer - additional branches', () => {
    it('omits shortCutType when not present', () => {
      const result = transformDashletForServer({
        id: 1,
        h: 4,
        w: 6,
        x: 0,
        y: 0,
        i: 'g1',
        type: 'kpi',
        visulizationType: 'pie',
      })
      expect(result.attributes).not.toHaveProperty('shortCutType')
      expect(result.attributes.h).toBe('4')
    })
  })

  describe('transformDashletDetailForServer - module branches', () => {
    it('returns AssetReportDetailRest for asset module', () => {
      const result = transformDashletDetailForServer({
        assetTypeId: 10,
        moduleName: 'asset',
        coRelatedAssetTypeId: 20,
        coRelatedModuleName: 'cmdb',
        coRelatedQualifications: {},
      })
      expect(result.dashletDetail).toBeDefined()
      expect(result.dashletDetail.type).toBe('AssetReportDetailRest')
      expect(result.dashletDetail.assetTypeId).toBe(10)
      expect(result.dashletDetail.coRelatedAssetTypeId).toBe(20)
    })

    it('returns AssetReportDetailRest for asset_hardware module', () => {
      const result = transformDashletDetailForServer({
        assetTypeId: 5,
        moduleName: 'asset_hardware',
      })
      expect(result.dashletDetail.type).toBe('AssetReportDetailRest')
    })

    it('returns AssetReportDetailRest for asset_software module', () => {
      const result = transformDashletDetailForServer({
        assetTypeId: 5,
        moduleName: 'asset_software',
      })
      expect(result.dashletDetail.type).toBe('AssetReportDetailRest')
    })

    it('returns AssetReportDetailRest for asset_non_it module', () => {
      const result = transformDashletDetailForServer({
        assetTypeId: 5,
        moduleName: 'asset_non_it',
      })
      expect(result.dashletDetail.type).toBe('AssetReportDetailRest')
    })

    it('returns AssetReportDetailRest for asset_consumable module', () => {
      const result = transformDashletDetailForServer({
        assetTypeId: 5,
        moduleName: 'asset_consumable',
      })
      expect(result.dashletDetail.type).toBe('AssetReportDetailRest')
    })

    it('returns AssetReportDetailRest for cmdb module with ciTypeId', () => {
      const result = transformDashletDetailForServer({
        ciTypeId: 15,
        moduleName: 'cmdb',
        coRelatedAssetTypeId: 20,
        coRelatedModuleName: 'asset',
        coRelatedQualifications: {},
      })
      expect(result.dashletDetail.type).toBe('AssetReportDetailRest')
      expect(result.dashletDetail.ciTypeId).toBe(15)
    })

    it('returns ServiceCatalogReportDetailRest for service_catalog module', () => {
      const result = transformDashletDetailForServer({
        serviceCatalogId: 25,
        moduleName: 'service_catalog',
      })
      expect(result.dashletDetail.type).toBe('ServiceCatalogReportDetailRest')
      expect(result.dashletDetail.serviceCatalogId).toBe(25)
    })

    it('returns PatchReportDetailRest for patch module', () => {
      const result = transformDashletDetailForServer({
        patchType: 'os',
        moduleName: 'patch',
        coRelatedPatchType: 'app',
        coRelatedModuleName: 'vuln',
        coRelatedQualifications: {},
      })
      expect(result.dashletDetail.type).toBe('PatchReportDetailRest')
      expect(result.dashletDetail.patchType).toBe('os')
      expect(result.dashletDetail.coRelatedPatchType).toBe('app')
    })

    it('returns RemoteDeploymentReportDetailRest for remote_deployment module', () => {
      const result = transformDashletDetailForServer({
        remoteDeploymentType: 'package',
        moduleName: 'remote_deployment',
      })
      expect(result.dashletDetail.type).toBe('RemoteDeploymentReportDetailRest')
      expect(result.dashletDetail.remoteDeploymentType).toBe('package')
    })

    it('returns VulnerabilityReportDetailRest for vuln module', () => {
      const result = transformDashletDetailForServer({
        vulnType: 'cve',
        moduleName: 'vuln',
        coRelatedVulnType: 'patch',
        coRelatedModuleName: 'patch',
        coRelatedQualifications: {},
      })
      expect(result.dashletDetail.type).toBe('VulnerabilityReportDetailRest')
      expect(result.dashletDetail.vulnType).toBe('cve')
      expect(result.dashletDetail.coRelatedVulnType).toBe('patch')
    })

    it('returns empty object when no module branch matches', () => {
      const result = transformDashletDetailForServer({
        moduleName: 'request',
      })
      expect(result).toEqual({})
    })

    it('returns empty object when assetTypeId is falsy for asset module', () => {
      const result = transformDashletDetailForServer({
        assetTypeId: 0,
        moduleName: 'asset',
      })
      expect(result).toEqual({})
    })
  })

  describe('transformDashboard - additional branches', () => {
    it('handles null dashletsSet', () => {
      const result = transformDashboard({
        id: 1,
        name: 'Dashboard',
        dashletsSet: null,
      })
      expect(result.dashlets).toEqual([])
    })
  })

  describe('transformManagedDashboard - additional branches', () => {
    it('returns enabled=false when disabled=true', () => {
      const result = transformManagedDashboard({
        id: 1,
        name: 'Managed',
        dashletsSet: [],
        disabled: true,
        updatebleOob: false,
        deleteableOob: false,
      })
      expect(result.enabled).toBe(false)
      expect(result.canEdit).toBe(false)
      expect(result.canDelete).toBe(false)
    })

    it('handles null dashletsSet', () => {
      const result = transformManagedDashboard({
        id: 1,
        name: 'Managed',
        dashletsSet: null,
        disabled: false,
      })
      expect(result.dashlets).toEqual([])
    })
  })

  describe('transformDashboardForServer - additional branches', () => {
    it('uses empty arrays for non-restricted access level', () => {
      const result = transformDashboardForServer({
        id: 1,
        name: 'Dashboard',
        timeType: 'daily',
        dashboardAccessLevel: 'all',
        userIds: [10, 20],
        groupIds: [30],
      })
      expect(result.userIds).toEqual([])
      expect(result.groupIds).toEqual([])
      expect(result.timeScale).toBe('daily')
    })
  })

  describe('transformKpi - additional branches', () => {
    it('does not include colorConfig when kpiThreshold is empty', () => {
      const result = transformKpi({
        id: 1,
        name: 'KPI',
        model: 'request',
        qualification: {},
        kpiThreshold: [],
      })
      expect(result).not.toHaveProperty('colorConfig')
    })

    it('does not include colorConfig when kpiThreshold is absent', () => {
      const result = transformKpi({
        id: 1,
        name: 'KPI',
        model: 'request',
        qualification: {},
      })
      expect(result).not.toHaveProperty('colorConfig')
    })

    it('includes colorConfig with guids when kpiThreshold has items', () => {
      const result = transformKpi({
        id: 1,
        name: 'KPI',
        model: 'request',
        qualification: {},
        kpiThreshold: [
          { thresholdValue: 5, color: '#green', label: 'Good' },
          { thresholdValue: 10, color: '#red', label: 'Bad' },
        ],
      })
      expect(result.colorConfig).toHaveLength(2)
      expect(result.colorConfig[0].guid).toBe('mock-guid')
      expect(result.colorConfig[1].thresholdValue).toBe(10)
    })
  })

  describe('transformKpiForServer - additional branches', () => {
    it('does not include kpiThreshold when colorConfig is absent', () => {
      const result = transformKpiForServer({
        id: 1,
        moduleName: 'request',
        name: 'KPI',
        qualifications: {},
      })
      expect(result).not.toHaveProperty('kpiThreshold')
    })

    it('includes empty kpiThreshold array when colorConfig is empty', () => {
      const result = transformKpiForServer({
        id: 1,
        moduleName: 'request',
        name: 'KPI',
        qualifications: {},
        colorConfig: [],
      })
      expect(result.kpiThreshold).toEqual([])
    })

    it('strips guid from kpiThreshold items', () => {
      const result = transformKpiForServer({
        id: 1,
        moduleName: 'request',
        name: 'KPI',
        qualifications: {},
        colorConfig: [{ thresholdValue: 10, color: '#red', label: 'Bad', guid: 'g1' }],
      })
      expect(result.kpiThreshold).toHaveLength(1)
      expect(result.kpiThreshold[0]).not.toHaveProperty('guid')
      expect(result.kpiThreshold[0].thresholdValue).toBe(10)
    })
  })

  describe('transformChart - additional branches', () => {
    it('omits yAxis fields when no yPropKey', () => {
      const result = transformChart({
        visualizationType: 'PIE',
        xPropKey: { propKey: 'status', selectedValues: ['open'] },
      })
      expect(result).not.toHaveProperty('yAxisFunction')
      expect(result.xAxisColumn).toBe('status')
      expect(result.topType).toBe('none')
    })

    it('omits xAxis fields when no xPropKey', () => {
      const result = transformChart({
        visualizationType: 'BAR',
        yPropKey: { aggregatedFunction: 'count', propKey: 'id', selectedValues: [] },
      })
      expect(result).not.toHaveProperty('xAxisColumn')
      expect(result.yAxisFunction).toBe('count')
    })

    it('handles excludeZeroValue', () => {
      const result = transformChart({
        visualizationType: 'PIE',
        excludeZeroValue: true,
      })
      expect(result.excludeZeroValue).toBe(true)
    })
  })

  describe('transformChartForServer', () => {
    it('transforms chart for server with all fields', () => {
      const result = transformChartForServer({
        yAxisFunction: 'count',
        yAxisColumn: 'id',
        columnValues: ['open', 'closed'],
        xAxisColumn: 'status',
        xColumnValues: ['open'],
        visulizationType: 'bar',
        top: 10,
        excludeZeroValue: false,
        topType: 'desc',
        sortByColumnValue: 'count',
      })
      expect(result.yPropKey.aggregatedFunction).toBe('count')
      expect(result.yPropKey.propKey).toBe('id')
      expect(result.yPropKey.selectedValues).toEqual(['open', 'closed'])
      expect(result.xPropKey.propKey).toBe('status')
      expect(result.sort.sort).toBe('desc')
      expect(result.sort.columnValue).toBe('count')
      expect(result.visualizationType).toBe('bar')
    })
  })

  describe('transformWidgetForServer', () => {
    it('transforms widget for server with all fields', () => {
      const result = transformWidgetForServer({
        id: 1,
        moduleName: 'request',
        name: 'Widget',
        userIds: [1],
        groupIds: [2],
        enableCustomQuery: false,
        customQuery: '',
        description: 'desc',
        qualifications: {},
        dateFilter: 'createdTime',
        yAxisFunction: 'count',
        yAxisColumn: 'id',
        xAxisColumn: 'status',
        visulizationType: 'pie',
        top: 5,
        topType: 'none',
      })
      expect(result.model).toBe('request')
      expect(result.name).toBe('Widget')
      expect(result.qualification).toEqual({ serverQual: true })
      expect(result.dateFilterProp).toBe('createdTime')
      expect(result.visualizationType).toBe('pie')
    })
  })

  describe('transformCreateDashboard', () => {
    it('transforms create dashboard', () => {
      const result = transformCreateDashboard({
        id: 1,
        name: 'New Dashboard',
        userIds: [1, 2],
        groupIds: [3],
        dashboardAccessLevel: 'restricted',
      })
      expect(result.id).toBe(1)
      expect(result.name).toBe('New Dashboard')
      expect(result.userIds).toEqual([1, 2])
      expect(result.dashboardAccessLevel).toBe('restricted')
    })
  })

  describe('transformCreateDashboardForServer', () => {
    it('transforms create dashboard for server without id', () => {
      const result = transformCreateDashboardForServer({
        id: 1,
        name: 'New Dashboard',
        userIds: [1, 2],
        groupIds: [3],
        dashboardAccessLevel: 'all',
      })
      expect(result).not.toHaveProperty('id')
      expect(result.name).toBe('New Dashboard')
      expect(result.userIds).toEqual([1, 2])
      expect(result.dashboardAccessLevel).toBe('all')
    })
  })

  describe('transformWidgetTable - additional branches', () => {
    it('returns noData when columnList is empty', () => {
      const result = transformWidgetTable({
        groupList: [{ title: 'Open', columnList: [] }],
      })
      expect(result.noData).toBe(true)
    })

    it('filters out zero-value datasets when excludeZeroValue is true', () => {
      const result = transformWidgetTable(
        {
          groupTitle: 'Status',
          groupList: [
            {
              title: 'Open',
              columnList: [
                { columnKey: 'count', parentTitle: 'Count', title: 'Total', data: ['5'], qual: {} },
                { columnKey: 'avg', parentTitle: 'Avg', title: 'Average', data: ['0'], qual: {} },
              ],
            },
          ],
        },
        true
      )
      // 'count' dataset has value 5 (not zero) so it should remain
      // 'avg' dataset has value 0 so it should be filtered out
      expect(result.yAxis.datasets).toHaveLength(1)
      expect(result.yAxis.datasets[0].title).toBe('Total')
    })

    it('sets noData when all datasets are filtered out by excludeZeroValue', () => {
      const result = transformWidgetTable(
        {
          groupTitle: 'Status',
          groupList: [
            {
              title: 'Open',
              columnList: [
                { columnKey: 'count', parentTitle: 'Count', title: 'Total', data: ['0'], qual: {} },
              ],
            },
          ],
        },
        true
      )
      expect(result.noData).toBe(true)
    })

    it('handles data with falsy values that are not 0', () => {
      const result = transformWidgetTable({
        groupTitle: 'Status',
        groupList: [
          {
            title: 'Open',
            columnList: [
              { columnKey: 'count', parentTitle: 'Count', title: 'Total', data: [null], qual: {} },
            ],
          },
        ],
      })
      // null data[0] is falsy, so column.data[0] ? +column.data[0] : column.data[0] returns null
      expect(result.yAxis.datasets[0].values).toEqual([null])
    })

    it('handles multiple groups with multiple columns', () => {
      const result = transformWidgetTable({
        groupTitle: 'Status',
        groupList: [
          {
            title: 'Open',
            columnList: [
              {
                columnKey: 'count',
                parentTitle: 'Count',
                title: 'Total',
                data: ['10'],
                qual: { q: 1 },
              },
              {
                columnKey: 'avg',
                parentTitle: 'Avg',
                title: 'Average',
                data: ['3'],
                qual: { q: 2 },
              },
            ],
          },
          {
            title: 'Closed',
            columnList: [
              {
                columnKey: 'count',
                parentTitle: 'Count',
                title: 'Total',
                data: ['7'],
                qual: { q: 3 },
              },
              {
                columnKey: 'avg',
                parentTitle: 'Avg',
                title: 'Average',
                data: ['2'],
                qual: { q: 4 },
              },
            ],
          },
        ],
      })
      expect(result.xAxis.keys).toEqual(['Open', 'Closed'])
      expect(result.yAxis.datasets).toHaveLength(2)
      expect(result.yAxis.datasets[0].values).toEqual([10, 7])
      expect(result.yAxis.datasets[1].values).toEqual([3, 2])
      expect(result.yAxis.datasets[0].qualifications).toEqual([{ q: 1 }, { q: 3 }])
      expect(result.noData).toBe(false)
    })

    it('does not set noData for single dataset with positive values', () => {
      const result = transformWidgetTable({
        groupTitle: 'Status',
        groupList: [
          {
            title: 'Open',
            columnList: [
              { columnKey: 'count', parentTitle: 'Count', title: 'Total', data: ['5'], qual: {} },
            ],
          },
        ],
      })
      expect(result.noData).toBe(false)
    })
  })

  describe('transformDashletDetail - additional branches', () => {
    it('includes co-relation report fields', () => {
      const result = transformDashletDetail({
        dashletDetail: {
          coRelatedAssetTypeId: 5,
          coRelatedPatchType: 'os',
          coRelatedVulnType: 'cve',
          coRelatedModel: 'patch',
          coRelatedQualification: {},
          remoteDeploymentType: 'package',
        },
      })
      expect(result.coRelatedAssetTypeId).toBe(5)
      expect(result.coRelatedPatchType).toBe('os')
      expect(result.coRelatedVulnType).toBe('cve')
      expect(result.coRelatedModuleName).toBe('patch')
      expect(result.coRelatedQualifications).toEqual({ clientQual: true })
      expect(result.remoteDeploymentType).toBe('package')
    })
  })

  describe('transformDashlet - additional branches', () => {
    it('handles null visualizationType', () => {
      const result = transformDashlet({
        dashLets: 1,
        attributes: { h: '4', w: '6', x: '0', y: '0', guid: 'g1' },
        type: 'kpi',
        visualizationType: null,
      })
      expect(result.visulizationType).toBe('')
    })

    it('includes shortCutType from attributes', () => {
      const result = transformDashlet({
        dashLets: 2,
        attributes: { h: '2', w: '3', x: '1', y: '1', guid: 'g2', shortCutType: 'myRequests' },
        type: 'shortcut',
        dashLetsOrder: 5,
      })
      expect(result.shortCutType).toBe('myRequests')
      expect(result.order).toBe(5)
    })
  })

  describe('transformShortcut - additional branches', () => {
    it('includes all fields', () => {
      const result = transformShortcut({
        id: 1,
        name: 'Shortcut',
        description: 'desc',
        userIds: [1, 2],
        groupIds: [3],
        enableCustomQuery: true,
        customQuery: 'SELECT *',
        qual: { serverQual: true },
        model: 'request',
        orginalModel: 'request',
        shortCutType: 'myRequests',
        updatebleOob: false,
        deleteableOob: true,
      })
      expect(result.description).toBe('desc')
      expect(result.userIds).toEqual([1, 2])
      expect(result.enableCustomQuery).toBe(true)
      expect(result.customQuery).toBe('SELECT *')
      expect(result.serverQualifications).toEqual({ serverQual: true })
      expect(result.orginalModuleName).toBe('request')
      expect(result.canEdit).toBe(false)
      expect(result.canDelete).toBe(true)
    })
  })

  describe('transformShortcutForServer - additional branches', () => {
    it('includes all fields', () => {
      const result = transformShortcutForServer({
        id: 1,
        moduleName: 'request',
        name: 'Shortcut',
        userIds: [1],
        groupIds: [2],
        enableCustomQuery: false,
        customQuery: '',
        description: 'desc',
      })
      expect(result.id).toBe(1)
      expect(result.userIds).toEqual([1])
      expect(result.groupIds).toEqual([2])
      expect(result.description).toBe('desc')
    })
  })

  describe('new dashboard design fields', () => {
    it('transformDashboard exposes the redesign fields and the owner', () => {
      const result = transformDashboard({
        id: 3,
        name: 'NOC',
        createdById: 42,
        description: 'Overnight board',
        categoryId: 5,
        layoutLock: true,
        defaultLanding: true,
        lastViewedTime: 1700000000000,
        sections: [{ guid: 's1', name: 'L1 queue', objOrder: 1, timeScale: 'last_7_days' }],
        dashletsSet: [
          { dashLets: '412', sectionGuid: 's1', attributes: { h: '1', w: '1', x: '0', y: '0' } },
        ],
      })

      expect(result.createdById).toBe(42)
      expect(result.description).toBe('Overnight board')
      expect(result.categoryId).toBe(5)
      expect(result.layoutLock).toBe(true)
      expect(result.defaultLanding).toBe(true)
      expect(result.lastViewedTime).toBe(1700000000000)
      expect(result.sections).toEqual([
        expect.objectContaining({ guid: 's1', name: 'L1 queue', timeType: 'last_7_days' }),
      ])
      expect(result.dashlets[0].sectionGuid).toBe('s1')
    })

    it('reads categoryId 0 as uncategorised', () => {
      expect(transformDashboard({ id: 1, categoryId: 0 }).categoryId).toBeNull()
    })

    it('transformCreateDashboardForServer sends the fields the create drawer collects', () => {
      const result = transformCreateDashboardForServer({
        name: 'NOC',
        description: 'Overnight board',
        categoryId: 5,
        layoutLock: true,
        dashboardAccessLevel: 'private',
      })

      expect(result.description).toBe('Overnight board')
      expect(result.categoryId).toBe(5)
      expect(result.layoutLock).toBe(true)
      expect(transformCreateDashboardForServer({ name: 'x' }).categoryId).toBe(0)
    })

    it('transformManagedDashboardForServer carries the fields on edit', () => {
      const result = transformManagedDashboardForServer({
        id: 3,
        name: 'NOC',
        description: 'Overnight board',
        categoryId: 5,
        layoutLock: false,
        dashboardAccessLevel: 'public',
      })

      expect(result.description).toBe('Overnight board')
      expect(result.categoryId).toBe(5)
      expect(result.layoutLock).toBe(false)
    })

    it('transformManagedDashboard keeps the owner so the listing can split mine from shared', () => {
      const result = transformManagedDashboard({
        id: 3,
        name: 'NOC',
        createdById: -93102,
        categoryId: 5,
        dashletsSet: [],
      })

      expect(result.createdById).toBe(-93102)
      expect(result.categoryId).toBe(5)
    })

    it('transformDashboardMetaForServer sends only the board details', () => {
      const result = transformDashboardMetaForServer({
        id: 3,
        name: 'NOC',
        description: 'd',
        categoryId: 5,
        layoutLock: true,
        dashboardAccessLevel: 'public',
        userIds: [1],
        groupIds: [2],
        timeType: 'today',
        dashlets: [{ id: 1 }],
      })

      expect(result).toEqual({
        name: 'NOC',
        description: 'd',
        categoryId: 5,
        layoutLock: true,
        dashboardAccessLevel: 'public',
        userIds: [],
        groupIds: [],
      })
    })

    it('transformAllDashletsForServer sends sections with the tiles, dates only for custom', () => {
      const result = transformAllDashletsForServer(
        [{ id: '412', h: 1, w: 1, x: 0, y: 0, i: 'g1', type: 'widget', sectionGuid: 's2' }],
        [
          { guid: 's1', name: 'A', objOrder: 1, timeType: 'today', startDate: 1, endDate: 2 },
          { guid: 's2', name: 'B', objOrder: 2, timeType: 'custom', startDate: 1, endDate: 2 },
          { guid: 's3', name: 'C', objOrder: 3, timeType: null },
        ]
      )

      expect(result.dashletsSet[0].sectionGuid).toBe('s2')
      expect(result.sections).toEqual([
        { guid: 's1', name: 'A', objOrder: 1, timeScale: 'today' },
        { guid: 's2', name: 'B', objOrder: 2, timeScale: 'custom', startDate: 1, endDate: 2 },
        { guid: 's3', name: 'C', objOrder: 3 },
      ])
      expect(transformAllDashletsForServer([]).sections).toBeUndefined()
    })
  })

  describe('dashboard preference', () => {
    it('parses the string layout settings back to numbers', () => {
      const result = transformDashboardPreference({
        layoutSettings: { rowHeight: '90', hGap: '4', junk: '' },
        defaultLanding: true,
      })
      expect(result.layoutSettings).toEqual({ rowHeight: 90, hGap: 4 })
      expect(result.defaultLanding).toBe(true)
      expect(transformLayoutSettings(null)).toBeNull()
    })

    it('sends only the keys it was given, keeping a null layout override', () => {
      const body = JSON.parse(
        JSON.stringify(transformDashboardPreferenceForServer({ layoutSettings: null }))
      )
      expect(body).toEqual({ layoutSettings: null })
      expect(
        JSON.parse(JSON.stringify(transformDashboardPreferenceForServer({ defaultLanding: true })))
      ).toEqual({ defaultLanding: true })
    })
  })

  describe('access level', () => {
    it('round-trips accessLevel on widgets, kpis and shortcuts', () => {
      expect(transformWidget({ accessLevel: 'restricted' }).accessLevel).toBe('restricted')
      expect(transformWidgetForServer({ accessLevel: 'private' }).accessLevel).toBe('private')
      expect(transformKpi({ accessLevel: 'public' }).accessLevel).toBe('public')
      expect(transformKpiForServer({ accessLevel: 'public' }).accessLevel).toBe('public')
      expect(transformShortcut({ accessLevel: 'private' }).accessLevel).toBe('private')
      expect(transformShortcutForServer({ accessLevel: 'private' }).accessLevel).toBe('private')
    })
  })
})
