import constants from '@/constants'
import { useInitTicketModule } from '@/modules/ticket/composables/useInitTicketModule'
import { useInitAssetModule } from '@/modules/asset/composables/useInitAssetModule'
import { useInitCmdbModule } from '@/modules/cmdb/composables/useInitCmdbModule'
import { useInitPurchaseModule } from '@/modules/purchase/composables/useInitPurchaseModule'
import { useInitProjectModule } from '@/modules/project/composables/useInitProjectModule'
import { useInitTaskModule } from '@/modules/my-tasks/composables/useInitTaskModule'
import { useInitContractModule } from '@/modules/contracts/composables/useInitContractModule'

export function useInitKpiWidgetModule() {
  const initTicketModule = useInitTicketModule()
  const initAssetModule = useInitAssetModule()
  const initCmdbModule = useInitCmdbModule()
  const initPurchaseModule = useInitPurchaseModule()
  const initProjectModule = useInitProjectModule()
  const initTaskModule = useInitTaskModule()
  const initContractModule = useInitContractModule()

  return async function initKpiWidgetModule(moduleName) {
    if (!moduleName) return

    // Ticket modules (REQUEST, PROBLEM, CHANGE, RELEASE)
    if (
      [constants.REQUEST, constants.PROBLEM, constants.CHANGE, constants.RELEASE].indexOf(
        moduleName
      ) >= 0
    ) {
      await initTicketModule(moduleName, false)
      return
    }

    // SERVICE_CATALOG uses REQUEST init
    if (moduleName === constants.SERVICE_CATALOG) {
      await initTicketModule(constants.REQUEST, false)
      return
    }

    // Asset modules
    if (
      [
        constants.ASSET,
        constants.ASSET_HARDWARE,
        constants.ASSET_SOFTWARE,
        constants.ASSET_NON_IT,
        constants.ASSET_CONSUMABLE,
      ].indexOf(moduleName) >= 0
    ) {
      await initAssetModule(moduleName, false)
      return
    }

    // CMDB module
    if (moduleName === constants.CMDB) {
      await initCmdbModule(false)
      return
    }

    // Project module
    if (moduleName === constants.PROJECT) {
      await initProjectModule()
      return
    }

    // Task module
    if (moduleName === constants.TASK) {
      await initTaskModule(moduleName, false)
      return
    }

    // Purchase module
    if (moduleName === constants.PURCHASE) {
      await initPurchaseModule(moduleName, false)
      return
    }

    // Contract module
    if (moduleName === constants.CONTRACT) {
      await initContractModule(moduleName)
      return
    }
  }
}
