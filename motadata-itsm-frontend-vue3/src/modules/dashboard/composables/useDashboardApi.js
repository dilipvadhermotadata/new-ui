import api from '@/api'
import {
  createCategoryApi,
  updateCategoryApi,
  removeCategoryApi,
} from '@modules/category/category-api'
import {
  buildNameFilterQuery,
  buildFlatQualificationStructure,
  transformAvailableQualification,
  buildModuleQuery,
  buildUnaryQualificationStructure,
  buildRelationalQualificationStructure,
  transformBinaryQualForServer,
} from '@/data/qualification'
import {
  getRootTranslator,
  getModulePluaralTranslator,
  getRootPluaralTranslator,
} from '@/utils/get-module-translator'
import {
  transformKpi,
  transformKpiForServer,
  transformWidget,
  transformWidgetForServer,
  transformShortcut,
  transformShortcutForServer,
  transformDashboardForServer,
  transformDashboard,
  transformAllDashletsForServer,
  transformWidgetTable,
  transformManagedDashboard,
  transformManagedDashboardList,
  transformManagedDashboardForServer,
  transformCreateDashboard,
  transformCreateDashboardForServer,
  transformDashboardPreference,
  transformDashboardPreferenceForServer,
  transformDashboardMetaForServer,
} from '@/data/dashboard'
import { buildFreeText } from '../helpers/free-text'
import {
  transformReportSchedule,
  transformReportScheduleForServer,
  transformAvailableColumn,
} from '@/data/report'
import { transformMyApproval } from '@/data/approval'
import { transformTask } from '@/data/task'
import { transformTicketForList } from '@/data/ticket'
import { transformUserSessions } from '@/data/user'
import { transformAdminAudit } from '@/data/admin-audit'
import ModuleConfig from '../config'
import { generateId } from '@/utils/id'
import { errorToast, successToast } from '@motadata/ui'

const __dashboardTc = getModulePluaralTranslator(ModuleConfig.translationKey)
const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

// `searchCriteria` is the ready-made qualification the search bar emits; its quals ride
// alongside the hand-built ones. The `type` qual is not optional — the endpoint serves
// every analytics object, so dropping it returns reports and widgets too.
const buildQualifications = (qualificationFactors, searchCriteria) => {
  const quals = [...((searchCriteria || {}).quals || [])]
  if (qualificationFactors.name) {
    quals.push(
      buildRelationalQualificationStructure(
        'name',
        'contains',
        qualificationFactors.name,
        'string',
        'db'
      )
    )
  }
  if (qualificationFactors.enabled) {
    quals.push(buildRelationalQualificationStructure('disabled', 'equal', false, 'boolean', 'db'))
  }
  if (qualificationFactors.archived) {
    quals.push(buildRelationalQualificationStructure('removed', 'equal', true, 'boolean', 'db'))
  }
  quals.push(buildRelationalQualificationStructure('type', 'equal', 'dashboard', 'enum', 'db'))
  return buildFlatQualificationStructure(quals)
}

function buildPrivacyFilter(filter) {
  switch (filter) {
    case 'predefined':
      return [buildUnaryQualificationStructure('oobType', 'is_not_null', 'db')]
    case 'created_by_me':
      return [
        buildUnaryQualificationStructure('oobType', 'is_null', 'db'),
        buildRelationalQualificationStructure(
          'createdById',
          'equal',
          'current_user',
          'variable',
          'db'
        ),
      ]
    case 'archived':
      return [buildRelationalQualificationStructure('removed', 'equal', true, 'boolean', 'db')]
    case 'shared_with_me':
      return [
        transformBinaryQualForServer(
          buildRelationalQualificationStructure(
            'userIds',
            'any_member_or_all_members_exist',
            'current_user',
            'variable',
            'db'
          ),
          buildRelationalQualificationStructure(
            'groupIds',
            'any_member_or_all_members_exist',
            'my_group',
            'variable',
            'db'
          ),
          'or'
        ),
      ]
    default:
      return []
  }
}

// `DELETE` archives; `permanent` purges an archived item for good
const removeAnalyticsObject = (resource, id, { permanent = false, message } = {}) =>
  api.delete(`analytics/${resource}/${id}`, {
    ...(permanent ? { params: { permanent: true } } : {}),
    message,
  })

// restores what it can and answers with the split; a partial restore must not read as success
const unarchiveAnalyticsObjects = (resource, ids, resourceLabel) =>
  api
    .patch(`analytics/${resource}/bulk/unarchive`, { objectIds: ids }, { notify: false })
    .then((data) => {
      const successIds = (data || {}).successIds || []
      const failerIds = (data || {}).failerIds || []
      if (successIds.length) {
        successToast(
          __rootT('restored_successfully', {
            resource: __rootTc(resourceLabel, successIds.length),
          })
        )
      }
      if (failerIds.length) {
        errorToast(
          __rootT('failed_to_restore', { resource: __rootTc(resourceLabel, failerIds.length) })
        )
      }
      return { successIds, failerIds }
    })

export function useDashboardApi() {
  // Support Data APIs
  const getSupportDataApi = (moduleName, additionalUrlParams = {}) => {
    return api
      .get(`/analytics/dashboard/${moduleName}/supportedData`, {
        params: {
          ...additionalUrlParams,
        },
      })
      .then((data) => {
        const transformedData = {}
        transformedData.dateFilters = data.dateFilter.map(transformAvailableColumn)
        transformedData.widget = data.widget.map(transformAvailableColumn)
        return transformedData
      })
  }

  const getAvailableQualificationsApi = (moduleName, additionalUrlParams = {}) => {
    return api
      .get(`analytics/dashboard/${moduleName}/supportedQual`, {
        params: {
          ...additionalUrlParams,
        },
      })
      .then((data) => {
        return (data || []).map(transformAvailableQualification)
      })
  }

  // Dashboard APIs
  const getManagedDashboardListApi = (limit, offset) => {
    return api
      .post(`analytics/dashboard/search/byqual`, {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
        },
      })
      .then((data) => {
        return (data.objectList || []).map(transformManagedDashboardList)
      })
  }

  const getDashboardCategoriesApi = () => {
    return api
      .get(`dashboard/category`, { loader: false, notify: false })
      .then((tree) => (tree || []).map((t) => t.node || t))
  }

  // categories need the Manage Dashboard permission; the server's refusal is what shows
  const createDashboardCategoryApi = (name) =>
    createCategoryApi('dashboard', { name, color: '#cecece' })

  const updateDashboardCategoryApi = (id, name) => updateCategoryApi('dashboard', { id, name })

  const deleteDashboardCategoryApi = (id) => removeCategoryApi('dashboard', { id })

  const getDashboardApi = (id) => {
    return api.get(`analytics/dashboard/${id}`).then(transformDashboard)
  }

  // archives: the board leaves the list and waits under the Archive tab
  const dashboardRemoveSearchApi = (id) => {
    return removeAnalyticsObject('dashboard', id, {
      message: __rootT('removed_successfully', { resource: __rootTc('dashboard') }),
    })
  }

  const restoreDashboardsApi = (ids) => unarchiveAnalyticsObjects('dashboard', ids, 'dashboard')

  // purges an archived board along with its user preferences and schedules
  const deleteDashboardForeverApi = (id) => {
    return removeAnalyticsObject('dashboard', id, {
      permanent: true,
      message: __rootT('deleted_successfully', { resource: __rootTc('dashboard') }),
    })
  }

  const getDashboardPreferenceApi = (id) => {
    return api.get(`analytics/dashboard/preference/${id}`).then(transformDashboardPreference)
  }

  const updateDashboardPreferenceApi = (id, data) => {
    return api.patch(
      `analytics/dashboard/preference/${id}`,
      transformDashboardPreferenceForServer(data),
      {
        message: __rootT('saved_successfully', {
          resource: __rootTc('preference'),
        }),
      }
    )
  }

  const getManagedDashboardApi = (filter, limit, offset, searchCriteria, config = {}) => {
    return api
      .post(
        `analytics/dashboard/search/byqual`,
        {
          qualDetails: buildQualifications(filter, searchCriteria),
        },
        {
          params: {
            offset: offset || 0,
            size: limit === undefined ? 1000 : limit,
          },
          ...config,
        }
      )
      .then((data) => {
        return {
          // the list never reads dashlets, and mapping + making them reactive for every
          // dashboard is most of the cost of loading a few hundred of them
          items: (data.objectList || []).map(({ dashletsSet, ...row }) =>
            transformManagedDashboard(row)
          ),
          total: data.totalCount,
        }
      })
  }

  const updateManagedDashboardDashletsApi = (data) => {
    return api
      .patch(`analytics/dashboard/${data.id}`, transformAllDashletsForServer(data.dashlets), {
        notification: {
          error: {
            message: __rootT('error'),
          },
        },
      })
      .then(transformDashboard)
  }

  const updateManagedDashboardApi = (data) => {
    return api
      .patch(`analytics/dashboard/${data.id}`, transformManagedDashboardForServer(data), {
        message: __rootT('updated_successfully', {
          resource: __rootTc('dashboard'),
        }),
      })
      .then(transformManagedDashboard)
  }

  const toggleEnableApi = (id, data) => {
    return api
      .patch(`analytics/dashboard/${id}`, data, {
        message: __rootT('updated_successfully', {
          resource: __rootTc('dashboard'),
        }),
      })
      .then((data) => transformManagedDashboard(data))
  }

  const bulkUpdateManagedDashboardApi = (moduleName, items) => {
    const payload = {}
    items.forEach((i) => {
      payload[i.id] = { objOrder: i.order }
    })
    return api.patch(`analytics/${moduleName}/bulk/update`, payload, {
      message: __rootT('saved_successfully', {
        resource: __rootTc('dashboard'),
      }),
    })
  }

  const updateDashboardApi = (data, notify) => {
    return api
      .patch(`/analytics/dashboard/${data.id}`, transformDashboardForServer(data), {
        ...(notify
          ? {
              message: __rootT('updated_successfully', {
                resource: __rootTc('dashboard'),
              }),
            }
          : {}),
        notification: {
          error: {
            message: __rootT('error'),
          },
        },
      })
      .then(transformDashboard)
  }

  // `sections` (optional) goes in the same PATCH so tiles never point at a section the
  // server has not stored yet
  // name, description, category, lock and sharing only — the PATCH leaves every other key
  // (window, tiles, sections) as it is
  const updateDashboardMetaApi = (data) => {
    return api
      .patch(`/analytics/dashboard/${data.id}`, transformDashboardMetaForServer(data), {
        message: __rootT('updated_successfully', { resource: __rootTc('dashboard') }),
      })
      .then(transformDashboard)
  }

  const updateDashboardDashlets = (id, dashlets, currentSelectedDashboardId, sections) => {
    return api
      .patch(
        `/analytics/dashboard/${currentSelectedDashboardId}`,
        transformAllDashletsForServer(dashlets, sections),
        {
          notification: {
            error: {
              message: __rootT('error'),
            },
          },
        }
      )
      .then(transformDashboard)
  }

  const getDashboardListApi = (filterFactor, limit, offset) => {
    return api
      .post(
        `analytics/dashboard/search/byqual`,
        {
          qualDetails: filterFactor.oobType
            ? buildFlatQualificationStructure(
                [
                  filterFactor.oobType &&
                    buildUnaryQualificationStructure('oobType', filterFactor.oobType, 'db'),
                  buildRelationalQualificationStructure('type', 'equal', 'dashboard', 'enum', 'db'),
                ].filter(Boolean)
              )
            : undefined,
        },
        {
          params: {
            offset: offset || 0,
            size: limit === undefined ? 1000 : limit,
          },
          notify: false,
        }
      )
      .then((data) => {
        return {
          items: data.objectList || [],
          total: data.totalCount,
        }
      })
  }

  const exportDashboardApi = (id, data) => {
    return api.post(
      `analytics/dashboard/${id}/export`,
      {
        emailAddresses: data.emails,
        startDate: data.startDate,
        endDate: data.endDate,
        type: data.type,
        enabled: data.enabled,
        attachmentPassword: data.protectedPassword,
        emailSubject: data.emailSubject,
        emailDescription: data.emailDescription,
      },
      {
        params: {
          exporttype: data.exportFormat,
        },
        notification: {
          message: __rootT('success'),
          description: __rootT('resource_will_be_sent', {
            resource: __rootTc('dashboard'),
          }),
        },
      }
    )
  }

  const createDashboardApi = (dashboard) => {
    return api
      .post(`analytics/dashboard`, transformCreateDashboardForServer(dashboard), {
        message: __rootT('created_successfully', {
          resource: __rootTc('dashboard'),
        }),
      })
      .then((data) => transformCreateDashboard(data))
  }

  const cloneDashboardApi = (id) => {
    return api.get(`analytics/dashboard/clone/${id}`)
  }

  const copyManagedDashboardApi = (item) => {
    return api
      .get(
        `analytics/dashboard/clone/${item.id}`,
        {},
        {
          message: __rootT('created_successfully', {
            resource: __rootTc('dashboard'),
          }),
        }
      )
      .then(transformManagedDashboard)
  }

  const getDashboardHistoryApi = (filter, pageSize, offset) => {
    return api
      .post(`/dashboardactivity`, filter, {
        params: {
          size: pageSize || 1000,
          offset: offset || 0,
        },
      })
      .then((data) => {
        return {
          items: (data.objectList || []).map(transformAdminAudit),
          total: data.totalCount,
        }
      })
  }

  // KPI APIs
  const getKpisApi = (filterFactor, limit, offset) => {
    const moduleName = filterFactor.moduleName
    return api
      .post(
        `analytics/kpi/search/byqual`,
        {
          qualDetails:
            filterFactor.name || moduleName || filterFactor.privacyFilter
              ? buildFlatQualificationStructure(
                  [
                    filterFactor.name && buildNameFilterQuery(filterFactor.name),
                    moduleName && buildModuleQuery(moduleName, undefined),
                  ]
                    .filter(Boolean)
                    .concat(
                      filterFactor.privacyFilter
                        ? buildPrivacyFilter(filterFactor.privacyFilter)
                        : []
                    )
                )
              : undefined,
        },
        {
          params: {
            offset: offset || 0,
            size: limit === undefined ? 1000 : limit,
          },
          notification: {
            error: {
              message: __rootT('error'),
            },
          },
        }
      )
      .then((data) => {
        return {
          items: (data.objectList || []).map(transformKpi),
          total: data.totalCount,
        }
      })
  }

  const createKpiApi = (data) => {
    return api
      .post(`analytics/kpi`, transformKpiForServer(data), {
        message: __rootT('created_successfully', {
          resource: __dashboardTc('kpi'),
        }),
      })
      .then(transformKpi)
  }

  const getKpiApi = (id) => {
    return api.get(`analytics/kpi/${id}`).then(transformKpi)
  }

  const updateKpiApi = (data) => {
    return api
      .patch(`analytics/kpi/${data.id}`, transformKpiForServer(data), {
        message: __rootT('updated_successfully', {
          resource: __dashboardTc('kpi'),
        }),
      })
      .then(transformKpi)
  }

  // archives the KPI out of the library; boards already using it keep drawing it
  const deleteKpiApi = (data, { permanent = false } = {}) => {
    return removeAnalyticsObject('kpi', data.id, {
      permanent,
      message: __rootT(permanent ? 'deleted_successfully' : 'archived_successfully', {
        resource: __dashboardTc('kpi'),
      }),
    })
  }

  const restoreKpisApi = (ids) => unarchiveAnalyticsObjects('kpi', ids, 'kpi')

  const getKpiPreviewApi = (id, filters) => {
    return api
      .post(
        `analytics/kpi/preview/${id}`,
        {
          startDate: filters.startDate,
          endDate: filters.endDate,
        },
        {
          notify: false,
        }
      )
      .then((data) => {
        return {
          value: data.value,
          kpi: transformKpi({ ...data.kpi, qual: data.qual }),
        }
      })
  }

  // Widget APIs
  const getWidgetsApi = (filterFactor, limit, offset) => {
    return api
      .post(
        `analytics/widget/search/byqual`,
        {
          qualDetails:
            filterFactor.name || filterFactor.moduleName || filterFactor.privacyFilter
              ? buildFlatQualificationStructure(
                  [
                    filterFactor.name && buildNameFilterQuery(filterFactor.name),
                    filterFactor.moduleName && buildModuleQuery(filterFactor.moduleName),
                  ]
                    .filter(Boolean)
                    .concat(
                      filterFactor.privacyFilter
                        ? buildPrivacyFilter(filterFactor.privacyFilter)
                        : []
                    )
                )
              : undefined,
        },
        {
          params: {
            offset: offset || 0,
            size: limit === undefined ? 1000 : limit,
          },
          notification: {
            error: {
              message: __rootT('error'),
            },
          },
        }
      )
      .then((data) => {
        return {
          items: (data.objectList || []).map(transformWidget),
          total: data.totalCount,
        }
      })
  }

  const createWidgetApi = (data) => {
    return api
      .post(`analytics/widget`, transformWidgetForServer(data), {
        message: __rootT('created_successfully', {
          resource: __dashboardTc('widget'),
        }),
      })
      .then(transformWidget)
  }

  const getWidgetApi = (id) => {
    return api.get(`analytics/widget/${id}`).then(transformWidget)
  }

  const updateWidgetApi = (data) => {
    return api
      .patch(`analytics/widget/${data.id}`, transformWidgetForServer(data), {
        message: __rootT('updated_successfully', {
          resource: __dashboardTc('widget'),
        }),
      })
      .then(transformWidget)
  }

  // archives the widget out of the library; boards already using it keep drawing it
  const deleteWidgetApi = (data, { permanent = false } = {}) => {
    return removeAnalyticsObject('widget', data.id, {
      permanent,
      message: __rootT(permanent ? 'deleted_successfully' : 'archived_successfully', {
        resource: __dashboardTc('widget'),
      }),
    })
  }

  const restoreWidgetsApi = (ids) => unarchiveAnalyticsObjects('widget', ids, 'widget')

  const getWidgetPreviewApi = (id, filters) => {
    return api
      .post(
        `analytics/widget/preview/${id}`,
        {
          startDate: filters.startDate,
          endDate: filters.endDate,
        },
        {
          timeout: 0,
          notify: false,
        }
      )
      .then((data) => {
        return {
          widget: transformWidget({
            ...data.widget,
            qual: data.table.qual,
            drillDownSupported: data.drillDownSupported,
          }),
          data: transformWidgetTable(data.table, data.widget.excludeZeroValue),
        }
      })
  }

  // Charts an unsaved draft: the definition goes in the body, so the widget being configured
  // can be previewed before it exists server-side. Dates ride as params — the saved-widget
  // route spends its body on them instead.
  const getWidgetDraftPreviewApi = (widget, filters) => {
    return api
      .post(`analytics/widget/preview`, transformWidgetForServer({ ...widget, id: undefined }), {
        params: {
          startDate: filters?.startDate || 0,
          endDate: filters?.endDate || 0,
        },
        timeout: 0,
        notify: false,
      })
      .then((data) => {
        return {
          widget: transformWidget({
            ...data.widget,
            qual: data.table.qual,
            drillDownSupported: data.drillDownSupported,
          }),
          data: transformWidgetTable(data.table, data.widget.excludeZeroValue),
        }
      })
  }

  const downloadWidgetApi = (filters, id, type) => {
    return api
      .post(
        `analytics/widget/download/${id}`,
        {
          startDate: filters.startDate,
          endDate: filters.endDate,
        },
        {
          timeout: 0,
          responseType: 'blob',
          notify: false,
          params: {
            exporttype: type,
          },
        }
      )
      .catch((error) => {
        if ((error.response || {}).status === 500) {
          const reader = new Response(error.response.data).text()
          reader.then((d) => {
            const message = JSON.parse(d).userMessage
            errorToast(message)
          })
        }
      })
  }

  // Shortcut APIs
  const getShortcutsApi = (filterFactor, limit, offset) => {
    return api
      .post(
        `analytics/shortcut/search/byqual`,
        {
          qualDetails:
            filterFactor.name || filterFactor.moduleName || filterFactor.privacyFilter
              ? buildFlatQualificationStructure(
                  [
                    filterFactor.name && buildNameFilterQuery(filterFactor.name),
                    filterFactor.moduleName && buildModuleQuery(filterFactor.moduleName),
                  ]
                    .filter(Boolean)
                    .concat(
                      filterFactor.privacyFilter
                        ? buildPrivacyFilter(filterFactor.privacyFilter)
                        : []
                    )
                )
              : undefined,
        },
        {
          params: {
            offset: offset || 0,
            size: limit === undefined ? 1000 : limit,
          },
          notification: {
            error: {
              message: __rootT('error'),
            },
          },
        }
      )
      .then((data) => {
        return {
          items: (data.objectList || []).map(transformShortcut),
          total: data.totalCount,
        }
      })
  }

  const createShortcutApi = (data) => {
    return api
      .post(`analytics/shortcut`, transformShortcutForServer(data), {
        message: __rootT('created_successfully', {
          resource: __rootTc('shortcut'),
        }),
      })
      .then(transformShortcut)
  }

  const getShortcutApi = (id) => {
    return api.get(`analytics/shortcut/${id}`).then(transformShortcut)
  }

  const updateShortcutApi = (data) => {
    return api
      .patch(`analytics/shortcut/${data.id}`, transformShortcutForServer(data), {
        message: __rootT('updated_successfully', {
          resource: __rootTc('shortcut'),
        }),
      })
      .then(transformShortcut)
  }

  const createFreeTextApi = (data) => Promise.resolve(buildFreeText(data))

  const updateFreeTextApi = createFreeTextApi

  // archives the shortcut out of the library; boards already using it keep drawing it
  const deleteShortcutApi = (data, { permanent = false } = {}) => {
    return removeAnalyticsObject('shortcut', data.id, {
      permanent,
      message: __rootT(permanent ? 'deleted_successfully' : 'archived_successfully', {
        resource: __rootTc('shortcut'),
      }),
    })
  }

  const restoreShortcutsApi = (ids) => unarchiveAnalyticsObjects('shortcut', ids, 'shortcut')

  const getShortcutPreviewApi = (id, type, filters, limit, offset, isPreview) => {
    return api
      .get('analytics/dashboard/shortcut/preview', {
        params: {
          offset: offset || 0,
          id,
          size: limit === undefined ? 1000 : limit,
          startDate: filters.startDate,
          endDate: filters.endDate,
          isPreview: isPreview || false,
        },
        notify: false,
      })
      .then((data) => {
        const d = (data.previewData || []).map((t) => {
          if (type === 'approval') {
            return transformMyApproval(t)
          }
          if (type === 'task') {
            return transformTask(t)
          }
          if (type === 'request') {
            return transformTicketForList(t)
          }
          if (type === 'online_technician') {
            return transformUserSessions({ ...t, id: generateId() })
          }
          return t
        })
        return {
          items: d,
          total: data.totalCount,
          shortcutDetails: transformShortcut(data.shortcutRest),
        }
      })
  }

  // Dashboard Schedule APIs
  const createDashboardScheduleApi = (dashboardId, data) => {
    return api
      .post(
        `analytics/dashboard/${dashboardId}/scheduler`,
        transformReportScheduleForServer(data),
        {
          message: __rootT('created_successfully', {
            resource: __rootTc('schedule'),
          }),
        }
      )
      .then(transformReportSchedule)
  }

  const updateDashboardScheduleApi = (dashboardId, data) => {
    return api
      .patch(
        `analytics/dashboard/${dashboardId}/scheduler/${data.id}`,
        transformReportScheduleForServer(data),
        {
          message: __rootT('updated_successfully', {
            resource: __rootTc('schedule'),
          }),
        }
      )
      .then(transformReportSchedule)
  }

  const deleteDashboardScheduleApi = (dashboardId, id) => {
    return api.delete(`analytics/dashboard/${dashboardId}/scheduler/${id}`, {
      message: __rootT('deleted_successfully', {
        resource: __rootTc('schedule'),
      }),
    })
  }

  const getDashboardSchedulesApi = (filterFactor, dashboardId, limit, offset) => {
    return api
      .post(
        `analytics/dashboard/${dashboardId}/scheduler/search/byqual`,
        {
          qualDetails: filterFactor.name
            ? buildFlatQualificationStructure(
                [filterFactor.name && buildNameFilterQuery(filterFactor.name)].filter(Boolean)
              )
            : undefined,
        },
        {
          params: {
            offset: offset || 0,
            size: limit === undefined ? 1000 : limit,
          },
          notify: false,
        }
      )
      .then((data) => {
        return {
          items: (data.objectList || []).map(transformReportSchedule),
          total: data.totalCount,
        }
      })
  }

  return {
    // Support Data
    getSupportDataApi,
    getAvailableQualificationsApi,

    // Dashboard
    getManagedDashboardListApi,
    getDashboardApi,
    getDashboardCategoriesApi,
    createDashboardCategoryApi,
    updateDashboardCategoryApi,
    deleteDashboardCategoryApi,
    dashboardRemoveSearchApi,
    restoreDashboardsApi,
    deleteDashboardForeverApi,
    getDashboardPreferenceApi,
    updateDashboardPreferenceApi,
    getManagedDashboardApi,
    updateManagedDashboardDashletsApi,
    updateManagedDashboardApi,
    toggleEnableApi,
    bulkUpdateManagedDashboardApi,
    updateDashboardApi,
    updateDashboardMetaApi,
    updateDashboardDashlets,
    getDashboardListApi,
    exportDashboardApi,
    createDashboardApi,
    cloneDashboardApi,
    copyManagedDashboardApi,
    getDashboardHistoryApi,

    // KPI
    getKpisApi,
    createKpiApi,
    getKpiApi,
    updateKpiApi,
    deleteKpiApi,
    restoreKpisApi,
    getKpiPreviewApi,

    // Widget
    getWidgetsApi,
    createWidgetApi,
    getWidgetApi,
    updateWidgetApi,
    deleteWidgetApi,
    restoreWidgetsApi,
    getWidgetPreviewApi,
    getWidgetDraftPreviewApi,
    downloadWidgetApi,

    // Shortcut
    getShortcutsApi,
    createShortcutApi,
    getShortcutApi,
    updateShortcutApi,
    createFreeTextApi,
    updateFreeTextApi,
    deleteShortcutApi,
    restoreShortcutsApi,
    getShortcutPreviewApi,

    // Schedule
    createDashboardScheduleApi,
    updateDashboardScheduleApi,
    deleteDashboardScheduleApi,
    getDashboardSchedulesApi,
  }
}
