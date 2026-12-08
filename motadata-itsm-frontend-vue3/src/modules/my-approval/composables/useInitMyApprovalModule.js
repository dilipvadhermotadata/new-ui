import constants from '@/constants'
import { useAuthComputed } from '@state/auth/helpers'
import { useInitTicketModule } from '@/modules/ticket/composables/useInitTicketModule'
import { useInitAssetModule } from '@/modules/asset/composables/useInitAssetModule'
import { useInitCmdbModule } from '@/modules/cmdb/composables/useInitCmdbModule'
import { useInitPurchaseModule } from '@/modules/purchase/composables/useInitPurchaseModule'
import { useInitAssetManagement } from '@/modules/asset-management/composables/useInitAssetManagement'

export function useInitMyApprovalModule() {
  const initTicketModule = useInitTicketModule()
  const initAssetModule = useInitAssetModule()
  const initCmdbModule = useInitCmdbModule()
  const initAssetManagement = useInitAssetManagement()
  const initPurchaseModule = useInitPurchaseModule()

  const { isPortalLogin } = useAuthComputed()

  return async function initMyApprovalModule(moduleName) {
    if (
      [constants.REQUEST, constants.PROBLEM, constants.CHANGE, constants.RELEASE].indexOf(
        moduleName
      ) >= 0
    ) {
      // Portal: the layout already loads asset/CI types, and /cportal/asset/category is gated on the
      // requester's asset/CI access — calling it without access 404'd the approval page (Bug 51015).
      await initTicketModule(moduleName, false, { skipAssetLookups: isPortalLogin.value })
    }

    if (
      [
        constants.ASSET,
        constants.ASSET_HARDWARE,
        constants.ASSET_NON_IT,
        constants.ASSET_CONSUMABLE,
        constants.ASSET_FIELD_TRANSITION_HISTORY,
        constants.CI_FIELD_TRANSITION_HISTORY,
        constants.CMDB,
      ].indexOf(moduleName) >= 0
    ) {
      // The portal asset form is gated by My Assets / My CIs and the approval page doesn't need it.
      const skipForm = isPortalLogin.value
      await initAssetModule(moduleName, false, { skipForm })
      await initCmdbModule(false, { skipForm })
    }

    if (moduleName === constants.ASSET_MOVEMENT) {
      // Fetch asset_movement form so custom fields render on the approval page
      // without requiring the user to first visit the Asset Movement Details page.
      await initAssetManagement()
    }

    if ([constants.PURCHASE].indexOf(moduleName) >= 0) {
      await initPurchaseModule(moduleName, false)
    }
  }
}
