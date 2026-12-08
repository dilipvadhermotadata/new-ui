// AIDEV-NOTE: Unified fetch router for item-selection-list components
// Routes moduleName to the correct search API and preserves each API's signature

import { searchTicketsApi } from '@/modules/ticket/ticket-api'
import { searchAssetsApi } from '@/modules/asset/asset-api'
import { searchContractsApi } from '@/modules/contracts/contracts-api'
import { searchPurchasesApi } from '@/modules/purchase/purchase-api'
import constants from '@/constants'
import { usePageMethods } from '@/state/page/helpers'
import { useStatusMethods } from '@/state/status/helpers'
import { usePriorityMethods } from '@/state/priority/helpers'
import { useContractTypeMethods } from '@/state/contract-type'
import { useProjectTypeMethods } from '@/state/project-type'

const TICKET_MODULES = [constants.REQUEST, constants.PROBLEM, constants.CHANGE, constants.RELEASE]

const ASSET_MODULES = [
  constants.ASSET,
  constants.ASSET_HARDWARE,
  constants.ASSET_SOFTWARE,
  constants.ASSET_NON_IT,
  constants.ASSET_CONSUMABLE,
  constants.CMDB,
]

export function useItemSelectionList() {
  const pageMethods = usePageMethods()
  const statusMethods = useStatusMethods()
  const priorityMethods = usePriorityMethods()
  const contractTypeMethods = useContractTypeMethods()
  const projectTypeMethods = useProjectTypeMethods()

  const initModule = async (moduleName) => {
    if (!moduleName) return

    const tasks = [pageMethods.fetchPage(moduleName)]

    if (TICKET_MODULES.includes(moduleName)) {
      tasks.push(statusMethods.fetch(moduleName))
      tasks.push(priorityMethods.fetchPriorities())
    }

    if (ASSET_MODULES.includes(moduleName)) {
      tasks.push(statusMethods.fetch(moduleName))
    }

    if (moduleName === constants.CONTRACT) {
      tasks.push(statusMethods.fetch(constants.CONTRACT))
      tasks.push(priorityMethods.fetchPriorities())
      tasks.push(contractTypeMethods.fetchContractTypes())
    }

    if (moduleName === constants.PURCHASE) {
      tasks.push(statusMethods.fetch(constants.PURCHASE))
    }

    if (moduleName === constants.PROJECT) {
      tasks.push(statusMethods.fetch(moduleName))
      tasks.push(priorityMethods.fetchPriorities())
      tasks.push(projectTypeMethods.fetchProjectTypes())
    }

    await Promise.all(tasks)
  }

  return { initModule }
}
