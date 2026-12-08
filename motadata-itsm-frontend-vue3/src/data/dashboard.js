import { generateId } from '@utils/id'
import Constants from '@constants'
import { transformQualification, transformQualificationForServer } from './qualification'

export function transformDashlet(dashlet) {
  return {
    id: dashlet.dashLets,
    h: parseInt(dashlet.attributes.h, 10),
    w: parseInt(dashlet.attributes.w, 10),
    x: parseInt(dashlet.attributes.x, 10),
    y: parseInt(dashlet.attributes.y, 10),
    i: dashlet.attributes.guid || generateId(),
    type: dashlet.type,
    visulizationType: (dashlet.visualizationType || '').toLowerCase(),
    order: dashlet.dashLetsOrder,
    shortCutType: dashlet.attributes.shortCutType,
    sectionGuid: dashlet.sectionGuid || null,
    ...(dashlet.type === 'free_text'
      ? {
          content: dashlet.attributes.content || '',
          variant: dashlet.attributes.variant || 'default',
          name: dashlet.attributes.name || '',
        }
      : {}),
  }
}

export function transformDashletForServer(dashlet) {
  return {
    dashLets: dashlet.id,
    dashletsSize: dashlet.size,
    attributes: {
      h: `${dashlet.h}`,
      w: `${dashlet.w}`,
      x: `${dashlet.x}`,
      y: `${dashlet.y}`,
      guid: `${dashlet.i}`,
      ...(dashlet.shortCutType
        ? {
            shortCutType: dashlet.shortCutType,
          }
        : {}),
      ...(dashlet.type === 'free_text'
        ? { content: dashlet.content, variant: dashlet.variant, name: dashlet.name }
        : {}),
    },
    type: dashlet.type,
    visualizationType: dashlet.visulizationType,
    sectionGuid: dashlet.sectionGuid || null,
  }
}

export const transformDashletDetail = (dashlet) => {
  return {
    ...(dashlet.dashletDetail
      ? {
          assetTypeId: dashlet.dashletDetail.assetTypeId,
          ciTypeId: dashlet.dashletDetail.ciTypeId,
          serviceCatalogId: dashlet.dashletDetail.serviceCatalogId,
          patchType: dashlet.dashletDetail.patchType,
          vulnType: dashlet.dashletDetail.vulnType,
          // co-relation report fields
          coRelatedAssetTypeId: dashlet.dashletDetail.coRelatedAssetTypeId,
          coRelatedPatchType: dashlet.dashletDetail.coRelatedPatchType,
          coRelatedVulnType: dashlet.dashletDetail.coRelatedVulnType,
          coRelatedModuleName: dashlet.dashletDetail.coRelatedModel,
          coRelatedQualifications: transformQualification(
            dashlet.dashletDetail.coRelatedQualification
          ),
          remoteDeploymentType: dashlet.dashletDetail.remoteDeploymentType,
        }
      : {}),
  }
}

export const transformDashletDetailForServer = (dashlet) => {
  const dashletDetail = {
    ...(dashlet.assetTypeId &&
    [
      Constants.ASSET,
      Constants.ASSET_HARDWARE,
      Constants.ASSET_SOFTWARE,
      Constants.ASSET_NON_IT,
      Constants.ASSET_CONSUMABLE,
    ].indexOf(dashlet.moduleName) >= 0
      ? {
          type: 'AssetReportDetailRest',
          assetTypeId: dashlet.assetTypeId,
          // co-relation report fields
          coRelatedAssetTypeId: dashlet.coRelatedAssetTypeId,
          coRelatedModel: dashlet.coRelatedModuleName,
          coRelatedQualification: transformQualificationForServer(dashlet.coRelatedQualifications),
        }
      : {}),
    ...(dashlet.ciTypeId && [Constants.CMDB].indexOf(dashlet.moduleName) >= 0
      ? {
          type: 'AssetReportDetailRest',
          ciTypeId: dashlet.ciTypeId,
          // co-relation report fields
          coRelatedAssetTypeId: dashlet.coRelatedAssetTypeId,
          coRelatedModel: dashlet.coRelatedModuleName,
          coRelatedQualification: transformQualificationForServer(dashlet.coRelatedQualifications),
        }
      : {}),
    ...(dashlet.serviceCatalogId && dashlet.moduleName === Constants.SERVICE_CATALOG
      ? {
          type: 'ServiceCatalogReportDetailRest',
          serviceCatalogId: dashlet.serviceCatalogId,
        }
      : {}),
    ...(dashlet.patchType && dashlet.moduleName === Constants.PATCH
      ? {
          type: 'PatchReportDetailRest',
          patchType: dashlet.patchType,
          // co-relation report fields
          coRelatedPatchType: dashlet.coRelatedPatchType,
          coRelatedModel: dashlet.coRelatedModuleName,
          coRelatedQualification: transformQualificationForServer(dashlet.coRelatedQualifications),
        }
      : {}),
    ...(dashlet.remoteDeploymentType && dashlet.moduleName === Constants.REMOTE_DEPLOYMENT
      ? {
          type: 'RemoteDeploymentReportDetailRest',
          remoteDeploymentType: dashlet.remoteDeploymentType,
        }
      : {}),
    ...(dashlet.vulnType && dashlet.moduleName === Constants.VULN
      ? {
          type: 'VulnerabilityReportDetailRest',
          vulnType: dashlet.vulnType,
          // co-relation report fields
          coRelatedVulnType: dashlet.coRelatedVulnType,
          coRelatedModel: dashlet.coRelatedModuleName,
          coRelatedQualification: transformQualificationForServer(dashlet.coRelatedQualifications),
        }
      : {}),
  }
  if (Object.keys(dashletDetail).length > 0) {
    return {
      dashletDetail,
    }
  }
  return {}
}

// a section with no timeScale leaves its tiles on the board's own window
export function transformDashboardSection(section) {
  return {
    guid: section.guid,
    name: section.name,
    objOrder: section.objOrder,
    timeType: section.timeScale || null,
    startDate: section.startDate,
    endDate: section.endDate,
    style: section.style || null,
  }
}

export function transformDashboardSectionForServer(section) {
  return {
    guid: section.guid,
    name: section.name,
    objOrder: section.objOrder,
    ...(section.style ? { style: section.style } : {}),
    ...(section.timeType
      ? {
          timeScale: section.timeType,
          ...(section.timeType === 'custom'
            ? { startDate: section.startDate, endDate: section.endDate }
            : {}),
        }
      : {}),
  }
}

// the server stores layout settings as key-value strings ("110"), so numbers are parsed back
export function transformLayoutSettings(settings) {
  if (!settings || typeof settings !== 'object') return null
  const parsed = {}
  Object.keys(settings).forEach((key) => {
    const value = Number(settings[key])
    if (settings[key] !== null && settings[key] !== '' && !Number.isNaN(value)) parsed[key] = value
  })
  return Object.keys(parsed).length ? parsed : null
}

// 0 is the server's "uncategorised"
const categoryForServer = (dashboard) => ({ categoryId: dashboard.categoryId || 0 })

const categoryIdOf = (dashboard) => dashboard.categoryId || null

export function transformDashboard(dashboard) {
  return {
    id: dashboard.id,
    name: dashboard.name,
    startDate: dashboard.startDate,
    endDate: dashboard.endDate,
    timeType: dashboard.timeScale,
    dashlets: (dashboard.dashletsSet || []).map(transformDashlet),
    canEdit: dashboard.updatebleOob,
    createdById: dashboard.createdById,
    description: dashboard.description,
    categoryId: categoryIdOf(dashboard),
    layoutLock: Boolean(dashboard.layoutLock),
    sections: (dashboard.sections || []).map(transformDashboardSection),
    defaultLanding: Boolean(dashboard.defaultLanding),
    lastViewedTime: dashboard.lastViewedTime,
    canDelete: dashboard.deleteableOob,
    autorefreshMin: dashboard.autorefreshMin,
    userIds: dashboard.userIds,
    groupIds: dashboard.groupIds,
    dashboardAccessLevel: dashboard.dashboardAccessLevel,
    emailSubject: dashboard.emailSubject,
    emailDescription: dashboard.emailDescription,
  }
}

export function transformDashboardPreference(dashboard) {
  return {
    id: dashboard.id,
    startDate: dashboard.startDate,
    endDate: dashboard.endDate,
    timeType: dashboard.timeScale,
    autorefreshMin: dashboard.autorefreshMin,
    objOrder: dashboard.objOrder,
    defaultLanding: Boolean(dashboard.defaultLanding),
    lastViewedTime: dashboard.lastViewedTime,
    layoutSettings: transformLayoutSettings(dashboard.layoutSettings),
  }
}

// The PATCH changes only the keys it carries, so absent keys stay out (JSON drops undefined);
// `layoutSettings: null` is kept on purpose — it clears this board's layout override.
export function transformDashboardPreferenceForServer(dashboard) {
  return {
    startDate: dashboard.startDate,
    endDate: dashboard.endDate,
    timeScale: dashboard.timeType,
    autorefreshMin: dashboard.autorefreshMin,
    objOrder: dashboard.objOrder,
    defaultLanding: dashboard.defaultLanding,
    ...('layoutSettings' in dashboard ? { layoutSettings: dashboard.layoutSettings } : {}),
  }
}

export function transformManagedDashboard(dashboard) {
  return {
    id: dashboard.id,
    name: dashboard.name,
    createdById: dashboard.createdById,
    description: dashboard.description,
    categoryId: categoryIdOf(dashboard),
    layoutLock: Boolean(dashboard.layoutLock),
    defaultLanding: Boolean(dashboard.defaultLanding),
    lastViewedTime: dashboard.lastViewedTime,
    startDate: dashboard.startDate,
    endDate: dashboard.endDate,
    timeType: dashboard.timeScale,
    dashlets: (dashboard.dashletsSet || []).map(transformDashlet),
    userIds: dashboard.userIds,
    groupIds: dashboard.groupIds,
    dashboardAccessLevel: dashboard.dashboardAccessLevel,
    enabled: !dashboard.disabled,
    archived: Boolean(dashboard.removed),
    updatedTime: dashboard.updatedTime,
    canEdit: dashboard.updatebleOob,
    canDelete: dashboard.deleteableOob,
  }
}
export function transformManagedDashboardList(dashboard) {
  return {
    ...dashboard,
    text: dashboard.name,
    key: dashboard.id,
    canDelete: dashboard.deleteableOob,
  }
}

export function transformManagedDashboardForServer(dashboard) {
  return {
    id: dashboard.id,
    name: dashboard.name,
    description: dashboard.description,
    ...categoryForServer(dashboard),
    layoutLock: Boolean(dashboard.layoutLock),
    ...(dashboard.dashboardAccessLevel !== 'restricted'
      ? {
          userIds: [],
          groupIds: [],
        }
      : {
          userIds: dashboard.userIds,
          groupIds: dashboard.groupIds,
        }),
    dashboardAccessLevel: dashboard.dashboardAccessLevel,
    // disabled: dashboard.disabled,
  }
}

export function transformDashboardForServer(dashboard) {
  return {
    id: dashboard.id,
    name: dashboard.name,
    description: dashboard.description,
    ...categoryForServer(dashboard),
    layoutLock: Boolean(dashboard.layoutLock),
    startDate: dashboard.startDate,
    endDate: dashboard.endDate,
    timeScale: dashboard.timeType,
    autorefreshMin: dashboard.autorefreshMin,
    ...(dashboard.dashboardAccessLevel !== 'restricted'
      ? {
          userIds: [],
          groupIds: [],
        }
      : {
          userIds: dashboard.userIds,
          groupIds: dashboard.groupIds,
        }),
    dashboardAccessLevel: dashboard.dashboardAccessLevel,
  }
}

// `sections` rides with the tiles: a sectionGuid the payload's sections do not hold is
// cleared server-side, so a new section and its first tiles must arrive together
export function transformDashboardMetaForServer(dashboard) {
  const restricted = dashboard.dashboardAccessLevel === 'restricted'
  return {
    name: dashboard.name,
    description: dashboard.description,
    ...categoryForServer(dashboard),
    layoutLock: Boolean(dashboard.layoutLock),
    dashboardAccessLevel: dashboard.dashboardAccessLevel,
    userIds: restricted ? dashboard.userIds : [],
    groupIds: restricted ? dashboard.groupIds : [],
  }
}

export function transformAllDashletsForServer(dashlets, sections) {
  return {
    dashletsSet: dashlets.map(transformDashletForServer),
    ...(sections ? { sections: sections.map(transformDashboardSectionForServer) } : {}),
  }
}

export function transformKpi(kpi) {
  return {
    id: kpi.id,
    name: kpi.name,
    accessLevel: kpi.accessLevel,
    userIds: kpi.userIds,
    groupIds: kpi.groupIds,
    enableCustomQuery: kpi.enableCustomQuery,
    customQuery: kpi.customQuery,
    description: kpi.description,
    qualifications: transformQualification(kpi.qualification),
    serverQualifications: kpi.qual,
    dateFilter: kpi.dateFilterProp,
    moduleName: kpi.model,
    orginalModuleName: kpi.orginalModel,
    ...(kpi.kpiThreshold && kpi.kpiThreshold.length > 0
      ? {
          colorConfig: kpi.kpiThreshold.map((i) => ({
            thresholdValue: i.thresholdValue,
            color: i.color,
            label: i.label,
            guid: generateId(),
          })),
        }
      : {}),
    ...transformDashletDetail(kpi),
    canEdit: kpi.updatebleOob,
    canDelete: kpi.deleteableOob,
  }
}

export function transformKpiForServer(kpi) {
  return {
    id: kpi.id,
    model: kpi.moduleName,
    name: kpi.name,
    accessLevel: kpi.accessLevel,
    userIds: kpi.userIds,
    groupIds: kpi.groupIds,
    enableCustomQuery: kpi.enableCustomQuery,
    customQuery: kpi.customQuery,
    description: kpi.description,
    qualification: transformQualificationForServer(kpi.qualifications),
    dateFilterProp: kpi.dateFilter,
    ...(kpi.colorConfig
      ? {
          kpiThreshold:
            kpi.colorConfig.length > 0
              ? kpi.colorConfig.map((i) => ({
                  thresholdValue: i.thresholdValue,
                  color: i.color,
                  label: i.label,
                }))
              : [],
        }
      : {}),
    ...transformDashletDetailForServer(kpi),
  }
}

export function transformChart(widget) {
  return {
    // xAxisColumn: widget.xPropKey,
    ...transformDashletDetail(widget),
    ...(widget.yPropKey
      ? {
          yAxisFunction: widget.yPropKey.aggregatedFunction,
          yAxisColumn: widget.yPropKey.propKey,
          columnValues: widget.yPropKey.selectedValues,
        }
      : {}),
    ...(widget.xPropKey
      ? {
          xAxisColumn: widget.xPropKey.propKey,
          xColumnValues: widget.xPropKey.selectedValues,
        }
      : {}),
    visulizationType: (widget.visualizationType || '').toLowerCase(),
    top: widget.top,
    excludeZeroValue: widget.excludeZeroValue,
    showLegend: widget.showLegend,
    ...(widget.sort
      ? {
          topType: widget.sort.sort,
          sortByColumnValue: widget.sort.columnValue,
          yAxisColumn: widget.sort.columnKey,
        }
      : { topType: 'none' }),
  }
}

export function transformWidget(widget) {
  return {
    id: widget.id,
    name: widget.name,
    description: widget.description,
    accessLevel: widget.accessLevel,
    userIds: widget.userIds,
    groupIds: widget.groupIds,
    enableCustomQuery: widget.enableCustomQuery,
    customQuery: widget.customQuery,
    qualifications: transformQualification(widget.qualification),
    serverQualifications: widget.qual,
    drillDownSupported: widget.drillDownSupported !== false,
    dateFilter: widget.dateFilterProp,
    top: widget.topCount,
    moduleName: widget.model,
    orginalModuleName: widget.orginalModel,
    ...transformChart(widget),
    canEdit: widget.updatebleOob,
    canDelete: widget.deleteableOob,
  }
}

export function transformChartForServer(widget) {
  return {
    // xPropKey: widget.xAxisColumn,
    yPropKey: {
      aggregatedFunction: widget.yAxisFunction,
      propKey: widget.yAxisColumn,
      selectedValues: widget.columnValues,
    },
    xPropKey: {
      propKey: widget.xAxisColumn,
      selectedValues: widget.xColumnValues,
    },
    visualizationType: widget.visulizationType,
    top: widget.top,
    excludeZeroValue: widget.excludeZeroValue,
    showLegend: widget.showLegend,
    sort: {
      sort: widget.topType,
      columnValue: widget.sortByColumnValue,
      columnKey: widget.yAxisColumn,
    },
  }
}

export function transformWidgetForServer(widget) {
  return {
    id: widget.id,
    model: widget.moduleName,
    name: widget.name,
    accessLevel: widget.accessLevel,
    userIds: widget.userIds,
    groupIds: widget.groupIds,
    enableCustomQuery: widget.enableCustomQuery,
    customQuery: widget.customQuery,
    description: widget.description,
    qualification: transformQualificationForServer(widget.qualifications),
    dateFilterProp: widget.dateFilter,
    ...transformDashletDetailForServer(widget),
    ...transformChartForServer(widget),
  }
}
export function transformCreateDashboard(dashboard) {
  return {
    id: dashboard.id,
    name: dashboard.name,
    description: dashboard.description,
    categoryId: categoryIdOf(dashboard),
    layoutLock: Boolean(dashboard.layoutLock),
    userIds: dashboard.userIds,
    groupIds: dashboard.groupIds,
    dashboardAccessLevel: dashboard.dashboardAccessLevel,
  }
}

export function transformCreateDashboardForServer(dashboard) {
  return {
    name: dashboard.name,
    description: dashboard.description,
    ...categoryForServer(dashboard),
    layoutLock: Boolean(dashboard.layoutLock),
    userIds: dashboard.userIds,
    groupIds: dashboard.groupIds,
    dashboardAccessLevel: dashboard.dashboardAccessLevel,
  }
}

export function transformWidgetTable(table, excludeZeroValue = false) {
  const groupList = table.groupList
  const chartData = {
    noData: false,
  }
  if (
    table === null ||
    groupList === null ||
    !(((groupList || [])[0] || {}).columnList || []).length
  ) {
    chartData.noData = true
  }
  if ((groupList || []).length === 0) {
    return chartData
  }
  chartData.xAxis = {
    name: table.groupTitle,
    keys: groupList.map((c) => c.title),
  }
  chartData.yAxis = {
    name: ((((groupList || [])[0] || {}).columnList || [])[0] || {}).parentTitle,
    datasets: groupList[0].columnList.map((c) => {
      const values = []
      const qualifications = []
      groupList.forEach((group) => {
        // for single group found the column
        const column = group.columnList.find((_t) => _t.columnKey === c.columnKey)
        if (column) {
          values.push(column.data[0] ? +column.data[0] : column.data[0])
          qualifications.push(column.qual)
        }
      })
      return {
        title: c.title,
        values,
        qualifications,
      }
    }),
  }

  if (excludeZeroValue) {
    chartData.yAxis.datasets = chartData.yAxis.datasets.filter((dataset) =>
      dataset.values.some((v) => v !== 0 && v !== null && v !== undefined)
    )
  }

  if (chartData.yAxis.datasets.length === 1) {
    // check pie chart for no data only
    const data = chartData.yAxis.datasets[0].values

    if (data.filter((x) => x > 0).length === 0) {
      chartData.noData = true
    }
  }

  if (chartData.yAxis.datasets.length === 0) {
    chartData.noData = true
  }

  return chartData
}

export function transformShortcut(shortcut) {
  return {
    id: shortcut.id,
    name: shortcut.name,
    description: shortcut.description,
    accessLevel: shortcut.accessLevel,
    userIds: shortcut.userIds,
    groupIds: shortcut.groupIds,
    enableCustomQuery: shortcut.enableCustomQuery,
    customQuery: shortcut.customQuery,
    serverQualifications: shortcut.qual,
    moduleName: shortcut.model,
    orginalModuleName: shortcut.orginalModel,
    shortCutType: shortcut.shortCutType,
    canEdit: shortcut.updatebleOob,
    canDelete: shortcut.deleteableOob,
  }
}

export function transformShortcutForServer(shortcut) {
  return {
    id: shortcut.id,
    model: shortcut.moduleName,
    name: shortcut.name,
    accessLevel: shortcut.accessLevel,
    userIds: shortcut.userIds,
    groupIds: shortcut.groupIds,
    enableCustomQuery: shortcut.enableCustomQuery,
    customQuery: shortcut.customQuery,
    description: shortcut.description,
  }
}
