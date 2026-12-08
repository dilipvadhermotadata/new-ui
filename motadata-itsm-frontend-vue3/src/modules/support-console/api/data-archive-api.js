import api from '@api'

import { getRootPluaralTranslator, getRootTranslator } from '@utils/get-module-translator'
import {
  transformDataArchive,
  transformDataArchiveForServer,
  transformDataPurge,
  transformDataPurgeForServer,
  transformNetworkTroubleshooting,
  transformNetworkTroubleshootingForServer,
} from '@data/data-archive'
import {
  transformAssetChangeLogArchive,
  transformAssetChangeLogArchiveForServer,
} from '@data/asset-change-log-archive'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()
// support portal configuration
// const __mtcp = getModulePluaralTranslator(moduleConfig.translationKey)
// request-archive
export function getAutoArchiveApi(moduleName) {
  return api.get(`${moduleName}/autoarchive`).then(transformDataArchive)
}

export function updateAutoArchiveApi(data) {
  return api
    .patch(`/autoarchive/${data.id}`, transformDataArchiveForServer(data), {
      message: __rootT('updated_successfully', {
        resource: `${__rootTc('model_archive', { model: __rootTc(data.model) })}`,
      }),
    })
    .then(transformDataArchive)
}

// request-purge
export function getAutoPurgeApi(moduleName) {
  return api.get(`${moduleName}/autopurge`).then(transformDataPurge)
}

export function updateAutoPurgeApi(data) {
  return api
    .patch(`/autopurge/${data.id}`, transformDataPurgeForServer(data), {
      message: __rootT('updated_successfully', {
        resource: `${__rootTc('model_purge', { model: __rootTc(data.model) })}`,
      }),
    })
    .then(transformDataPurge)
}

export function networkTroubleshootingApi(data) {
  return api
    .post('/network/troubleshooting', transformNetworkTroubleshootingForServer(data), {
      message: __rootT('executed_successfully', {
        resource: `${__rootTc('network_diagnosis')}`,
      }),
    })
    .then(transformNetworkTroubleshooting)
}

export function getAssetChangeLogArchiveApi() {
  return api.get(`/changelog/autoarchive`).then(transformAssetChangeLogArchive)
}

export function updateAssetChangeLogArchiveApi(data) {
  return api
    .patch('/changelog/autoarchive', transformAssetChangeLogArchiveForServer(data), {
      message: __rootT('updated_successfully', {
        resource: `${__rootTc('change_log_archive')}`,
      }),
    })
    .then(transformAssetChangeLogArchive)
}
