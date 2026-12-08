import api from '@api'
import { getRootPluaralTranslator, getRootTranslator } from '@utils/get-module-translator'
import {
  transformRedHatPatch,
  transformRedhatRepos,
  transformRedHatPatchForServer,
} from '@data/red-hat-patch'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

export function getServerSettingsApi() {
  return api.get('/redhat/satelliteconfig').then(transformRedHatPatch)
}

export function updateServerSettingsApi(data) {
  return api
    .patch(`/redhat/satelliteconfig`, transformRedHatPatchForServer(data), {
      message: __rootT('updated_successfully', {
        resource: `${__rootTc('server_settings')}`,
      }),
    })
    .then(transformRedHatPatch)
}

export function getRedhatReposApi(limit, offset) {
  return api
    .post(
      `/redhatrepos/search/byqual`,
      {},
      {
        params: {
          offset: offset || 0,
          size: limit || 1000,
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformRedhatRepos) || [],
        total: data.totalCount,
      }
    })
}

export function fetchNowApi() {
  return api.get(`/fetch/repoData`, {
    message: __rootT('submitted_successfully', {
      resource: `${__rootTc('repo_sync_request')}`,
    }),
  })
}
