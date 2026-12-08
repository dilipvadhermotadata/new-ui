import constants from '@/constants'
import { useContractTypeMethods } from '@/state/contract-type'
import { useDepartmentMethods } from '@/state/department'
import { useOrganizationMethods } from '@/state/organization'
import { usePageMethods } from '@/state/page'
import { usePriorityMethods } from '@/state/priority'
import { useStatusMethods } from '@/state/status'
import { useTechnicianMethods } from '@/state/technician'
import { useCurrencyMethods } from '@/state/currency'
import { useFormMethods } from '@state/form/helpers'

export async function useInitContractModule(moduleName) {
  const contractTypeMethods = useContractTypeMethods()
  const technicianMethods = useTechnicianMethods()
  const departmentMethods = useDepartmentMethods()
  const statusMethods = useStatusMethods()
  const pageMethods = usePageMethods()
  const priorityMethods = usePriorityMethods()
  const organizationMethods = useOrganizationMethods()
  const currencyMethods = useCurrencyMethods()
  const formMethods = useFormMethods()

  await Promise.all([
    // Fetch page/search state once per module entry so it survives the
    // list <-> detail RouterView remount instead of resetting on every back-navigation.
    pageMethods.fetchPage(constants.CONTRACT),
    contractTypeMethods.fetchContractTypes(),
    technicianMethods.fetchTechnicians(),
    departmentMethods.fetchDepartments(),
    statusMethods.fetch(constants.CONTRACT),
    priorityMethods.fetchPriorities(),
    organizationMethods.fetchOrganization(),
    currencyMethods.fetchCurrency(),
    formMethods.fetchForm(constants.CONTRACT),
  ])
}
