import Constants from '@/constants'
import { getRootPluaralTranslator } from '@/utils/get-module-translator'
const __rootTc = getRootPluaralTranslator()

// `license` lists the license keys that unlock the module (any one is enough), mirroring the
// backend's license-to-module mapping. `icon` is the module's navbar icon.
export const accessScopeModules = [
  { value: Constants.REQUEST, license: Constants.REQUEST, icon: 'ticket-alt' },
  { value: Constants.PROBLEM, license: Constants.PROBLEM, icon: 'problem' },
  { value: Constants.CHANGE, license: Constants.CHANGE, icon: 'change' },
  { value: Constants.RELEASE, license: Constants.RELEASE, icon: 'box-full' },
  { value: Constants.TASK, license: Constants.TASK, icon: 'tasks' },
  { value: Constants.PROJECT, license: Constants.PROJECT, icon: 'project-diagram' },
  { value: Constants.ASSET_HARDWARE, license: Constants.ASSET, icon: 'hardware-asset' },
  { value: Constants.ASSET_SOFTWARE, license: Constants.ASSET, icon: 'software-asset' },
  { value: Constants.ASSET_NON_IT, license: Constants.ASSET, icon: 'non-it-asset' },
  { value: Constants.ASSET_CONSUMABLE, license: Constants.ASSET, icon: 'consumable-asset' },
  { value: Constants.CMDB, license: Constants.CMDB, icon: 'ci' },
  { value: Constants.CONTRACT, license: Constants.CONTRACT, icon: 'handshake' },
  { value: Constants.PURCHASE, license: Constants.PURCHASE, icon: 'shopping-cart' },
  { value: Constants.SOFTWARE_LICENSE, license: Constants.ASSET, icon: 'software-license' },
]

// The parents a Task entry may name: the server's GlobalAccessScope.TASK_PARENT_MODULES, less
// Service Catalog.
export const taskSourceModules = [
  Constants.REQUEST,
  Constants.PROBLEM,
  Constants.CHANGE,
  Constants.RELEASE,
  Constants.PROJECT,
  Constants.ASSET_HARDWARE,
  Constants.ASSET_NON_IT,
  Constants.ASSET_CONSUMABLE,
  Constants.CMDB,
]

export const getLicensedScopeModules = (licensedModules = []) =>
  accessScopeModules
    .filter((m) => [].concat(m.license).some((key) => licensedModules.includes(key)))
    .map((m) => ({ key: m.value, value: m.value, text: __rootTc(m.value), icon: m.icon }))
