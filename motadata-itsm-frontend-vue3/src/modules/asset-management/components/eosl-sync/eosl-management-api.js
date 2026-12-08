import DownloadFailedNotification from '@/components/downloads/download-failed-notification.vue'
import { transformDownloadAuditForServer } from '@/data/admin-audit'
import api from '@/api'
import { transformPatchAudit } from '@/data/patch-management'
import { getRootTranslator, getRootPluaralTranslator } from '@/utils/get-module-translator'
import { errorToast, successNotification } from '@ui'
import dayjs from 'dayjs'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

function transformEoslSyncSetting(setting) {
  return {
    enableSchedule: setting.enableSchedule,
    notifyTechnicianIds: setting.notifyTechnicianIds,
    recurringStartHour: setting.flotoSchedule ? setting.flotoSchedule.recurringStartHour : 0,
    lastSyncDate: setting.lastSyncDate,
    proxyConfigId: setting.proxyConfigId,
  }
}

function transformEoslSyncSettingForServer(setting) {
  return {
    enableSchedule: setting.enableSchedule,
    notifyTechnicianIds: setting.notifyTechnicianIds,
    ...('recurringStartHour' in setting
      ? {
          flotoSchedule: {
            type: 'FlotoDailyScheduleRest',
            recurringStartHour: setting.recurringStartHour,
            startAt: dayjs().valueOf(),
          },
        }
      : {}),
    proxyConfigId: setting.proxyConfigId,
  }
}

export function getEoslSyncAuditApi(filterFactor, pageSize, offset) {
  return api
    .post(`/configurationactivity`, filterFactor, {
      params: {
        size: pageSize || 1000,
        offset: offset || 0,
      },
    })
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformPatchAudit),
        total: data.totalCount,
      }
    })
}

export function getProcessStatusApi() {
  return api.get('/eoslsyncsetting/isrunning')
}

export function getEoslSyncSettingApi() {
  return api.get(`/eoslsyncsetting`).then(transformEoslSyncSetting)
}

export function updateEoslSyncSettingApi(data) {
  return api
    .patch(`/eoslsyncsetting`, transformEoslSyncSettingForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('eosl_storage_config'),
      }),
    })
    .then(transformEoslSyncSetting)
}

export function updateEoslSyncSettingManuallApi() {
  return api.post('/eoslsyncsetting/manualupdate', {})
}

export function downloadAuditApi(data) {
  return api
    .post(
      `/analytics/export/${data.model}/adminaudit?exporttype=${data.exportFormat}`,
      transformDownloadAuditForServer(data.dataFilter || {})
    )
    .then((data) => {
      successNotification({
        message: `${__rootT('file_generation_iniated')}`,
        key: data,
        duration: 5,
        description: (h) =>
          h(DownloadFailedNotification, {
            props: {
              copyText: __rootTc('click_to_copy'),
              copiedText: __rootTc('copied'),
              title: __rootTc('reference_id'),
              copy: __rootTc('copy'),
              trackingId: data,
            },
          }),
      })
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
