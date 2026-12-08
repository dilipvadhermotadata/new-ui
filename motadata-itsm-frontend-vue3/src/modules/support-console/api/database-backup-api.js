import api from '@api'
import {
  getRootTranslator,
  getRootPluaralTranslator,
  getModuleTranslator,
} from '@utils/get-module-translator'
import { transformFlotoSchedule, tranformFlotoScheduleForServer } from '@data/report'
import { errorNotification, successNotification } from '@motadata/ui'
import { transformDatabaseBackup } from '@data/database-backup'
import moduleConfig from '../config'
const __mtc = getModuleTranslator(moduleConfig.translationKey)

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

export function transformDatabaseBackupConfig(config) {
  return {
    enabled: !config.disabled,
    dbBackupLocation: config.dbBackupLocation,
    localdbbackupFolderPath: config.localdbbackupFolderPath,
    ...(config.ftpConfiguration
      ? {
          ...(config.ftpConfiguration.host ? { host: config.ftpConfiguration.host } : {}),
          ...(config.ftpConfiguration.username
            ? { username: config.ftpConfiguration.username }
            : {}),
          ...(config.ftpConfiguration.password
            ? { password: config.ftpConfiguration.password }
            : {}),
          ...(config.ftpConfiguration.backupFoldetPath
            ? { backupFoldetPath: config.ftpConfiguration.backupFoldetPath }
            : {}),
          ...(config.ftpConfiguration.port != null ? { port: config.ftpConfiguration.port } : {}),
        }
      : {}),
    backupEntriesRetainCount: config.backupEntriesRetainCount,
  }
}
export function transformDatabaseBackupConfigForServer(config) {
  return {
    disabled: !config.enabled,
    dbBackupLocation: config.dbBackupLocation,
    localdbbackupFolderPath: config.localdbbackupFolderPath,
    ftpConfiguration: {
      host: config.host,
      port: config.port === '' || config.port == null ? null : Number(config.port),
      username: config.username,
      password: config.password,
      backupFoldetPath: config.backupFoldetPath,
    },
    backupEntriesRetainCount: config.backupEntriesRetainCount,
  }
}

export function getDatabaseBackupApi() {
  return api.get(`/dbbackupconfig/get`).then((data) => {
    return {
      items: (data.dbBackupEntry || []).map(transformDatabaseBackup) || [],
      total: data.totalCount,
      configData: {
        ...transformDatabaseBackupConfig(data),
        ...(data.flotoSchedule
          ? transformFlotoSchedule({ flotoSchedule: data.flotoSchedule })
          : {}),
      },
    }
  })
}
export function backupNowApi() {
  return api.post('/dbbackupconfig/backup').then((data) => {
    return {
      items: (data.objectList || []).map(transformDatabaseBackup) || [],
      total: data.totalCount,
    }
  })
}

export function checkPathAccessApi(data) {
  return api
    .post('/dbbackupconfig/checkaccess', data, { notify: false })
    .then((response) => {
      successNotification({
        message: response.userMessage,
      })
    })
    .catch((e) => {
      const errorMessage = ((e.response || {}).data || {}).userMessage
      errorNotification({
        message: __rootT('failed'),
        description: errorMessage,
      })
    })
}
export function updateDatabaseBackupScheduleApi(data, message, scheduleOnly = false) {
  return api
    .patch(
      `/dbbackupconfig`,
      {
        flotoSchedule: data.schedule ? tranformFlotoScheduleForServer(data.schedule) : null,
        disabled: !data.enabled,
        ...(scheduleOnly ? {} : transformDatabaseBackupConfigForServer(data)),
      },
      {
        message:
          message ||
          __rootT('updated_successfully', {
            resource: ` ${__mtc('database_backup_settings')}`,
          }),
      }
    )
    .then(transformDatabaseBackup)
}

export function deleteDatabaseBackupApi(fileName) {
  return api.get(`/dbbackupconfig/removebackupentry`, {
    params: {
      dbbackupfileName: fileName,
    },
    message: __rootT('deleted_successfully', {
      resource: __rootTc('database_backup'),
    }),
  })
}
