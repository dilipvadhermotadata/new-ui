import { getRootPluaralTranslator } from '@/utils/get-module-translator'
import Constants from '@/constants'

const __rootTc = getRootPluaralTranslator()

export const moduleTabsConfig = () => ({
  request: {
    name: 'request',
    tabs: [
      { name: __rootTc('technician_portal'), value: 'technician_portal' },
      { name: __rootTc('support_portal'), value: 'support_portal' },
    ],
    isModuleEnabledForUser: (userPermissions) =>
      userPermissions.includes('admin.request_management'),
    isModuleAvailable: (availableModules) => availableModules.includes(Constants.REQUEST),
    hasModel: true,
  },
  change: {
    name: 'change',
    tabs: [],
    isModuleEnabledForUser: (userPermissions) =>
      userPermissions.includes('admin.change_management'),
    isModuleAvailable: (availableModules) => availableModules.includes(Constants.CHANGE),
    hasModel: true,
  },
  problem: {
    name: 'problem',
    tabs: [],
    isModuleEnabledForUser: (userPermissions) =>
      userPermissions.includes('admin.problem_management'),
    isModuleAvailable: (availableModules) => availableModules.includes(Constants.PROBLEM),
    hasModel: true,
  },
  release: {
    name: 'release',
    tabs: [],
    isModuleEnabledForUser: (userPermissions) =>
      userPermissions.includes('admin.release_management'),
    isModuleAvailable: (availableModules) => availableModules.includes(Constants.RELEASE),
    hasModel: true,
  },
  contract: {
    name: 'contract',
    tabs: [],
    isModuleEnabledForUser: (userPermissions) =>
      userPermissions.includes('admin.contract_management'),
    isModuleAvailable: (availableModules) => availableModules.includes(Constants.CONTRACT),
    hasModel: true,
  },
  cmdb: {
    name: 'cmdb',
    tabs: [],
    isModuleEnabledForUser: (userPermissions) => userPermissions.includes('admin.cmdb_management'),
    isModuleAvailable: (availableModules) => availableModules.includes(Constants.CMDB),
    hasModel: true,
  },
  purchase: {
    name: 'purchase',
    tabs: [],
    isModuleEnabledForUser: (userPermissions) =>
      userPermissions.includes('admin.purchase_management'),
    isModuleAvailable: (availableModules) => availableModules.includes(Constants.PURCHASE),
    hasModel: true,
  },
  asset: {
    name: 'asset',
    tabs: [
      { name: __rootTc('asset_hardware'), value: Constants.ASSET_HARDWARE },
      { name: __rootTc('asset_software'), value: Constants.ASSET_SOFTWARE },
      { name: __rootTc('asset_non_it'), value: Constants.ASSET_NON_IT },
      {
        name: __rootTc('asset_consumable'),
        value: Constants.ASSET_CONSUMABLE,
      },
    ],
    isModuleEnabledForUser: (userPermissions) => userPermissions.includes('admin.asset_management'),
    isModuleAvailable: (availableModules) => availableModules.includes(Constants.ASSET),
    hasModel: true,
  },
  asset_movement: {
    name: 'asset_movement',
    tabs: [
      { name: __rootTc('send_to_repair'), value: Constants.SEND_TO_REPAIR },
      {
        name: __rootTc('return_from_repair'),
        value: Constants.RETURN_FROM_REPAIR,
      },
      {
        name: __rootTc('asset_transfer'),
        value: Constants.ASSET_TRANSFER,
      },
    ],
    isModuleEnabledForUser: (userPermissions) => userPermissions.includes('admin.asset_management'),
    isModuleAvailable: (availableModules) => availableModules.includes(Constants.ASSET),
    hasModel: false,
  },
})
