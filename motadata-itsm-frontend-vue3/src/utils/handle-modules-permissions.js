import { getRootPluaralTranslator } from '@utils/get-module-translator'
import Constants from '@constants'
import { useLicenseComputed } from '@state/license/helpers'
const __tc = getRootPluaralTranslator()

export const getModuleOptions = (moduleInOption = [], showAssetUpdateModule = false) => {
  const { availableModules } = useLicenseComputed()

  const moduleOptions = [
    ...(moduleInOption.indexOf(Constants.REQUEST) >= 0 &&
    availableModules.value.indexOf(Constants.REQUEST) >= 0
      ? [
          {
            text: __tc('request'),
            value: Constants.REQUEST,
            key: Constants.REQUEST,
          },
        ]
      : []),
    ...(moduleInOption.indexOf(Constants.SERVICE_CATALOG) >= 0 &&
    availableModules.value.indexOf(Constants.SERVICE_CATALOG) >= 0
      ? [
          {
            text: __tc('service_catalog'),
            value: Constants.SERVICE_CATALOG,
            key: Constants.SERVICE_CATALOG,
          },
        ]
      : []),
    ...(moduleInOption.indexOf(Constants.PROBLEM) >= 0 &&
    availableModules.value.indexOf(Constants.PROBLEM) >= 0
      ? [
          {
            text: __tc('problem'),
            value: Constants.PROBLEM,
            key: Constants.PROBLEM,
          },
        ]
      : []),
    ...(moduleInOption.indexOf(Constants.CHANGE) >= 0 &&
    availableModules.value.indexOf(Constants.CHANGE) >= 0
      ? [
          {
            text: __tc('change'),
            value: Constants.CHANGE,
            key: Constants.CHANGE,
          },
        ]
      : []),
    ...(moduleInOption.indexOf(Constants.RELEASE) >= 0 &&
    availableModules.value.indexOf(Constants.RELEASE) >= 0
      ? [
          {
            text: __tc('release'),
            value: Constants.RELEASE,
            key: Constants.RELEASE,
          },
        ]
      : []),
    ...(moduleInOption.indexOf(Constants.ASSET) >= 0 &&
    availableModules.value.indexOf(Constants.ASSET) >= 0
      ? [
          {
            text: __tc('asset'),
            value: Constants.ASSET,
            key: Constants.ASSET,
          },
          ...(showAssetUpdateModule
            ? [
                {
                  text: __tc('asset_update'),
                  value: Constants.ASSET_UPDATE,
                  key: Constants.ASSET_UPDATE,
                },
              ]
            : []),
        ]
      : []),
    ...(moduleInOption.indexOf(Constants.ASSET_HARDWARE) >= 0 &&
    availableModules.value.indexOf(Constants.ASSET) >= 0
      ? [
          {
            text: __tc('asset_hardware'),
            value: Constants.ASSET_HARDWARE,
            key: Constants.ASSET_HARDWARE,
          },
        ]
      : []),
    ...(moduleInOption.indexOf(Constants.ASSET_SOFTWARE) >= 0 &&
    availableModules.value.indexOf(Constants.ASSET) >= 0
      ? [
          {
            text: __tc('asset_software'),
            value: Constants.ASSET_SOFTWARE,
            key: Constants.ASSET_SOFTWARE,
          },
        ]
      : []),
    ...(moduleInOption.indexOf(Constants.ASSET_NON_IT) >= 0 &&
    availableModules.value.indexOf(Constants.ASSET) >= 0
      ? [
          {
            text: __tc('asset_non_it'),
            value: Constants.ASSET_NON_IT,
            key: Constants.ASSET_NON_IT,
          },
        ]
      : []),
    ...(moduleInOption.indexOf(Constants.ASSET_CONSUMABLE) >= 0 &&
    availableModules.value.indexOf(Constants.ASSET) >= 0
      ? [
          {
            text: __tc('asset_consumable'),
            value: Constants.ASSET_CONSUMABLE,
            key: Constants.ASSET_CONSUMABLE,
          },
        ]
      : []),
    ...(moduleInOption.indexOf(Constants.CMDB) >= 0 &&
    availableModules.value.indexOf(Constants.CMDB) >= 0
      ? [
          {
            text: __tc('cmdb'),
            value: Constants.CMDB,
            key: Constants.CMDB,
          },
        ]
      : []),
    ...(moduleInOption.indexOf(Constants.ASSET_MOVEMENT) >= 0 &&
    availableModules.value.indexOf(Constants.ASSET) >= 0
      ? [
          {
            text: `${__tc('asset_movement')}`,
            value: Constants.ASSET_MOVEMENT,
            key: Constants.ASSET_MOVEMENT,
          },
        ]
      : []),
    ...(moduleInOption.indexOf(Constants.CONTRACT) >= 0 &&
    availableModules.value.indexOf(Constants.CONTRACT) >= 0
      ? [
          {
            text: __tc('contract'),
            value: Constants.CONTRACT,
            key: Constants.CONTRACT,
          },
        ]
      : []),
    ...(moduleInOption.indexOf(Constants.PURCHASE) >= 0 &&
    availableModules.value.indexOf(Constants.PURCHASE) >= 0
      ? [
          {
            text: __tc('purchase'),
            value: Constants.PURCHASE,
            key: Constants.PURCHASE,
          },
        ]
      : []),
    ...(moduleInOption.indexOf(Constants.PATCH) >= 0 &&
    availableModules.value.indexOf(Constants.PATCH) >= 0
      ? [
          {
            text: __tc('patch'),
            value: Constants.PATCH,
            key: Constants.PATCH,
          },
        ]
      : []),
    ...(moduleInOption.indexOf(Constants.DEPLOYMENT) >= 0 &&
    availableModules.value.indexOf(Constants.DEPLOYMENT) >= 0
      ? [
          {
            text: __tc('deployment'),
            value: Constants.REMOTE_DEPLOYMENT,
            key: Constants.REMOTE_DEPLOYMENT,
          },
        ]
      : []),
    ...(moduleInOption.indexOf(Constants.KNOWLEDGE) >= 0
      ? [
          {
            text: __tc('knowledge'),
            value: Constants.KNOWLEDGE,
            key: Constants.KNOWLEDGE,
          },
        ]
      : []),
    ...(moduleInOption.indexOf(Constants.TASK) >= 0 &&
    availableModules.value.indexOf(Constants.TASK) >= 0
      ? [
          {
            text: __tc('task'),
            value: Constants.TASK,
            key: Constants.TASK,
          },
        ]
      : []),
    ...(moduleInOption.indexOf(Constants.SOFTWARE_LICENSE) >= 0 &&
    availableModules.value.indexOf(Constants.ASSET) >= 0
      ? [
          {
            text: __tc('software_license'),
            value: Constants.SOFTWARE_LICENSE,
            key: Constants.SOFTWARE_LICENSE,
          },
        ]
      : []),
    ...(moduleInOption.indexOf(Constants.AGENT) >= 0 &&
    (availableModules.value.indexOf(Constants.ASSET) >= 0 ||
      availableModules.value.indexOf(Constants.CMDB) >= 0 ||
      availableModules.value.indexOf(Constants.DEPLOYMENT) >= 0)
      ? [
          {
            text: __tc('agent'),
            value: Constants.AGENT,
            key: Constants.AGENT,
          },
        ]
      : []),
    ...(moduleInOption.indexOf(Constants.USER) >= 0
      ? [
          {
            text: __tc('user'),
            value: Constants.USER,
            key: Constants.USER,
          },
        ]
      : []),
    ...(moduleInOption.indexOf(Constants.USER_LEAVE) >= 0
      ? [
          {
            text: __tc('user_leave'),
            value: Constants.USER_LEAVE,
            key: Constants.USER_LEAVE,
          },
        ]
      : []),
    ...(moduleInOption.indexOf(Constants.PROJECT) >= 0 &&
    availableModules.value.indexOf(Constants.PROJECT) >= 0
      ? [
          {
            text: __tc('project'),
            value: Constants.PROJECT,
            key: Constants.PROJECT,
          },
        ]
      : []),
    ...(moduleInOption.indexOf(Constants.ADMIN) >= 0
      ? [
          {
            text: __tc('admin'),
            value: Constants.ADMIN,
            key: Constants.ADMIN,
          },
        ]
      : []),
  ]

  return moduleOptions
}
