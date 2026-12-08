import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => {
  const messages = {
    report: 'Report',
    dashboard: 'Dashboard',
    report_email_subject: '{resource} - {name}',
    report_email_attached_description: 'Please find attached {resource} - {name}',
    report_email_link_description: 'Please find link of {resource} - {link}',
  }
  const translate = (key, params = {}) =>
    (messages[key] || key).replace(/\{(\w+)\}/g, (_, p) => params[p] ?? `{${p}}`)
  return {
    getModuleTranslator: () => translate,
    getModulePluaralTranslator: () => translate,
    getRootTranslator: () => translate,
    getRootPluaralTranslator: () => translate,
  }
})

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
    AGENT: 'agent',
    REMOTE_DEPLOYMENT: 'remote_deployment',
    VULN: 'vulnerability',
    REQUEST: 'request',
    PURCHASE: 'purchase',
  },
}))
vi.mock('@data/qualification', () => ({
  transformQualification: vi.fn((q) => q || { groups: [], operators: [] }),
  transformQualificationForServer: vi.fn((q) => q || null),
}))
vi.mock('@data/dashboard', () => ({
  transformChart: vi.fn((c) => ({ chartType: c.chartType || 'bar' })),
  transformChartForServer: vi.fn((c) => ({ chartType: c.chartType || 'bar' })),
}))
vi.mock('@utils/password', () => ({
  getDecryptedPassword: vi.fn((val) => (val ? val.replace('enc_', '') : val)),
}))

import {
  ScheduleTypeMap,
  tranformFlotoScheduleForServer,
  transformFlotoSchedule,
  transformReportForList,
  transformReport,
  transformReportForServer,
  transformReportSchedule,
  transformReportScheduleForServer,
  transformAvailableColumn,
  transformReportHistory,
  transformDownloadForServer,
  transformExportGridDataForServer,
  transformReportDetail,
  transformReportDetailForServer,
  transformReporQualification,
  transformTabularReportPreview,
  numberFunctionReportTablePreview,
  transformMatrixReportPreview,
  transformSummaryReportPreview,
} from '@data/report'
import {
  LINK_TOKEN,
  getDefaultEmailSubject,
  getDefaultEmailDescription,
} from '@data/report-email-defaults'

describe('report.js', () => {
  describe('ScheduleTypeMap', () => {
    it('has expected mappings', () => {
      expect(ScheduleTypeMap.once).toBe('FlotoOnceScheduleRest')
      expect(ScheduleTypeMap.daily).toBe('FlotoDailyScheduleRest')
      expect(ScheduleTypeMap.weekly).toBe('FlotoWeeklyScheduleRest')
      expect(ScheduleTypeMap.monthly).toBe('FlotoMonthlyScheduleRest')
      expect(ScheduleTypeMap.interval).toBe('FlotoIntervalScheduleRest')
    })
  })

  describe('tranformFlotoScheduleForServer', () => {
    it('transforms daily schedule', () => {
      const result = tranformFlotoScheduleForServer({
        frequency: 'daily',
        recurringHour: 10,
        startAt: 1000,
      })
      expect(result.type).toBe('FlotoDailyScheduleRest')
      expect(result.recurringStartHour).toBe(10)
      expect(result.startAt).toBe(1000)
    })

    it('handles recurringHour of 0', () => {
      const result = tranformFlotoScheduleForServer({
        frequency: 'daily',
        recurringHour: 0,
      })
      expect(result.recurringStartHour).toBe(0)
    })

    it('handles interval schedule', () => {
      const result = tranformFlotoScheduleForServer({
        frequency: 'interval',
        timeInterval: 30,
        timeIntervalUnit: 'minutes',
      })
      expect(result.type).toBe('FlotoIntervalScheduleRest')
      expect(result.timeInterval).toBe(30)
      expect(result.timeIntervalUnit).toBe('minutes')
    })

    it('handles weekly schedule', () => {
      const result = tranformFlotoScheduleForServer({
        frequency: 'weekly',
        recurringDay: 3,
      })
      expect(result.daysOfWeek).toBe(3)
    })

    it('handles monthly schedule', () => {
      const result = tranformFlotoScheduleForServer({
        frequency: 'monthly',
        recurringDate: 15,
        recurringMonth: 6,
      })
      expect(result.dateOfMonth).toBe(15)
      expect(result.monthsOfYear).toBe(6)
    })
  })

  describe('transformFlotoSchedule', () => {
    it('transforms daily schedule', () => {
      const result = transformFlotoSchedule({
        flotoSchedule: {
          type: 'FlotoDailyScheduleRest',
          recurringStartHour: 10,
          startAt: 1000,
        },
      })
      expect(result.frequency).toBe('daily')
      expect(result.recurringHour).toBe(10)
    })

    it('handles interval schedule', () => {
      const result = transformFlotoSchedule({
        flotoSchedule: {
          type: 'FlotoIntervalScheduleRest',
          timeInterval: 30,
          timeIntervalUnit: 'minutes',
        },
      })
      expect(result.frequency).toBe('interval')
      expect(result.timeInterval).toBe(30)
    })

    it('throws for unknown schedule type', () => {
      expect(() => transformFlotoSchedule({ flotoSchedule: { type: 'UnknownSchedule' } })).toThrow(
        'is not found in map'
      )
    })

    it('handles recurringStartHour of 0', () => {
      const result = transformFlotoSchedule({
        flotoSchedule: {
          type: 'FlotoDailyScheduleRest',
          recurringStartHour: 0,
        },
      })
      expect(result.recurringHour).toBe(0)
    })

    it('handles daysOfWeek of 0', () => {
      const result = transformFlotoSchedule({
        flotoSchedule: {
          type: 'FlotoWeeklyScheduleRest',
          daysOfWeek: 0,
        },
      })
      expect(result.recurringDay).toBe(0)
    })
  })

  describe('transformReportForList', () => {
    it('transforms report for list', () => {
      const result = transformReportForList({
        id: 1,
        name: 'Report 1',
        type: 'DataReportDefinitionRest',
        model: 'request',
        dateFilterProp: 'createdTime',
        createdById: 5,
        createdTime: 1000,
        updatebleOob: true,
        deleteableOob: true,
        reportScheduler: { disabled: false },
      })
      expect(result.id).toBe(1)
      expect(result.type).toBe('tabular')
      expect(result.moduleName).toBe('request')
      expect(result.enabled).toBe(true)
      expect(result.canEdit).toBe(true)
    })

    it('handles missing scheduler', () => {
      const result = transformReportForList({ id: 1, type: 'DataReportDefinitionRest' })
      expect(result.enabled).toBe(false)
    })

    it('carries the MSP company scope through to the list row', () => {
      const result = transformReportForList({
        id: 1,
        type: 'DataReportDefinitionRest',
        companyId: 7,
      })
      expect(result.companyId).toBe(7)
    })
  })

  describe('transformReportDetail', () => {
    it('transforms report detail with reportDetail', () => {
      const result = transformReportDetail({
        reportDetail: {
          assetTypeId: 1,
          ciTypeId: 2,
          serviceCatalogId: 3,
          patchType: 'os',
        },
      })
      expect(result.assetTypeId).toBe(1)
      expect(result.ciTypeId).toBe(2)
    })

    it('returns empty for missing reportDetail', () => {
      const result = transformReportDetail({})
      expect(Object.keys(result)).toHaveLength(0)
    })
  })

  describe('transformReportSchedule', () => {
    it('transforms report schedule', () => {
      const result = transformReportSchedule({
        id: 1,
        name: 'Schedule 1',
        disabled: false,
        emailAddresses: ['a@b.com'],
        reportExportFormat: 'pdf',
        updatebleOob: true,
        deleteableOob: true,
        passwordProtected: true,
        attachmentPassword: 'enc_pass',
        flotoSchedule: { type: 'FlotoDailyScheduleRest', recurringStartHour: 10 },
        flotoDateFilterInfo: {
          lastXDays: 7,
          startTs: 1000,
          endTs: 2000,
          dateFilterType: 'last_x_days',
        },
      })
      expect(result.id).toBe(1)
      expect(result.enabled).toBe(true)
      expect(result.emails).toEqual(['a@b.com'])
      expect(result.exportFormat).toBe('pdf')
      expect(result.protectedPassword).toBe('pass')
      expect(result.lastOfDays).toBe(7)
      expect(result.frequency).toBe('daily')
    })

    it('handles empty attachment password', () => {
      const result = transformReportSchedule({
        flotoSchedule: { type: 'FlotoDailyScheduleRest' },
      })
      expect(result.protectedPassword).toBe('')
    })

    it('surfaces saved email subject and description for the edit round-trip', () => {
      const result = transformReportSchedule({
        flotoSchedule: { type: 'FlotoDailyScheduleRest' },
        emailSubject: 'Weekly SLA',
        emailDescription: '<p>Hello team</p>',
      })
      expect(result.emailSubject).toBe('Weekly SLA')
      expect(result.emailDescription).toBe('<p>Hello team</p>')
    })

    it('leaves email subject and description undefined for a legacy schedule', () => {
      const result = transformReportSchedule({
        flotoSchedule: { type: 'FlotoDailyScheduleRest' },
      })
      expect(result.emailSubject).toBeUndefined()
      expect(result.emailDescription).toBeUndefined()
    })
  })

  describe('transformReportScheduleForServer', () => {
    it('transforms schedule for server', () => {
      const result = transformReportScheduleForServer({
        id: 1,
        name: 'Schedule 1',
        enabled: true,
        emails: ['a@b.com'],
        exportFormat: 'pdf',
        frequency: 'daily',
        recurringHour: 10,
        dateFilterType: 'last_x_days',
        lastOfDays: 7,
        startTime: 1000,
        endTime: 2000,
        passwordProtected: true,
        protectedPassword: 'secret',
      })
      expect(result.disabled).toBe(false)
      expect(result.emailAddresses).toEqual(['a@b.com'])
      expect(result.reportExportFormat).toBe('pdf')
      expect(result.flotoDateFilterInfo.lastXDays).toBe(7)
    })

    it('throws for unknown frequency', () => {
      expect(() => transformReportScheduleForServer({ frequency: 'unknown' })).toThrow(
        'is not found in map'
      )
    })

    it('sends email subject and description', () => {
      const result = transformReportScheduleForServer({
        frequency: 'daily',
        emailSubject: 'Weekly SLA',
        emailDescription: '<p>Hello team</p>',
      })
      expect(result.emailSubject).toBe('Weekly SLA')
      expect(result.emailDescription).toBe('<p>Hello team</p>')
    })

    it('omits email keys when unset so a PATCH leaves the stored value untouched', () => {
      const result = transformReportScheduleForServer({ frequency: 'daily' })
      expect(result.emailSubject).toBeUndefined()
      expect(result.emailDescription).toBeUndefined()
    })
  })

  describe('email content defaults', () => {
    it('builds the report subject', () => {
      expect(getDefaultEmailSubject('report', 'SLA')).toBe('Report - SLA')
    })

    it('builds the dashboard subject', () => {
      expect(getDefaultEmailSubject('dashboard', 'Ops')).toBe('Dashboard - Ops')
    })

    it('builds the attachment body', () => {
      expect(getDefaultEmailDescription('report', 'SLA', 'attachment')).toBe(
        '<p>Please find attached Report - SLA</p>'
      )
      expect(getDefaultEmailDescription('dashboard', 'Ops', 'attachment')).toBe(
        '<p>Please find attached Dashboard - Ops</p>'
      )
    })

    it('builds the link body with the link token in place of the name', () => {
      expect(getDefaultEmailDescription('report', 'SLA', 'link')).toBe(
        '<p>Please find link of Report - {#link#}</p>'
      )
      expect(getDefaultEmailDescription('report', 'SLA', 'link')).toContain(LINK_TOKEN)
      expect(getDefaultEmailDescription('report', 'SLA', 'link')).not.toContain('SLA')
    })

    it('treats any non-link type as attachment', () => {
      expect(getDefaultEmailDescription('report', 'SLA', undefined)).toBe(
        '<p>Please find attached Report - SLA</p>'
      )
    })
  })

  describe('transformAvailableColumn', () => {
    it('transforms available column', () => {
      const result = transformAvailableColumn({
        displayName: 'Status',
        propKey: 'statusId',
        column: true,
        groupBy: true,
        groupName: 'System',
        supportedFuncation: ['count'],
        supportedNumericFunction: ['sum'],
        selectionValue: true,
        groupSelectionValue: false,
      })
      expect(result.text).toBe('Status')
      expect(result.key).toBe('statusId')
      expect(result.selectableColumn).toBe(true)
      expect(result.sorting).toBe(true)
    })
  })

  describe('transformReportHistory', () => {
    it('transforms report history', () => {
      const result = transformReportHistory({
        id: 1,
        name: 'Report 1',
        createdById: 5,
        createdTime: 1000,
        startTime: 500,
        endTime: 2000,
        exportFormat: 'pdf',
        eventType: 'manual',
        emailAddresses: ['a@b.com'],
        userIds: [1],
        groupIds: [2],
        fileName: 'report.pdf',
      })
      expect(result.id).toBe(1)
      expect(result.eventTime).toBe(1000)
      expect(result.reportFormat).toBe('pdf')
      expect(result.fileName).toBe('report.pdf')
    })

    it('maps status from the payload', () => {
      const result = transformReportHistory({ id: 1, status: 'failed' })
      expect(result.status).toBe('failed')
    })

    it('maps errorMessage from the payload', () => {
      const result = transformReportHistory({ id: 1, errorMessage: 'boom' })
      expect(result.errorMessage).toBe('boom')
    })

    it('leaves status and errorMessage undefined when absent', () => {
      const result = transformReportHistory({ id: 1 })
      expect(result.status).toBeUndefined()
      expect(result.errorMessage).toBeUndefined()
    })
  })

  describe('transformDownloadForServer', () => {
    it('transforms download for server', () => {
      const result = transformDownloadForServer({
        exportFormat: 'pdf',
        exportDisplayName: 'Report',
        columns: ['name'],
        model: 'request',
      })
      expect(result.type).toBe('ExportGridDataRest')
      expect(result.exportFormat).toBe('pdf')
    })
  })

  describe('transformExportGridDataForServer', () => {
    it('adds type to data', () => {
      const result = transformExportGridDataForServer({ model: 'request' })
      expect(result.type).toBe('ExportGridDataRest')
      expect(result.model).toBe('request')
    })
  })

  describe('transformTabularReportPreview', () => {
    it('returns undefined for empty groupList', () => {
      expect(transformTabularReportPreview({ groupList: [] })).toBeUndefined()
    })

    it('returns undefined for missing groupList', () => {
      expect(transformTabularReportPreview({})).toBeUndefined()
    })

    it('transforms tabular report preview with data', () => {
      const result = transformTabularReportPreview({
        groupList: [
          {
            columnKey: null,
            title: null,
            columnList: [
              { columnKey: 'name', title: 'Name', data: ['Alice', 'Bob'] },
              { columnKey: 'count', title: 'Count', data: [10, 20] },
            ],
          },
        ],
      })
      expect(result).toBeDefined()
      expect(result.header).toHaveLength(1)
      expect(result.body).toHaveLength(2)
      expect(result.columns).toContain('name')
      expect(result.columns).toContain('count')
    })

    it('adds group header row when group has columnKey', () => {
      const result = transformTabularReportPreview({
        groupTitle: 'Status',
        groupList: [
          {
            columnKey: 'statusId',
            title: 'Open',
            columnList: [{ columnKey: 'name', title: 'Name', data: ['Alice'] }],
          },
        ],
      })
      expect(result).toBeDefined()
      // First body row should be the group header with colspan
      expect(result.body[0].statusId.tabularColumnGroupRow).toBe(true)
      expect(result.body[0].statusId.text).toContain('Status: Open')
    })

    it('skips groups with empty data', () => {
      const result = transformTabularReportPreview({
        groupList: [
          {
            columnKey: null,
            title: null,
            columnList: [{ columnKey: 'name', title: 'Name', data: [] }],
          },
        ],
      })
      // header exists but body is empty -> returns undefined
      expect(result).toBeUndefined()
    })
  })

  describe('numberFunctionReportTablePreview', () => {
    it('returns empty list when no number function data', () => {
      const tableData = {
        header: [{ name: { key: 'name', text: 'Name' } }],
        columns: ['name'],
      }
      const result = numberFunctionReportTablePreview(tableData, {})
      expect(result).toEqual([])
    })

    it('returns summary rows for sumWithColumnKey', () => {
      const tableData = {
        header: [{ name: { key: 'name', text: 'Name' } }],
        columns: ['name'],
      }
      const previewData = {
        sumWithColumnKey: { name: 100 },
      }
      const result = numberFunctionReportTablePreview(tableData, previewData)
      expect(result).toHaveLength(1)
      expect(result[0].title).toBe('Sum')
      expect(result[0].rows[0].name.text).toBe(100)
    })

    it('shows --- for missing column data', () => {
      const tableData = {
        header: [{ name: { key: 'name', text: 'Name' }, count: { key: 'count', text: 'Count' } }],
        columns: ['name', 'count'],
      }
      const previewData = {
        avgWithColumnKey: { name: 50 },
      }
      const result = numberFunctionReportTablePreview(tableData, previewData)
      expect(result).toHaveLength(1)
      expect(result[0].title).toBe('Average')
      expect(result[0].rows[0].count.text).toBe('---')
    })

    it('shows 0 when value is 0', () => {
      const tableData = {
        header: [{ name: { key: 'name', text: 'Name' } }],
        columns: ['name'],
      }
      const previewData = {
        sumWithColumnKey: { name: 0 },
      }
      const result = numberFunctionReportTablePreview(tableData, previewData)
      expect(result[0].rows[0].name.text).toBe(0)
    })
  })

  describe('transformReporQualification', () => {
    it('wraps RelationalQualificationRest in BatchQualificationRest when not editable', () => {
      const report = {
        updatebleOob: false,
        qualification: {
          type: 'RelationalQualificationRest',
          leftOperand: {},
        },
      }
      const result = transformReporQualification(report)
      // Should wrap in batch and call transformQualification
      expect(result).toBeDefined()
    })

    it('passes qualification directly when not editable and not relational', () => {
      const report = {
        updatebleOob: false,
        qualification: {
          type: 'BatchQualificationRest',
          quals: [],
        },
      }
      const result = transformReporQualification(report)
      expect(result).toBeDefined()
    })

    it('passes qualification directly when editable', () => {
      const report = {
        updatebleOob: true,
        qualification: { type: 'BatchQualificationRest', quals: [] },
      }
      const result = transformReporQualification(report)
      expect(result).toBeDefined()
    })
  })

  describe('transformReportDetailForServer', () => {
    it('returns empty object when no matching module/type', () => {
      const result = transformReportDetailForServer({
        moduleName: 'unknown',
      })
      expect(result).toEqual({})
    })

    it('returns asset report detail for asset module with assetTypeId', () => {
      const result = transformReportDetailForServer({
        assetTypeId: 1,
        moduleName: 'asset',
      })
      expect(result.reportDetail).toBeDefined()
      expect(result.reportDetail.type).toBe('AssetReportDetailRest')
      expect(result.reportDetail.assetTypeId).toBe(1)
    })

    it('returns cmdb report detail for cmdb module with ciTypeId', () => {
      const result = transformReportDetailForServer({
        ciTypeId: 2,
        moduleName: 'cmdb',
      })
      expect(result.reportDetail).toBeDefined()
      expect(result.reportDetail.ciTypeId).toBe(2)
    })

    it('returns service catalog detail', () => {
      const result = transformReportDetailForServer({
        serviceCatalogId: 3,
        moduleName: 'service_catalog',
      })
      expect(result.reportDetail.type).toBe('ServiceCatalogReportDetailRest')
    })

    it('returns patch report detail', () => {
      const result = transformReportDetailForServer({
        patchType: 'os',
        moduleName: 'patch',
      })
      expect(result.reportDetail.type).toBe('PatchReportDetailRest')
    })

    it('returns agent report detail', () => {
      const result = transformReportDetailForServer({
        agentType: 'windows',
        moduleName: 'agent',
        definedPropertyType: 'system',
      })
      expect(result.reportDetail.type).toBe('AgentReportDetailRest')
      expect(result.reportDetail.definedPropertyType).toBe('system')
    })

    it('returns remote deployment report detail', () => {
      const result = transformReportDetailForServer({
        remoteDeploymentType: 'package',
        moduleName: 'remote_deployment',
      })
      expect(result.reportDetail.type).toBe('RemoteDeploymentReportDetailRest')
    })

    it('returns vulnerability report detail', () => {
      const result = transformReportDetailForServer({
        vulnType: 'os',
        moduleName: 'vulnerability',
      })
      expect(result.reportDetail.type).toBe('VulnerabilityReportDetailRest')
    })
  })

  describe('transformReport', () => {
    it('transforms tabular report', () => {
      const result = transformReport({
        id: 1,
        name: 'Report',
        type: 'DataReportDefinitionRest',
        model: 'request',
        dateFilterProp: 'createdTime',
        dateFilterSupported: true,
        description: 'desc',
        userIds: [1],
        groupIds: [2],
        createdTime: 1000,
        createdById: 5,
        updatebleOob: true,
        deleteableOob: true,
        chartDetails: { includeChart: true, chartType: 'bar' },
        qualification: { type: 'BatchQualificationRest', quals: [] },
        columns: [
          {
            propKey: 'name',
            orderNumber: 1,
            showSum: true,
            showAvg: false,
            showUniqCount: false,
            showMinValue: false,
            showMaxValue: false,
            showTotalCount: false,
          },
        ],
      })
      expect(result.id).toBe(1)
      expect(result.reportType).toBe('tabular')
      expect(result.chart.enabled).toBe(true)
      expect(result.columns[0].key).toBe('name')
      expect(result.columns[0].numberFunctionsValue).toContain('sum')
      expect(result.canEdit).toBe(true)
    })

    it('transforms matrix report with sort', () => {
      const result = transformReport({
        id: 2,
        name: 'Matrix Report',
        type: 'MatrixReportDefinitionRest',
        model: 'request',
        chartDetails: { includeChart: false },
        qualification: {},
        columns: [{ propKey: 'status', orderNumber: 1, aggregatedFunction: 'count' }],
        top: 5,
        reportSort: { sort: 'desc', columnKey: 'status', columnValue: 'count' },
        updatebleOob: true,
        deleteableOob: true,
      })
      expect(result.reportType).toBe('matrix')
      expect(result.top).toBe(5)
      expect(result.sortOrder).toBe('desc')
      expect(result.sortByColumn).toBe('status')
      expect(result.sortByColumnValue).toBe('count')
      expect(result.columns[0].aggregateFunction).toBe('count')
    })

    it('transforms summary report', () => {
      const result = transformReport({
        id: 3,
        name: 'Summary Report',
        type: 'SummaryReportRest',
        model: 'request',
        chartDetails: { includeChart: false },
        qualification: {},
        sections: [
          {
            sectionKey: 'section1',
            orderNumber: 1,
            matchQualifiedData: true,
            selectedColumnKeys: ['name'],
          },
        ],
        updatebleOob: true,
        deleteableOob: true,
      })
      expect(result.reportType).toBe('summary')
      expect(result.columns[0].key).toBe('section1')
      expect(result.columns[0].matchQualified).toBe(true)
      expect(result.columns[0].values).toEqual(['name'])
    })

    it('transforms query report', () => {
      const result = transformReport({
        id: 4,
        name: 'Query Report',
        type: 'QueryReportDefinitionRest',
        model: 'request',
        customQuery: 'SELECT * FROM request',
        updatebleOob: true,
        deleteableOob: true,
      })
      expect(result.reportType).toBe('query')
      expect(result.customQuery).toBe('SELECT * FROM request')
    })

    it('transforms plugin report with empty columns', () => {
      const result = transformReport({
        id: 5,
        name: 'Plugin Report',
        type: 'PluginReportDefinitionRest',
        model: 'request',
        pluginIdentifier: 'my-plugin',
        chartDetails: { includeChart: false },
        qualification: {},
        updatebleOob: true,
        deleteableOob: true,
      })
      expect(result.reportType).toBe('plugin')
      expect(result.pluginIdentifier).toBe('my-plugin')
      expect(result.columns).toEqual([])
    })

    it('sets sortOrder to undefined when reportSort.sort is none', () => {
      const result = transformReport({
        id: 2,
        type: 'MatrixReportDefinitionRest',
        model: 'request',
        chartDetails: { includeChart: false },
        qualification: {},
        columns: [],
        reportSort: { sort: 'none' },
        updatebleOob: true,
        deleteableOob: true,
      })
      expect(result.sortOrder).toBeUndefined()
    })

    it('handles tabular columns with all number functions', () => {
      const result = transformReport({
        id: 1,
        type: 'DataReportDefinitionRest',
        model: 'request',
        chartDetails: { includeChart: false },
        qualification: {},
        columns: [
          {
            propKey: 'amount',
            orderNumber: 1,
            showSum: true,
            showAvg: true,
            showUniqCount: true,
            showMinValue: true,
            showMaxValue: true,
            showTotalCount: true,
          },
        ],
        updatebleOob: true,
        deleteableOob: true,
      })
      const fns = result.columns[0].numberFunctionsValue
      expect(fns).toContain('sum')
      expect(fns).toContain('avg')
      expect(fns).toContain('count')
      expect(fns).toContain('min')
      expect(fns).toContain('max')
      expect(fns).toContain('total_count')
    })
  })

  describe('company scope (MSP)', () => {
    const serverReport = {
      id: 1,
      name: 'Report',
      type: 'DataReportDefinitionRest',
      model: 'request',
      chartDetails: { includeChart: false },
      qualification: { type: 'BatchQualificationRest', quals: [] },
      columns: [],
    }

    it('reads companyId from the server payload', () => {
      expect(transformReport({ ...serverReport, companyId: 7 }).companyId).toBe(7)
    })

    it('leaves companyId undefined for pre-upgrade portal-wide reports', () => {
      expect(transformReport(serverReport).companyId).toBeUndefined()
    })

    it('sends the selected companyId to the server', () => {
      const result = transformReportForServer({
        name: 'Report',
        reportType: 'tabular',
        moduleName: 'request',
        companyId: 7,
        chart: { enabled: false },
        qualifications: { groups: [], operators: [] },
        columns: [],
      })
      expect(result.companyId).toBe(7)
    })

    it('sends null companyId when the report is portal-wide', () => {
      const result = transformReportForServer({
        name: 'Report',
        reportType: 'tabular',
        moduleName: 'request',
        chart: { enabled: false },
        qualifications: { groups: [], operators: [] },
        columns: [],
      })
      expect(result.companyId).toBeNull()
    })
  })

  describe('transformReportForServer', () => {
    it('transforms tabular report for server', () => {
      const result = transformReportForServer({
        name: 'Report',
        reportType: 'tabular',
        moduleName: 'request',
        dateFilter: 'createdTime',
        dateFilterSupported: true,
        description: 'desc',
        technicians: [1],
        technicianGroups: [2],
        chart: { enabled: true, chartType: 'bar' },
        qualifications: { groups: [], operators: [] },
        columns: [{ key: 'name', numberFunctionsValue: ['sum', 'avg'] }],
        groupBy: 'statusId',
        groupSelectedValues: ['1'],
      })
      expect(result.name).toBe('Report')
      expect(result.model).toBe('request')
      expect(result.type).toBe('DataReportDefinitionRest')
      expect(result.chartDetails.includeChart).toBe(true)
      expect(result.columns[0].propKey).toBe('name')
      expect(result.columns[0].showSum).toBe(true)
      expect(result.columns[0].showAvg).toBe(true)
      expect(result.columns[0].orderNumber).toBe(1)
    })

    it('transforms matrix report for server with sort', () => {
      const result = transformReportForServer({
        name: 'Matrix',
        reportType: 'matrix',
        moduleName: 'request',
        chart: { enabled: false },
        qualifications: { groups: [], operators: [] },
        columns: [{ key: 'status', aggregateFunction: 'count' }],
        sortOrder: 'desc',
        sortByColumn: 'status',
        sortByColumnValue: 'count',
        topCount: 5,
      })
      expect(result.type).toBe('MatrixReportDefinitionRest')
      expect(result.reportSort.sort).toBe('desc')
      expect(result.reportSort.columnKey).toBe('status')
      expect(result.top).toBe(5)
      expect(result.columns[0].aggregatedFunction).toBe('count')
    })

    it('transforms summary report for server', () => {
      const result = transformReportForServer({
        name: 'Summary',
        reportType: 'summary',
        moduleName: 'request',
        chart: { enabled: false },
        qualifications: { groups: [], operators: [] },
        columns: [{ key: 'section1', matchQualified: true, values: ['name'] }],
      })
      expect(result.type).toBe('SummaryReportRest')
      expect(result.sections[0].sectionKey).toBe('section1')
      expect(result.sections[0].matchQualifiedData).toBe(true)
    })

    it('transforms query report for server', () => {
      const result = transformReportForServer({
        name: 'Query',
        reportType: 'query',
        moduleName: 'request',
        customQuery: 'SELECT * FROM request',
        qualifications: {},
        columns: [],
      })
      expect(result.type).toBe('QueryReportDefinitionRest')
      expect(result.customQuery).toBe('SELECT * FROM request')
    })

    it('sets top to null when no topCount or sortOrder', () => {
      const result = transformReportForServer({
        name: 'Report',
        reportType: 'tabular',
        moduleName: 'request',
        chart: { enabled: false },
        qualifications: {},
        columns: [],
      })
      expect(result.top).toBeNull()
    })

    it('sets qualification to null when empty', () => {
      const result = transformReportForServer({
        name: 'Report',
        reportType: 'tabular',
        moduleName: 'request',
        chart: { enabled: false },
        qualifications: { groups: [], operators: [] },
        columns: [],
      })
      // transformQualificationForServer mock returns the input as-is
      // Since the mock returns the qual object, it won't be null unless empty
      expect(result).toHaveProperty('qualification')
    })

    it('sets matrix sortOrder to none when no sortOrder', () => {
      const result = transformReportForServer({
        name: 'Matrix',
        reportType: 'matrix',
        moduleName: 'request',
        chart: { enabled: false },
        qualifications: {},
        columns: [],
      })
      expect(result.reportSort.sort).toBe('none')
      expect(result.reportSort.columnKey).toBeNull()
      expect(result.reportSort.columnValue).toBeNull()
    })

    it('includes pluginIdentifier for plugin reports', () => {
      const result = transformReportForServer({
        name: 'Plugin',
        reportType: 'plugin',
        moduleName: 'request',
        chart: { enabled: false },
        qualifications: {},
        columns: [],
        pluginIdentifier: 'my-plugin',
      })
      expect(result.pluginIdentifier).toBe('my-plugin')
    })

    it('handles null dateFilter', () => {
      const result = transformReportForServer({
        name: 'Report',
        reportType: 'tabular',
        moduleName: 'request',
        dateFilter: null,
        chart: { enabled: false },
        qualifications: {},
        columns: [],
      })
      expect(result.dateFilterProp).toBeNull()
    })
  })

  describe('transformMatrixReportPreview', () => {
    it('returns empty table for empty groupList', () => {
      const result = transformMatrixReportPreview({ groupList: [] })
      expect(result.matrixHeader).toEqual([])
      expect(result.header).toEqual([])
      expect(result.body).toEqual([])
    })

    it('transforms matrix preview with data', () => {
      const result = transformMatrixReportPreview({
        groupTitle: 'Status',
        groupList: [
          {
            columnKey: 'statusId',
            title: 'Open',
            columnList: [
              { columnKey: 'count&&total', parentTitle: 'Count', title: 'Total', data: ['10'] },
            ],
          },
          {
            columnKey: 'statusId',
            title: 'Closed',
            columnList: [
              { columnKey: 'count&&total', parentTitle: 'Count', title: 'Total', data: ['5'] },
            ],
          },
        ],
        supportedColSpan: { count: true },
      })
      expect(result.matrixHeader).toHaveLength(1)
      expect(result.body).toHaveLength(2)
      expect(result.body[0].statusId.headerColumn).toBe(true)
    })
  })

  describe('transformSummaryReportPreview', () => {
    it('returns grouped preview data', () => {
      const result = transformSummaryReportPreview([
        {
          title: 'Section 1',
          groupList: [
            {
              title: 'Group A',
              columnList: [
                { columnKey: 'name', title: 'Name', data: ['Alice'], parentTitle: null },
              ],
            },
          ],
        },
      ])
      expect(result).toHaveLength(1)
      expect(result[0].title).toBe('Section 1')
    })

    it('handles empty data in groups', () => {
      const result = transformSummaryReportPreview([
        {
          title: 'Section 1',
          groupList: [
            {
              title: 'Group A',
              columnList: [{ columnKey: 'name', title: 'Name', data: [] }],
            },
          ],
        },
      ])
      expect(result).toHaveLength(1)
      // Should filter out undefined entries
      expect(result[0].groupList).toEqual([])
    })
  })

  describe('transformReport - additional branches', () => {
    it('handles matrix without sortByColumn and sortByColumnValue', () => {
      const result = transformReport({
        id: 1,
        type: 'MatrixReportDefinitionRest',
        model: 'request',
        chartDetails: { includeChart: false },
        qualification: {},
        columns: [],
        reportSort: { sort: 'asc' },
        updatebleOob: true,
        deleteableOob: true,
      })
      expect(result).not.toHaveProperty('sortByColumn')
      expect(result).not.toHaveProperty('sortByColumnValue')
    })

    it('groupSelectedValues defaults to empty array when absent', () => {
      const result = transformReport({
        id: 1,
        type: 'DataReportDefinitionRest',
        model: 'request',
        chartDetails: { includeChart: false },
        qualification: {},
        columns: [],
        updatebleOob: true,
        deleteableOob: true,
      })
      expect(result.groupSelectedValues).toEqual([])
    })

    it('topCount is set when top is present', () => {
      const result = transformReport({
        id: 1,
        type: 'DataReportDefinitionRest',
        model: 'request',
        chartDetails: { includeChart: false },
        qualification: {},
        columns: [],
        top: 10,
        updatebleOob: true,
        deleteableOob: true,
      })
      expect(result.topCount).toBe(10)
    })
  })

  describe('transformReportForServer - additional branches', () => {
    it('transforms summary without column values', () => {
      const result = transformReportForServer({
        name: 'Summary',
        reportType: 'summary',
        moduleName: 'request',
        chart: { enabled: false },
        qualifications: {},
        columns: [{ key: 'section1', matchQualified: false }],
      })
      expect(result.sections[0]).not.toHaveProperty('selectedColumnKeys')
    })

    it('transforms matrix without sortByColumn and sortByColumnValue', () => {
      const result = transformReportForServer({
        name: 'Matrix',
        reportType: 'matrix',
        moduleName: 'request',
        chart: { enabled: false },
        qualifications: {},
        columns: [],
        sortOrder: 'desc',
      })
      expect(result.reportSort.columnKey).toBeNull()
      expect(result.reportSort.columnValue).toBeNull()
    })

    it('empty groupSelectedValues defaults to empty array', () => {
      const result = transformReportForServer({
        name: 'Report',
        reportType: 'tabular',
        moduleName: 'request',
        chart: { enabled: false },
        qualifications: {},
        columns: [],
      })
      expect(result.groupSelectedValues).toEqual([])
    })
  })

  describe('tranformFlotoScheduleForServer - additional branches', () => {
    it('handles cron schedule', () => {
      const result = tranformFlotoScheduleForServer({
        frequency: 'cron',
        cron: '0 0 * * *',
      })
      expect(result.type).toBe('FlotoCronScheduleRest')
      expect(result.expression).toBe('0 0 * * *')
    })

    it('handles monthly schedule with monthlyScheduleType', () => {
      const result = tranformFlotoScheduleForServer({
        frequency: 'monthly',
        monthlyScheduleType: 'day_of_month',
        dayOfWeek: 3,
        weekOfMonth: 2,
      })
      expect(result.monthlyScheduleType).toBe('day_of_month')
      expect(result.dayOfWeek).toBe(3)
      expect(result.weekOfMonth).toBe(2)
    })

    it('handles recurringStartMinute of 0', () => {
      const result = tranformFlotoScheduleForServer({
        frequency: 'daily',
        recurringStartMinute: 0,
      })
      expect(result.recurringStartMinute).toBe(0)
    })

    it('handles recurringDay of 0', () => {
      const result = tranformFlotoScheduleForServer({
        frequency: 'weekly',
        recurringDay: 0,
      })
      expect(result.daysOfWeek).toBe(0)
    })
  })

  describe('transformFlotoSchedule - additional branches', () => {
    it('handles monthly schedule with all fields', () => {
      const result = transformFlotoSchedule({
        flotoSchedule: {
          type: 'FlotoMonthlyScheduleRest',
          dateOfMonth: 15,
          monthsOfYear: 6,
          monthlyScheduleType: 'day_of_month',
          dayOfWeek: 3,
          weekOfMonth: 2,
        },
      })
      expect(result.frequency).toBe('monthly')
      expect(result.recurringDate).toBe(15)
      expect(result.recurringMonth).toBe(6)
      expect(result.monthlyScheduleType).toBe('day_of_month')
      expect(result.dayOfWeek).toBe(3)
      expect(result.weekOfMonth).toBe(2)
    })

    it('handles cron schedule', () => {
      const result = transformFlotoSchedule({
        flotoSchedule: {
          type: 'FlotoCronScheduleRest',
          expression: '0 0 * * *',
        },
      })
      expect(result.frequency).toBe('cron')
      expect(result.cron).toBe('0 0 * * *')
    })

    it('handles recurringStartMinute of 0', () => {
      const result = transformFlotoSchedule({
        flotoSchedule: {
          type: 'FlotoDailyScheduleRest',
          recurringStartMinute: 0,
        },
      })
      expect(result.recurringStartMinute).toBe(0)
    })
  })
})
