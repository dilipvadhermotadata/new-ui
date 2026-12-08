import api from '@api'
import {
  transformAdminAudit,
  transformScheduledOperationAudit,
  transformScheduledOperationAuditHistory,
  transformDownloadAuditForServer,
} from '@/data/admin-audit'
import {
  buildFlatQualificationStructure,
  buildRelationalQualificationStructure,
} from '@data/qualification'
import { errorToast } from '@motadata/ui'
import { getRootPluaralTranslator, getRootTranslator } from '@utils/get-module-translator'
import { showFileGenerationNotification } from '@utils/notification-helpers'
import { useNotifications } from '@/composables/useNotifications'

const __rootTc = getRootPluaralTranslator()
const __rootT = getRootTranslator()
const { infoNotification } = useNotifications()

export const buildQualifications = (filters) => {
  const quals = []
  if (filters.startDate && filters.endDate) {
    quals.push(
      buildRelationalQualificationStructure(
        'createdTime',
        'between',
        [filters.startDate, filters.endDate],
        'long',
        'db'
      )
    )
  }
  if (filters.moduleName) {
    quals.push(
      buildRelationalQualificationStructure('refModel', 'equal', filters.moduleName, 'enum', 'db')
    )
  }
  if (filters.ipAddress) {
    quals.push(
      buildRelationalQualificationStructure('ipAddress', 'equal', filters.ipAddress, 'string', 'db')
    )
  }
  if (filters.technicianIds) {
    quals.push(
      buildRelationalQualificationStructure(
        'technicianIds',
        'in',
        filters.technicianIds,
        'long',
        'db'
      )
    )
  }
  if (filters.event) {
    quals.push(buildRelationalQualificationStructure('event', 'equal', filters.event, 'enum', 'db'))
  }
  if (quals.length) {
    return {
      qualDetails: buildFlatQualificationStructure(quals),
    }
  }
  return {}
}

export function getAdminAuditApi(filterFactor, pageSize, offset) {
  return api
    .post(`/configurationactivity`, filterFactor, {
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

export function getEmailAuditApi(filterFactor, pageSize, offset) {
  return api
    .post(`/emailconfigurationactivity`, filterFactor, {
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

export function getOperationActivityApi(moduleName, filterFactor, pageSize, offset) {
  return api
    .post(`/${moduleName}/operationalactivity`, filterFactor, {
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
    .catch((e) => {
      return {
        items: [],
        total: 0,
      }
    })
}

export function getTenantAuditApi(filterFactor, pageSize, offset) {
  return api
    .post(`/tenantactivity`, filterFactor, {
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

export function getScheduledOperationAuditListApi(filterFactor, pageSize, offset) {
  return api
    .post(`/scheduledoperationactivity`, filterFactor, {
      params: {
        size: pageSize || 1000,
        offset: offset || 0,
      },
    })
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformScheduledOperationAudit),
        total: data.totalCount,
      }
    })
}

export function getScheduledOperationAuditHistoryApi(
  id,
  additionalUrlParams = {},
  pageSize,
  offset
) {
  return api
    .get(`/scheduledoperationactivity/${id}/records`, {
      params: {
        size: pageSize === undefined ? 1000 : pageSize,
        offset: offset || 0,
        ...additionalUrlParams,
        sort_by: '-id',
      },
    })
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformScheduledOperationAuditHistory),
        total: data.totalCount,
      }
    })
}

export function getPiiAuditApi(filterFactor, pageSize, offset) {
  return api
    .post(`/piiaudit/searchbyqual`, filterFactor, {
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

export function downloadAuditApi(data) {
  return api
    .post(
      `/analytics/export/${data.model}/adminaudit?exporttype=${data.exportFormat}`,
      transformDownloadAuditForServer(data.dataFilter || {})
    )
    .then((data) => {
      showFileGenerationNotification(
        infoNotification,
        `${__rootT('file_generation_iniated')}`,
        data,
        {
          referenceId: __rootTc('reference_id'),
          copy: __rootTc('copy'),
          copied: __rootTc('copied'),
        },
        'info-notification'
      )
    })
    .catch((error) => {
      if ((error.response || {}).status === 429) {
        errorToast(__rootTc('too_many_download_process_requests'))
      }
      if ((error.response || {}).status === 500) {
        const reader = new Response(error.response.data).text()
        reader.then((d) => {
          const message = JSON.parse(d).userMessage
          errorToast(message)
        })
      }
    })
}
