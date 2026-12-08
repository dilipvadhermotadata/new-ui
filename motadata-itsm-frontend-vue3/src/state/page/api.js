import api from '@api'
import Constants from '@constants'
import { transformSearch, transformSearchForServer } from '@data/search'
import { getRootTranslator } from '@utils/get-module-translator'
const __t = getRootTranslator()

const getApiModuleName = (moduleName) =>
  [Constants.PATCH_COMPUTERS, Constants.PACKAGES_COMPUTERS].includes(moduleName)
    ? Constants.VULN_ENDPOINT_SCOPE
    : moduleName

export const transformModuleName = (moduleName) => {
  // These are UI route/config names; endpoints are all persisted under the `agent` entity.
  if (
    [
      Constants.PATCH_COMPUTERS,
      Constants.PACKAGES_COMPUTERS,
      Constants.VULN_ENDPOINT_SCOPE,
    ].indexOf(moduleName) >= 0
  ) {
    return Constants.AGENT
  }
  if ([Constants.TECHNICIAN, Constants.REQUESTER].indexOf(moduleName) >= 0) {
    return Constants.USER
  }
  if (
    [Constants.PATCH_REMOTE_DEPLOYMENT, Constants.PACKAGES_REMOTE_DEPLOYMENT].indexOf(moduleName) >=
    0
  ) {
    return Constants.REMOTE_DEPLOYMENT
  }
  if (moduleName === Constants.CVE) {
    return Constants.CVE_VIEW
  }
  return moduleName
}

export function saveSearchApi(moduleName, search) {
  const apiModuleName = getApiModuleName(moduleName)
  return api
    .post(
      `${apiModuleName}/qual`,
      transformSearchForServer(transformModuleName(moduleName), search),
      {
        message: __t('saved_successfully', { resource: __t('search') }),
      }
    )
    .then((data) => transformSearch(transformModuleName(moduleName), data))
}

export function updateSearchApi(moduleName, search) {
  const apiModuleName = getApiModuleName(moduleName)
  return api
    .patch(
      `${apiModuleName}/qual/${search.id}`,
      transformSearchForServer(transformModuleName(moduleName), search),
      {
        message: __t('updated_successfully', { resource: __t('search') }),
      }
    )
    .then((data) => transformSearch(transformModuleName(moduleName), data))
}

export function getSavedSearchApi(moduleName, limit, offset, params = {}) {
  const apiModuleName = getApiModuleName(moduleName)
  return api
    .post(
      `${apiModuleName}/qual/search/byqual`,
      {},
      {
        notify: false,
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          ...params,
        },
      }
    )
    .then((data) =>
      (data.objectList || []).map((s) => transformSearch(transformModuleName(moduleName), s))
    )
}

export function removeSearchApi(moduleName, id) {
  const apiModuleName = getApiModuleName(moduleName)
  return api.delete(`${apiModuleName}/qual/${id}`, {
    message: __t('removed_successfully', { resource: __t('search') }),
  })
}
