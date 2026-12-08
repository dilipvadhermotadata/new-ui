import api from '@api'
import Constants from '@constants'
import {
  transformAssetForDetail,
  transformAssetForServer,
  transformAssetForList,
  transformAssetComponentForServer,
  transformAssetComponent,
  transformAssetProperties,
  transformVmForDetail,
  transformSummaryBaseline,
  // transformSummaryBaselineForServer,
  transformBaselineHistory,
  transformBaselineCompareInfo,
  transformVarianceHistory,
  transformSummaryVariance,
  transformSoftwareUninstallTask,
  transformSoftwareUninstallTasForServer,
  transformRdpHistory,
  transformUsedByOrLocationHistory,
  transformGeolocationHistory,
  transformGeolocationCoordinates,
  transformAssetSystemAction,
  transformAssetUtilizationHistory,
  transformSuggestedRelationshipForServer,
} from '@data/asset'
import { transformTicketForServer } from '@data/ticket'
import {
  transformCost,
  transformCostForServer,
  transformDepreciation,
  transformAssetDepreciationForList,
  transformCostInfo,
} from '@data/depreciation'
import { transformSnmpPropertyValue } from '@data/snmp-property'
import { transformRDPRecording } from '@data/rdp-configuration'
import { buildImageUrlFromRefFileName } from '@data/attachment'
import {
  buildFlatQualificationStructure,
  buildRelationalQualificationStructure,
} from '@data/qualification'

import { transformScanHistory } from '@data/scan-history'
import { transformChangeLog } from '@data/change-log'
import { transformWolHistory } from '@data/wol-history'
import { successToast, errorToast, successNotification } from '@motadata/ui'
import {
  getRootTranslator,
  getRootPluaralTranslator,
  getModuleTranslator,
  getModulePluaralTranslator,
} from '@utils/get-module-translator'
import { transformRecursive } from '@data/recursive'
import { setItem as localStoreSetItem } from '@utils/localstore'
import { transformMovementAndRepairHistory } from '@data/asset-movement'
import { encodePublicId } from '@utils/public-id-codec'
import moduleConfig from './config'
import { showFileGenerationNotification } from '@utils/notification-helpers'
import { useNotifications } from '@/composables/useNotifications'
import { customFieldAttributesTypePrefix } from '@src/modules/asset/helpers/asset-custom-fields'
import { portalPrefix, portalSegment } from '@utils/portal-path'

const __rootTc = getRootPluaralTranslator()
const __rootT = getRootTranslator()
const __mtc = getModuleTranslator(moduleConfig.translationKey)
const __mtcp = getModulePluaralTranslator(moduleConfig.translationKey)
const { infoNotification } = useNotifications()

function getApiSignature(moduleName) {
  if (moduleName === Constants.CMDB) {
    return 'cmdb/ci'
  }
  return 'asset'
}

const buildAssetIdQualifications = (qualificationFactors) => {
  const quals = []
  if (qualificationFactors.ids) {
    quals.push(
      buildRelationalQualificationStructure('id', 'in', qualificationFactors.ids, 'long', 'db')
    )
  }
  return buildFlatQualificationStructure(quals)
}

const buildQualificationsForHistoryDrawers = (qualificationFactors) => {
  const quals = []
  if (qualificationFactors.type) {
    quals.push(
      buildRelationalQualificationStructure(
        'fieldType',
        'equal',
        qualificationFactors.type,
        'enum',
        'db'
      )
    )
  }
  if (qualificationFactors.ids) {
    quals.push(
      buildRelationalQualificationStructure('refId', 'in', qualificationFactors.ids, 'long', 'db')
    )
  }
  if (qualificationFactors.moduleName) {
    quals.push(
      buildRelationalQualificationStructure(
        'refModel',
        'equal',
        qualificationFactors.moduleName,
        'enum',
        'db'
      )
    )
  }
  if (qualificationFactors.moduleNames) {
    quals.push(
      buildRelationalQualificationStructure(
        'refModel',
        'in',
        qualificationFactors.moduleNames,
        'enum',
        'db'
      )
    )
  }
  if (qualificationFactors.approvalStatus) {
    quals.push(
      buildRelationalQualificationStructure(
        'approvalStatus',
        'equal',
        qualificationFactors.approvalStatus,
        'enum',
        'db'
      )
    )
  }
  return buildFlatQualificationStructure(quals)
}

export function searchAssetsApi(
  moduleName,
  qualifications,
  limit,
  offset,
  sortedColumn,
  additionalUrlParams = {}
) {
  return api
    .post(
      `/${getApiSignature(moduleName)}/${moduleName}/search/byqual`,
      {
        ...(qualifications ? { qualDetails: qualifications } : {}),
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          ...(sortedColumn ? { sort_by: sortedColumn } : {}),
          ...(additionalUrlParams || {}),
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
        items: data.objectList ? (data.objectList || []).map(transformAssetForList) : [],
        total: data.totalCount,
      }
    })
}

export function searchNutanixAssetsApi(
  moduleName,
  qualifications,
  id,
  limit,
  offset,
  sortedColumn,
  additionalUrlParams = {}
) {
  return api
    .post(
      `${moduleName === Constants.CMDB ? `/cmdb/ci/${id}/nutanix` : `/asset/${id}/nutanix`}`,
      {
        ...(qualifications ? { qualDetails: qualifications } : {}),
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          ...(sortedColumn ? { sort_by: sortedColumn } : {}),
          ...(additionalUrlParams || {}),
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
        items: data.objectList ? (data.objectList || []).map(transformAssetForList) : [],
        total: data.totalCount,
      }
    })
}

export function searchComputerAssetsApi(moduleName, qualifications, limit, offset, sortedColumn) {
  return api
    .post(
      `/asset/${moduleName}/Computer/search/byqual`,
      {
        ...(qualifications ? { qualDetails: qualifications } : {}),
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          ...(sortedColumn ? { sort_by: sortedColumn } : {}),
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
        items: data.objectList ? (data.objectList || []).map(transformAssetForList) : [],
        total: data.totalCount,
      }
    })
}

export function getApi(moduleName, id, additionalUrlParams = {}, notify = true) {
  return api
    .get(`/${getApiSignature(moduleName)}/${moduleName}/${id}`, {
      params: {
        ...additionalUrlParams,
      },
      notify,
    })
    .then(transformAssetForDetail)
}
export function myAssetsUserByIdApi(moduleName = 'asset', id, model, limit, offset, sortedColumn) {
  return api
    .get(`/${moduleName === Constants.CMDB ? 'myci' : 'myasset'}/user/${encodePublicId(id)}`, {
      params: {
        ...(model ? { model } : {}),
        ...(offset !== undefined ? { offset } : {}),
        ...(limit !== undefined ? { size: limit } : {}),
        ...(sortedColumn ? { sort_by: sortedColumn } : {}),
      },
    })
    .then((data) => {
      return {
        items: data.objectList
          ? (data.objectList || []).map((i) =>
              transformAssetForList({ ...i, relationId: 'fake_id' })
            )
          : [],
        total: data.totalCount,
      }
    })
}

export function updateApi(moduleName, { id, ...change }, type, action, message) {
  return api
    .patch(`/${getApiSignature(moduleName)}/${id}`, transformAssetForServer(change), {
      message:
        message ||
        __rootT(action === 'delete' ? 'deleted_successfully' : 'updated_successfully', {
          resource: __rootTc(type || 'asset', 1),
        }),
    })
    .then(transformAssetForDetail)
}

export function createApi(moduleName, request) {
  return api.post(getApiSignature(moduleName), transformAssetForServer(request), {
    message: __rootT('added_successfully', {
      resource: __rootTc(customFieldAttributesTypePrefix(moduleName), 1),
    }),
  })
}

export function bulkUpdateApi(moduleName, ids, data, type, action, message) {
  const payload = {
    objectIds: ids,
    updateMap: transformAssetForServer(data),
  }
  return api
    .patch(`${getApiSignature(moduleName)}/${moduleName}/bulk/update`, payload, {
      notify: true,
    })
    .then((data) => {
      if (data.successIds && data.successIds.length) {
        successToast(
          message ||
            `${__rootT(
              data.successIds.length > 1
                ? action === 'add'
                  ? 'added_successfully_multiple'
                  : 'updated_successfully_multiple'
                : action === 'add'
                  ? 'added_successfully'
                  : 'updated_successfully',
              {
                resource: __rootTc(type || 'asset', data.successIds.length),
              }
            )}`
        )
      }
      return {
        failed: Object.keys(data.failerIds || {}).map((key) => ({
          id: parseInt(key, 10),
          message: data.failerIds[key].userMessage,
        })),
      }
    })
}

export function deleteAssetApi(moduleName, id, additionalUrlParams = {}) {
  return api.delete(`/${getApiSignature(moduleName)}/${moduleName}/${id}`, {
    params: {
      ...additionalUrlParams,
    },
    message: __rootT('archived_successfully', {
      resource: __rootTc(moduleName),
    }),
  })
}

export function bulkDeleteApi(moduleName, ids, additionalUrlParams = {}) {
  return api
    .delete(`/${getApiSignature(moduleName)}/${moduleName}/bulk/delete`, {
      data: { objectIds: ids },
      params: {
        ...additionalUrlParams,
      },
      notify: false,
    })
    .then((data) => {
      if (data.successIds && data.successIds.length) {
        successToast(
          __rootT('archived_successfully', {
            resource: __rootTc(customFieldAttributesTypePrefix(moduleName), ids.length),
          })
        )
      }
      return {
        failed: Object.keys(data.failerIds || {}).map((key) => ({
          id: parseInt(key, 10),
          message: data.failerIds[key].userMessage,
        })),
      }
    })
}

export function bulkUnarchiveApi(moduleName, ids) {
  return api
    .post(`/${getApiSignature(moduleName)}/${moduleName}/bulk/restore`, { objectIds: ids })
    .then((data) => {
      if (data.successIds && data.successIds.length) {
        successToast(
          `${__rootT(
            data.successIds.length > 1 ? 'updated_successfully_multiple' : 'updated_successfully',
            {
              resource: __rootTc(
                customFieldAttributesTypePrefix(moduleName),
                data.successIds.length
              ),
            }
          )}`
        )
      }
      return {
        failed: Object.keys(data.failerIds || {}).map((key) => ({
          id: parseInt(key, 10),
          message: data.failerIds[key].userMessage,
        })),
      }
    })
}

export function generateBarcodeApi(data, moduleName) {
  return api
    .post(`/asset/${moduleName}/barcode`, data, {
      message: __rootT('generated_successfully', {
        resource: __rootTc('barcode'),
      }),
    })
    .then((data) => {
      return data.objectList ? data.objectList || [] : []
    })
}

export function bulkPermanentDeleteApi(moduleName, ids) {
  return api
    .delete(`/${getApiSignature(moduleName)}/${moduleName}/bulk/permanentdelete`, {
      data: { objectIds: ids },
    })
    .then((data) => {
      if (data.successIds && data.successIds.length) {
        successToast(
          `${__rootT(
            data.successIds.length > 1 ? 'deleted_successfully_multiple' : 'deleted_successfully',
            {
              resource: __rootTc(
                customFieldAttributesTypePrefix(moduleName),
                data.successIds.length
              ),
            }
          )}`
        )
      }
      return {
        failed: Object.keys(data.failerIds || {}).map((key) => ({
          id: parseInt(key, 10),
          message: data.failerIds[key].userMessage,
        })),
      }
    })
}

export function markForNotificationSoftwareApi(ids) {
  return api.post(
    `/software_asset/notify`,
    { objectIds: ids },
    {
      message: __rootT('mark_for_notification_successfully', {
        resource: __rootTc('asset_software'),
      }),
    }
  )
}

export function consolidateSoftwareApi(primaryId, secondaryIds) {
  return api.post(
    `software_asset/consolidate`,
    {
      primaryId,
      secondaryIds,
    },
    {
      message: __rootTc('consolidate_successfully'),
    }
  )
}

export function changeAssociateBracodeApi(moduleName, id) {
  return api.get(`/asset/${moduleName}/${id}/associate/barcode`)
}

export function generateAssociateBarcodeApi(moduleName, ids) {
  return api
    .post(
      `asset/${moduleName}/associate/barcode`,
      {
        objectIds: ids,
      },
      {
        message: __rootT('generated_successfully', {
          resource: __rootTc('barcode'),
        }),
      }
    )
    .then((data) => {
      return {
        items: data.objectList ? (data.objectList || []).map(transformAssetForList) : [],
      }
    })
}

// property component related apis

export function getPropertyGroupApi(moduleName, id) {
  return api.get(`/${getApiSignature(moduleName)}/${id}/assetPropertyGroup`)
}

export function searchAssetPropertiesApi(moduleName, id, type) {
  return api
    .get(`/${getApiSignature(moduleName)}/${id}/assetPropertyGroup/${type}`, {
      notification: {
        error: {
          message: __rootT('error'),
        },
      },
    })
    .then((data) => {
      return {
        items: data ? ([data] || []).map(transformAssetProperties) : [],
        total: 1,
      }
    })
}

export function updatePropertyGroupApi(moduleName, { id, ...data }, message) {
  return api.patch(`/${getApiSignature(moduleName)}/assetPropertyGroup/${id}`, data, {
    message:
      message ||
      __rootT('updated_successfully', {
        resource: __mtc(data.model),
      }),
  })
}

export function getComponentsApi(moduleName, id) {
  return api.get(`/${getApiSignature(moduleName)}/${id}/discoveryComponent`)
}

export function searchAssetComponentsApi(moduleName, qualList = [], id, type, limit, offset) {
  return api
    .post(
      `/${getApiSignature(moduleName)}/${id}/discoveryComponent/${type}`,
      {
        qualDetails: buildFlatQualificationStructure(qualList),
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
        items: data.discoveryComponentRestList
          ? (data.discoveryComponentRestList || []).map(transformAssetComponent)
          : [],
        total: data.totalCount,
      }
    })
}

export function createAssetComponentApi(moduleName, assetId, data) {
  return api
    .post(
      `/${getApiSignature(moduleName)}/${assetId}/discoveryComponent`,
      transformAssetComponentForServer(data),
      {
        message: __rootT('added_successfully', {
          resource: __mtc(data.type),
        }),
      }
    )
    .then(transformAssetComponent)
}

export function getAssetComponentApi(moduleName, type, componentId, additionalUrlParams = {}) {
  return api
    .get(`/${getApiSignature(moduleName)}/discoveryComponent/${type}/${componentId}`, {
      params: {
        ...additionalUrlParams,
      },
    })
    .then(transformAssetComponent)
}

export function updateAssetComponentApi(moduleName, { id, ...data }, message) {
  return api
    .patch(
      `/${getApiSignature(moduleName)}/discoveryComponent/${id}`,
      transformAssetComponentForServer(data),
      {
        message:
          message ||
          __rootT('updated_successfully', {
            resource: __mtc(data.type),
          }),
      }
    )
    .then(transformAssetComponent)
}

export function deleteAssetComponentApi(moduleName, componentType, id) {
  return api.delete(`/${getApiSignature(moduleName)}/discoveryComponent/${componentType}/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __mtc(componentType),
    }),
  })
}

export function getMyAssetApi(moduleName = 'asset', additionalUrlParams = {}) {
  return api.post(
    `/cportal/${moduleName === 'cmdb' ? 'myci' : 'myasset'}/search/byqual`,
    {},
    {
      params: {
        ...additionalUrlParams,
      },
    }
  )
}

export function getMyAssetListApi(
  moduleName,
  model,
  qualifications,
  limit,
  offset,
  sortedColumn,
  additionalUrlParams = {}
) {
  return api
    .post(
      `/cportal/${moduleName}${model ? `/${model}` : ''}/search/byqual`,
      {
        ...(qualifications ? { qualDetails: qualifications } : {}),
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          ...(sortedColumn ? { sort_by: sortedColumn } : {}),
          ...additionalUrlParams,
        },
      }
    )
    .then((data) => {
      return {
        items: data.objectList ? (data.objectList || []).map(transformAssetForList) : [],
        total: data.totalCount,
      }
    })
}

export function getAssetCiByUserIdApi(moduleName, userId, additionalUrlParams = {}) {
  return api
    .get(`/cportal/${moduleName}/byuser/${encodePublicId(userId)}`, {
      params: {
        ...additionalUrlParams,
      },
    })
    .then((data) => {
      return {
        items: (data.objectList || []).map(
          (i) => transformAssetForList({ ...i, relationId: 'fake_id' }) // add fake relation id for combined ids
        ),
        total: data.totalCount,
      }
    })
}

export function getScanHistoryApi(moduleName, filterFactor, refId, pageSize, offset) {
  return api
    .post(
      `/${getApiSignature(moduleName)}/${refId}/assetscanaudit/search/byqual`,
      {
        qualDetails:
          filterFactor.startDate && filterFactor.endDate
            ? buildFlatQualificationStructure(
                [
                  buildRelationalQualificationStructure(
                    'createdTime',
                    'between',
                    [filterFactor.startDate, filterFactor.endDate],
                    'long',
                    'db'
                  ),
                  ...(filterFactor.discoveryMethod && filterFactor.discoveryMethod !== 'all'
                    ? [
                        buildRelationalQualificationStructure(
                          'discoveryMethod',
                          'equal',
                          filterFactor.discoveryMethod,
                          'enum',
                          'db'
                        ),
                      ]
                    : []),
                ].filter(Boolean)
              )
            : undefined,
      },
      {
        params: {
          size: pageSize || 1000,
          offset: offset || 0,
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformScanHistory),
        total: data.totalCount,
      }
    })
}

export function getChangeLogApi(filterFactor, refId, pageSize, offset) {
  return api
    .post(
      `/${refId}/changelog/search/byqual`,
      {
        qualDetails:
          filterFactor.startDate && filterFactor.endDate
            ? buildFlatQualificationStructure(
                [
                  buildRelationalQualificationStructure(
                    'createdTime',
                    'between',
                    [filterFactor.startDate, filterFactor.endDate],
                    'long',
                    'db'
                  ),
                ].filter(Boolean)
              )
            : undefined,
      },
      {
        params: {
          size: pageSize || 1000,
          offset: offset || 0,
          componentType: filterFactor.componentType,
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformChangeLog),
        total: data.totalCount,
      }
    })
}

export function getAssetChangeLogComponentDataApi(componentId, additionalUrlParams = {}) {
  return api.get(`/changelog/componentdata/${componentId}`, {
    params: {
      ...additionalUrlParams,
    },
  })
}

export function getWolHistoryApi(filterFactor, refId, pageSize, offset) {
  return api
    .post(
      `/asset/${refId}/wolhistory/search/byqual`,
      {
        qualDetails:
          filterFactor.startDate && filterFactor.endDate
            ? buildFlatQualificationStructure(
                [
                  buildRelationalQualificationStructure(
                    'createdTime',
                    'between',
                    [filterFactor.startDate, filterFactor.endDate],
                    'long',
                    'db'
                  ),
                ].filter(Boolean)
              )
            : undefined,
      },
      {
        params: {
          size: pageSize || 1000,
          offset: offset || 0,
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformWolHistory),
        total: data.totalCount,
      }
    })
}

export function searchAssetInstallationApi(id, qualifications, limit, offset, sortedColumn) {
  return api
    .post(
      `/software_asset/${id}/installation/search/byqual`,
      {
        ...(qualifications ? { qualDetails: qualifications } : {}),
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          ...(sortedColumn ? { sort_by: sortedColumn } : {}),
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
        items: data.objectList ? (data.objectList || []).map(transformAssetForList) : [],
        total: data.totalCount,
      }
    })
}

export function addSoftwareComponentApi(id, itemIds) {
  return api.post(`hardware_asset/${id}/addSoftware`, {
    objectIds: itemIds,
  })
}
export function fetchSoftwareUninstallTaskApi(id, searchCriterias, limit, offset) {
  const qualDetails = [...((searchCriterias || {}).quals || [])]
  return api
    .post(
      `/asset_software/${id}/uninstalltionTask/search/byqual`,
      {
        qualDetails: qualDetails.length ? buildFlatQualificationStructure(qualDetails) : undefined,
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
        },
        notify: false,
        message: __rootT('scan_submitted_successfully'),
      }
    )
    .then((data) => {
      return {
        items: data.objectList ? (data.objectList || []).map(transformSoftwareUninstallTask) : [],
        total: data.totalCount,
      }
    })
}

export function updateUninstallTaskApi(data) {
  return api
    .patch(
      `/asset_software/uninstalltionTask/${data.id}`,
      transformSoftwareUninstallTasForServer(data),
      {
        message: __rootT('updated_successfully', {
          resource: __rootTc('asset'),
        }),
      }
    )
    .then(transformSoftwareUninstallTask)
}

export function scanNowApi(id) {
  return api.post(
    `/hardware_asset/scannow/${id}`,
    {},
    {
      notify: false,
      message: __rootT('scan_submitted_successfully'),
    }
  )
}

export function systemActionApi(systemaction, id) {
  return api.post(
    `/hardware_asset/${systemaction}/${id}`,
    {},
    {
      notify: false,
      message: __rootT('system_action_submitted_successfully'),
    }
  )
}

export function wakeUpNowApi(id) {
  return api.get(`/asset/${id}/wakeupnow`)
}

export function searchSoftwareComponentApi(id, qualifications, limit, offset, sortedColumn) {
  return api
    .post(
      `/hardware_asset/${id}/getSoftwareAsset/search/byqual`,
      {
        ...(qualifications ? { qualDetails: qualifications } : {}),
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          ...(sortedColumn ? { sort_by: sortedColumn } : {}),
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
        items: data.objectList ? (data.objectList || []).map(transformAssetForList) : [],
        total: data.totalCount,
      }
    })
}

export function getVmDetailsApi(id, limit, offset, moduleName) {
  return api
    .get(`/${moduleName}/${id}/vmdetails`, {
      params: {
        offset: offset || 0,
        size: limit === undefined ? 1000 : limit,
      },
      notify: false,
    })
    .then((data) => {
      return {
        items: data.objectList ? (data.objectList || []).map(transformVmForDetail) : [],
        total: data.totalCount,
      }
    })
}

export function scanBarcodeApi(barcode) {
  return api
    .post(`/asset/scan/barcode`, {
      barcode,
    })
    .then((data) => ({
      item: data ? transformAssetForDetail(data) : null,
    }))
}

export function getSnmpPropertyValueApi(assetId, type) {
  return api.get(`/${assetId}/snmpPropertyValue/${type}`).then((data) => {
    return {
      items: data.objectList ? (data.objectList || []).map(transformSnmpPropertyValue) : [],
      total: data.totalCount,
    }
  })
}

export function getEoslDataApi(assetId) {
  return api
    .get(`/asset/${assetId}/eosldata`, {
      notification: {
        error: {
          message: __rootT('error'),
        },
      },
    })
    .then((data) => ({
      releaseDate: data?.releaseDate ?? 0,
      endOfActiveSupport: data?.endOfActiveSupportDate ?? 0,
      endOfLife: data?.endOfLifeDate ?? 0,
      endOfExtendedSupport: data?.endOfExtendedSupportDate ?? 0,
      longTermSupportFrom: data?.longTermSupportDate ?? 0,
      ltsSupport: data?.ltsSupport ?? false,
      longTermSupportDate: data?.longTermSupportDate ?? 0,
      extendedSupportDuration: data?.extendedSupportDuration ?? 0,
      activeSupportDuration: data?.activeSupportDuration ?? 0,
      eoslStatus: data?.eoslStatus ?? null,
      releaseId: data?.releaseId ?? null,
    }))
}

export function searchSoftwareAssetsWithoutOSApi(qualifications, limit, offset) {
  return api
    .post(
      `/asset_software/withoutOS/search/byqual`,
      {
        ...(qualifications ? { qualDetails: qualifications } : {}),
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
        items: data.objectList ? (data.objectList || []).map(transformAssetForList) : [],
        total: data.totalCount,
      }
    })
}

export function searchSoftwareAssetsSoftwareLicenseApi(qualifications, limit, offset) {
  return api
    .post(
      `/asset_software/softwarelicense/search/byqual`,
      {
        ...(qualifications ? { qualDetails: qualifications } : {}),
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
        items: data.objectList ? (data.objectList || []).map(transformAssetForList) : [],
        total: data.totalCount,
      }
    })
}
export function establishRDPSessionApi(id, data = {}) {
  return api.post(`/rdp/obtaintoken/${id}`, data).then((data) => {
    localStoreSetItem('GUAC_AUTH', JSON.stringify(data.rdpToken)) // localstorage add item
    return data
  })
}
export function getRDPRecordingApi(assetName) {
  return api.get(`/rdp/recording/${assetName}`).then((data) => {
    return (data || []).map(transformRDPRecording)
    // return {
    //   items: (data || []).map((i) =>
    //     transformRDPRecording({ ...i, id: generateId() })
    //   ),
    //   total: 1,
    // }
  })
}

export function deleteRDPRecordingApi(data) {
  return api.delete(
    `/rdp/deleterecordings`,
    {
      data: { objectIds: [data.id] },
    },
    {
      message: __rootT('deleted_successfully', {
        resource: __rootTc('rdp_recording'),
      }),
    }
  )
}

const transformRelation = (r) => ({
  id: r.relationshipId,
  resourceId: r.destinationId,
  model: r.destinationModel,
  name: r.destinationName,
  displayName: r.assetDisplayName,
  assetTypeId: r.assetType,
  assetIconName: /^\d+$/.test(r.assetIconName)
    ? buildImageUrlFromRefFileName(r.assetIconName)
    : `${(r.assetIconName || '').split(' ').join('').toLowerCase() || ''}Icon`,
  relation: r.relationshipName,
  arrowInward: r.towardsAsked,
  sourceId: r.sourceId,
  sourceModel: r.sourceModel,
  colourCode: r.colourCode,
  mainNodeModel: r.mainNodeModel,
  mainNodeId: r.mainNodeId,
})

export function getAssetRelationshipsAsTreeApi(model, id, moduleName) {
  return api
    .get(`/${moduleName}/assetrelationship/${model}/${id}`, {
      params: { treeview: true },
    })
    .then((data) => {
      const { assetLinkNodeRest, ...rest } = data
      return {
        relationData: transformRecursive(
          assetLinkNodeRest || [],
          transformRelation,
          'relationList',
          null,
          null
        ),
        sourceData: { ...rest },
      }
    })
}

export function getAssetRelationshipsApi(model, id, moduleName, params) {
  return api
    .get(`${portalPrefix()}/${moduleName}/assetrelationship/${model}/${id}`, { params })
    .then((data) => (data.assetLinkNodeRest || []).map(transformRelation))
}

// Returns only the direct relations of the given node. The relationship graph
// uses it to load one level at a time (root on mount, then one call per node
// the user expands) instead of pulling the whole tree, which is large enough on
// deep assets to lock up the browser.
// `treeview` is deliberately NOT sent: omitting it is what getAssetRelationshipsApi
// already does to get a flat list, so this cannot regress if the server keys off
// the parameter being present rather than its value.
// Unlike getAssetRelationshipsApi it keeps the response envelope, which carries
// the node's own colourCode / mainNodeId used to render the source node.
export function getAssetRelationshipsAsLevelApi(model, ids, moduleName, params) {
  const idList = Array.isArray(ids) ? ids : [ids]
  return (
    api
      // body is a FlotoIdRest — serialized as `objectIds`, the same batch-id
      // shape the restore / notify / reconcile endpoints already take
      .post(
        `${portalPrefix()}/${moduleName}/bulk/assetrelationship/${model}`,
        { objectIds: idList },
        { params }
      )
      // The response is a map keyed by the requested id; each entry is the same
      // envelope the single-node call used to return:
      //   { "3": { colourCode, mainNodeId, mainNodeModel, assetLinkNodeRest: [...] } }
      // so children are attributed per node by the server, not inferred here.
      // `relationList` on each row is null — one level per call, by design.
      .then((data) => {
        const payload = data || {}
        const relationsById = {}
        const sourceDataById = {}
        const missing = []
        idList.forEach((id) => {
          const entry = payload[id]
          if (!entry) {
            // An id the server did not answer for is NOT a node without
            // relations — reporting it as empty would mark it a leaf for good.
            missing.push(id)
            return
          }
          const { assetLinkNodeRest, ...rest } = entry
          relationsById[id] = (assetLinkNodeRest || []).map(transformRelation)
          sourceDataById[id] = { ...rest }
        })
        return { relationsById, sourceDataById, missing }
      })
  )
}

export function createAssetRelationshipApi(data, moduleName) {
  const destinationModel =
    ['technician', 'requester'].indexOf(data.destinationModel) >= 0 ? 'user' : data.destinationModel
  const d = {
    sourceId: data.sourceId,
    destinationId: data.destinationId,
    sourceModel: data.sourceModel,
    destinationModel,
    relationTypeId: data.relationId,
    inverse: data.relationshipType === 'inverse',
  }
  return api.post(`/${moduleName}/assetrelationship`, d, {
    message: __rootT('added_successfully', {
      resource: `${__rootTc(
        `${moduleName === Constants.CMDB ? 'ci' : moduleName}`
      )} ${__rootTc('relationship')}`,
    }),
  })
}

export function createAssetRelationshipBulkApi(data, moduleName) {
  const destinationModel =
    ['technician', 'requester'].indexOf(data.destinationModel) >= 0 ? 'user' : data.destinationModel
  const requestedData = []
  data.destinationId.forEach((d) => {
    const rest = {
      sourceId: data.sourceId,
      destinationId: data.destinationId,
      sourceModel: data.sourceModel,
      destinationModel,
      relationTypeId: data.relationId,
      inverse: data.relationshipType === 'inverse',
    }
    requestedData.push({
      ...rest,
      destinationId: d,
    })
  })

  return api.post(`/${moduleName}/assetrelationship/bulk`, requestedData, {
    message: __rootT('added_successfully', {
      resource: `${__rootTc(
        `${moduleName === Constants.CMDB ? 'ci' : moduleName}`
      )} ${__rootTc('relationship')}`,
    }),
  })
}

export function deleteAssetRelationshipApi(id, moduleName) {
  return api.delete(`/${moduleName}/assetrelationship/${id}`, {
    message: __rootT('removed_successfully', {
      resource: `${__rootTc(
        `${moduleName === Constants.CMDB ? 'ci' : moduleName}`
      )} ${__rootTc('relationship')}`,
    }),
  })
}

export function scanQrCodeApi(qrcode) {
  return api
    .post(
      `/asset/scanqrcode`,
      {
        assetId: qrcode,
      },
      {
        notify: false,
      }
    )
    .then((data) => ({
      item: data ? transformAssetForDetail(data) : null,
    }))
}

export function generateQrCodeApi(moduleName, ids, templateId) {
  return api
    .post(
      `${portalPrefix()}/asset/${moduleName}/associate/qrcode`,
      {
        objectIds: ids,
      },
      {
        params: {
          templateId,
        },
        notify: false,
      }
    )
    .then((data) => {
      return data
    })
    .catch((e) => {
      errorToast(((e.response || {}).data || {}).userMessage)
    })
}
// manually variance detection api
export function varianceDetectionManuallyApi(assetId) {
  return api.get(`/varinaceConfig/manualdetection/${assetId}`)
}

// summary baseline related apis

export function checkSummaryBaselineRelationExistApi(assetId) {
  return api.get(`/assetbaseline/exist/${assetId}`)
}
export function getSummaryBaselineApi(assetId) {
  return api.get(`/baseline/byasset/${assetId}`).then((data) => {
    return {
      items: [transformSummaryBaseline(data || {})],
      total: data.totalCount || 0,
    }
  })
}
export function getSummaryBaselinesApi(assetTypeId, criteria) {
  return api
    .post(`/baseline/search/byassettype`, criteria, {
      params: { assettypeId: assetTypeId },
    })
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformSummaryBaseline),
        total: data.totalCount,
      }
    })
}
export function createSummaryBaselinesApi(assetId, baselineId) {
  return api
    .get(
      `/baseline/addbaseline/${assetId}/${baselineId}`,
      {},
      {
        message: __rootT('added_successfully', {
          resource: __rootTc('baseline'),
        }),
      }
    )
    .then(transformSummaryBaseline)
}

export function updateSummaryBaselinesApi(assetId, baselineId) {
  return api
    .get(
      `/baseline/changebaseline/${assetId}/${baselineId}`,
      {},
      {
        message: __rootT('updated_successfully', {
          resource: __rootTc('baseline'),
        }),
      }
    )
    .then(transformSummaryBaseline)
}

export function deleteSummaryBaselinesApi(assetId) {
  return api.delete(`/baseline/removebaseline/${assetId}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('baseline'),
    }),
  })
}
export function getSummaryVariancesApi(assetId, qualifications, limit, offset) {
  return api
    .post(
      `/assetvariance/${assetId}`,
      {
        ...(qualifications || {}),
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
        items: data.objectList ? (data.objectList || []).map(transformSummaryVariance) : [],
        total: data.totalCount,
      }
    })
}
export function VarianceApprovalApi(varianceIds, assetId, relatedModuleName, relatedIds) {
  return api
    .post(`/varinace/approve`, {
      model: relatedModuleName,
      varianceIds: varianceIds,
      assetId: assetId,
      objectId: relatedIds,
    })
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformSummaryVariance),
        total: data.totalCount,
      }
    })
}
export function VarianceRejectApi(varianceIds, assetId, data) {
  return api
    .post(`/varinace/reject`, {
      //  model: relatedModuleName,
      varianceIds: varianceIds,
      assetId: assetId,
      // objectId: relatedIds,
      changeRest: transformTicketForServer(data),
    })
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformSummaryVariance),
        total: data.totalCount,
      }
    })
}
// history
export function getBaselineHistoryApi(qualifications, limit, offset) {
  return api
    .post(
      `/assetbaseline/search/byqual`,
      { ...(qualifications || {}) },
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
        items: data.objectList ? (data.objectList || []).map(transformBaselineHistory) : [],
        total: data.totalCount,
      }
    })
}
export function compareBaselienApi(baseline1Id, baseline2Id) {
  return api
    .get(`/baseline/compare`, {
      params: {
        baseline1: baseline1Id,
        baseline2: baseline2Id,
      },
    })
    .then((data) => {
      return {
        items: data.objectList ? (data.objectList || []).map(transformBaselineCompareInfo) : [],
        total: data.totalCount || 0,
      }
    })
}
export function getVarianceHistoryApi(assetId, filterFactor, limit, offset) {
  return api
    .post(
      `/assetvariance/${assetId}`,
      {
        qualDetails:
          filterFactor.fromValue && filterFactor.toValue
            ? buildFlatQualificationStructure(
                [
                  buildRelationalQualificationStructure(
                    'createdTime',
                    'between',
                    [filterFactor.fromValue, filterFactor.toValue],
                    'long',
                    'db'
                  ),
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
        items: data.objectList ? (data.objectList || []).map(transformVarianceHistory) : [],
        total: data.totalCount,
      }
    })
}
// cost related apis

export function getAssetDepreciationCostInfoApi(moduleName, assetId, additionalUrlParams = {}) {
  return api
    .get(`/asset/${moduleName}/${assetId}/assetcost/info`, {
      params: {
        ...additionalUrlParams,
      },
    })
    .then(transformCostInfo)
}

export function searchFinancialCostApi(moduleName, assetId, limit, offset) {
  return api
    .post(
      `/asset/${moduleName}/${assetId}/assetcost/search/byqual`,
      {},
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
        items: data.objectList ? (data.objectList || []).map(transformCost) : [],
        total: data.totalCount,
      }
    })
}

export function createFinancialCostApi(moduleName, assetId, data) {
  return api
    .post(`/asset/${moduleName}/${assetId}/assetcost`, transformCostForServer(data), {
      message: __rootT('added_successfully', {
        resource: __rootTc('cost'),
      }),
    })
    .then(transformCost)
}

export function updateFinancialCostApi(moduleName, assetId, data) {
  return api
    .patch(`/asset/${moduleName}/${assetId}/assetcost/${data.id}`, transformCostForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('cost'),
      }),
    })
    .then(transformCost)
}

export function deleteFinancialCostApi(moduleName, assetId, costId) {
  return api.delete(`/asset/${moduleName}/${assetId}/assetcost/${costId}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('cost'),
    }),
  })
}

//  depreciation related api

export function getAssetDepreciationInfoApi(moduleName, assetId, additionalUrlParams = {}) {
  return api
    .get(`/asset/${moduleName}/assetdepreciation/byid/${assetId}`, {
      params: {
        ...additionalUrlParams,
      },
      notify: false,
    })
    .then(transformDepreciation)
}

export function assetDepreciationTableApi(moduleName, assetId, additionalUrlParams = {}) {
  return api
    .post(
      `/asset/${moduleName}/${assetId}/assetdepreciation/table`,
      {},
      {
        params: {
          ...additionalUrlParams,
        },
        notification: {
          error: {
            message: __rootT('error'),
          },
        },
        notify: false,
      }
    )
    .then((data) => {
      return data.assetDepreciationScheduleResponses
        ? (data.assetDepreciationScheduleResponses || []).map(transformAssetDepreciationForList)
        : []
    })
}

export function reconcileAssetApi(moduleName, ids) {
  return api.post(
    `/asset/reconcile`,
    {
      objectIds: ids,
    },
    {
      message: __rootT('reconcile_successfully', {
        resource: __rootTc(moduleName, 2),
      }),
    }
  )
}

export function getAssetMovementAndRepairHistoryApi(
  filterFactor,
  moduleName,
  assetId,
  type,
  limit,
  offset
) {
  return api
    .post(
      `/asset/movement/${type}/${moduleName}/${assetId}`,
      {
        qualDetails:
          filterFactor.startDate && filterFactor.endDate
            ? buildFlatQualificationStructure(
                [
                  buildRelationalQualificationStructure(
                    type === 'history' ? 'movementDate' : 'createdTime',
                    'between',
                    [filterFactor.startDate, filterFactor.endDate],
                    'long',
                    'db'
                  ),
                ].filter(Boolean)
              )
            : undefined,
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          sort_by: type === 'history' ? 'movementDate' : 'createdTime',
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: data.objectList
          ? (data.objectList || []).map(transformMovementAndRepairHistory)
          : [],
        total: data.totalCount,
      }
    })
}

// Rdp History
export function getRdpHistoryApi(limit, offset, additionalParams = {}) {
  return api
    .post(
      `/rdp/sessiondetails/search/byqual`,
      {},
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          sort_by: 'startTime',
          ...additionalParams,
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: data.objectList ? (data.objectList || []).map(transformRdpHistory) : [],
        total: data.totalCount,
      }
    })
}

export function getUsedByOrLocationApi(filters, limit, offset) {
  return api
    .post(
      `${portalPrefix()}/assetFieldTransitionHistory/search/byqual`,
      {
        qualDetails:
          filters.type || filters.moduleName || filters.ids || filters.approvalStatus
            ? buildQualificationsForHistoryDrawers(filters)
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
        items: data.objectList ? (data.objectList || []).map(transformUsedByOrLocationHistory) : [],
        total: data.totalCount,
      }
    })
}

export function getHardwareAssetTypeApi(moduleName, qualifications, limit, offset) {
  return api
    .post(
      `${getApiSignature(moduleName)}/parentVmHost/search/byqual`,
      {
        ...(qualifications ? { qualDetails: qualifications } : {}),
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
        items: data.objectList ? (data.objectList || []).map(transformAssetForList) : [],
        total: data.totalCount,
      }
    })
}

export function getGeolocationHistory(assetId, filterFactor, pageSize, offset) {
  return api
    .post(
      `/asset/geohistory/${assetId}/searchbyqual`,
      {
        qualDetails:
          filterFactor.startDate && filterFactor.endDate
            ? buildFlatQualificationStructure(
                [
                  buildRelationalQualificationStructure(
                    'historyLogTime',
                    'between',
                    [filterFactor.startDate, filterFactor.endDate],
                    'long',
                    'db'
                  ),
                ].filter(Boolean)
              )
            : undefined,
      },
      {
        params: {
          size: pageSize || 1000,
          offset: offset || 0,
          sort_by: 'historyLogTime',
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformGeolocationHistory),
        total: data.totalCount,
      }
    })
}

export function getGeolocationCoordinatesApi(filter, pageSize, offset) {
  return api
    .post(
      `/asset/locateonmap`,
      {
        qualDetails: filter.ids ? buildAssetIdQualifications(filter) : undefined,
      },
      {
        params: {
          size: pageSize || 1000,
          offset: offset || 0,
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data || []).map(transformGeolocationCoordinates),
        total: data.totalCount,
      }
    })
}

export function updateGeolocationNameApi(id, locationName) {
  return api.patch(
    `/asset/geohistory/${id}`,
    { locationName },
    {
      notify: false,
    }
  )
}

export function getGeolocationNameApi(lat, lon) {
  return api
    .get(`/asset/geohistory/reverse`, {
      params: { lat, lon },
      notify: false,
    })
    .then((data) => data.displayName)
}

export function searchAssetSystemActionApi(refId, limit, offset) {
  return api
    .post(
      `/asset/asset_hardware/${refId}/systemaction/search/byqual`,
      {},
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
        items: data.objectList ? (data.objectList || []).map(transformAssetSystemAction) : [],
        total: data.totalCount,
      }
    })
}

export function getgetAssetUtilizationHistoryApi(filterFactor, assetId, limit, offset) {
  return api
    .post(
      `asset/${assetId}/assetusagedateails/search/byqual`,
      {
        qualDetails:
          filterFactor.startDate && filterFactor.endDate
            ? buildFlatQualificationStructure(
                [
                  buildRelationalQualificationStructure(
                    'updatedTime',
                    'between',
                    [filterFactor.startDate, filterFactor.endDate],
                    'long',
                    'db'
                  ),
                ].filter(Boolean)
              )
            : undefined,
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          sort_by: 'updatedTime',
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: data.objectList ? (data.objectList || []).map(transformAssetUtilizationHistory) : [],
        total: data.totalCount,
      }
    })
}

export function downloadDepreciationApi(moduleName, data) {
  return api.post(`analytics/download/${moduleName}/data`, data).then((data) => {
    showFileGenerationNotification(
      infoNotification,
      `${__rootTc('file_generation_iniated')}`,
      data,
      {
        referenceId: __rootTc('reference_id'),
        copy: __rootTc('copy'),
        copied: __rootTc('copied'),
      },
      'info-notification'
    )
  })
}

export function downloadAssetRelationApi(moduleName, data) {
  return api.post(`analytics/${portalSegment()}download/${moduleName}/data`, data).then((data) => {
    showFileGenerationNotification(
      infoNotification,
      `${__rootTc('file_generation_iniated')}`,
      data,
      {
        referenceId: __rootTc('reference_id'),
        copy: __rootTc('copy'),
        copied: __rootTc('copied'),
      },
      'info-notification'
    )
  })
}

export const getSuggestedRelationshipApi = (id, qualifications = {}) => {
  const quals = []
  if (qualifications) {
    if ('relationTypeId' in qualifications) {
      quals.push(
        buildRelationalQualificationStructure(
          'relationTypeId',
          'equal',
          qualifications.relationTypeId,
          'long',
          'db'
        )
      )
    }

    if ('relationshipType' in qualifications) {
      quals.push(
        buildRelationalQualificationStructure(
          'inverse',
          'equal',
          qualifications.relationshipType === 'inverse',
          'boolean',
          'db'
        )
      )
    }
  }
  return api
    .post(`${portalPrefix()}/suggested-relationship/get-all-relation/${id}`, {
      qualDetails: buildFlatQualificationStructure(quals),
    })
    .then((data) => {
      return (data.objectList || []).map((item) => {
        return {
          id: item.id,
          destinationTypeId: item.destinationTypeId,
          sourceTypeId: id,
          relationTypeId: item.relationTypeId,
          inverse: item.inverse,
          refId: item.refId,
        }
      })
    })
}

export const createSuggestedRelaionshipApi = (data) => {
  return api
    .post(`/suggested-relationship`, transformSuggestedRelationshipForServer(data), {
      message: __rootT('added_successfully', {
        resource: __rootTc('suggested_relationship'),
      }),
    })
    .then((data) => {
      return data
    })
}

export const updateSuggestedRelaionshipApi = (id, data) => {
  return api
    .patch(`/suggested-relationship/${id}`, transformSuggestedRelationshipForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('suggested_relationship'),
      }),
    })
    .then((data) => {
      return data
    })
}

export const deleteSuggestedRelaionshipApi = (id) => {
  return api.delete(`/suggested-relationship/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('relationship'),
    }),
  })
}

export function syncWarrantyApi(warrantySyncId, assetId) {
  return api.post(
    `/warrantysync/execute/${warrantySyncId}/${assetId}`,
    {},
    {
      message: __rootT('sync_warranty_successfully', {
        resource: __rootTc('warranty_sync'),
      }),
    }
  )
}

export function bulkSyncWarrantyApi(warrantySyncId, ids) {
  return api
    .post(`/warrantysync/execute/${warrantySyncId}`, {
      objectIds: ids,
    })
    .then((data) => {
      if (data.successIds && data.successIds.length) {
        successToast(
          __rootT('sync_warranty_successfully', {
            resource: __rootTc('warranty_sync'),
          })
        )
      }
      return {
        failed: Object.keys(data.failerIds || {}).map((key) => ({
          id: parseInt(key, 10),
          message: data.failerIds[key].userMessage,
        })),
      }
    })
}

export function updateEoslDataApi(assetId) {
  return api.get(`/asset_software/${assetId}/updateEoslData`, {})
}

export function bulkUpdateEoslDataApi(ids) {
  return api.post(`/asset_software/bulk/updateEoslData`, {
    objectIds: ids,
  })
}
