import api from '@api'
import { errorNotification, successNotification } from '@motadata/ui'
import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'
import {
  transformPluginRegister,
  transformPluginRegisterForServer,
  transformAvailablePlugins,
} from '@data/plugin-server'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

export function getPluginRegistersApi(filter, limit, offset) {
  return api
    .post(
      `/plugin/register/search/byqual`,
      {},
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
        items: (data.objectList || []).map(transformPluginRegister),
        total: data.totalCount,
      }
    })
}

export function createPluginRegisterApi(data) {
  return api
    .post(`/plugin/register`, transformPluginRegisterForServer(data), {
      message: __rootT('added_successfully', {
        resource: __rootTc('plugin_server'),
      }),
    })
    .then(transformPluginRegister)
}

export function updatePluginRegisterApi(data) {
  return api
    .patch(`/plugin/register/${data.id}`, transformPluginRegisterForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('plugin_server'),
      }),
    })
    .then(transformPluginRegister)
}

export function deletePluginRegisterApi(id) {
  return api.delete(`/plugin/register/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('plugin_server'),
    }),
  })
}

export function getPluginsApi() {
  return api.get(`/plugin/availableplugins`).then((data) => {
    return {
      items: (data.pluginInfoSet || []).map(transformAvailablePlugins),
    }
  })
}

export function testPluginConfigurationApi(identifier) {
  return api
    .post(
      `/plugin/test`,
      {},
      {
        params: {
          identifier,
        },
        notify: false,
      }
    )
    .then((response) => {
      if (response.success) {
        return Promise.resolve(
          successNotification({
            message: __rootTc('configuration_tested_success'),
          })
        )
      } else {
        return Promise.resolve(
          errorNotification({
            message: response.message,
          })
        )
      }
    })
}

export function getPluginConfigurationApi(identifier) {
  return api.get(`/plugin/config`, {
    params: {
      identifier,
    },
  })
}
