import Constants from '@/constants'
import { useAssetTypeComputed, useAssetTypeMethods } from '@/state/asset-type/helpers'
import { useCiTypeComputed, useCiTypeMethods } from '@/state/ci-type/helpers'
import { useStatusComputed, useStatusMethods } from '@/state/status/helpers'
import { useFormMethods } from '@/state/form/helpers'

import { useLocationComputed, useLocationMethods } from '@/state/location/helpers'
import { useDepartmentComputed, useDepartmentMethods } from '@/state/department/helpers'
import { useCompanyComputed, useCompanyMethods } from '@/state/company/helpers'
import { useTechnicianMethods } from '@/state/technician/helpers'
import { useImpactComputed, useImpactMethods } from '@/state/impact/helpers'
import { useSoftwareTypeComputed, useSoftwareTypeMethods } from '@/state/software-type/helpers'
import { useCurrencyComputed, useCurrencyMethods } from '@/state/currency/helpers'

export function useInitAssetManagement() {
  const { assetTypes } = useAssetTypeComputed()
  const { fetchAssetTypes } = useAssetTypeMethods()
  const { ciTypes } = useCiTypeComputed()
  const { fetchCiTypes } = useCiTypeMethods()
  const { assetStatus } = useStatusComputed()
  const { fetchAssetStatus } = useStatusMethods()
  const { fetchAssetForm, fetchProductForm, fetchForm } = useFormMethods()
  const { locations } = useLocationComputed()
  const { fetchLocation } = useLocationMethods()
  const { departments } = useDepartmentComputed()
  const { fetchDepartments } = useDepartmentMethods()
  const { companiesOptions } = useCompanyComputed()
  const { initCompany } = useCompanyMethods()
  const technicianMethods = useTechnicianMethods()
  const { impacts } = useImpactComputed()
  const { initImpacts } = useImpactMethods()
  const { softwareTypes } = useSoftwareTypeComputed()
  const { fetchSoftwareType } = useSoftwareTypeMethods()
  const { currencyIdOptions } = useCurrencyComputed()
  const { fetchCurrency } = useCurrencyMethods()

  return async function initAssetManagement() {
    const promises = []
    if (!assetTypes.value || !assetTypes.value.length) {
      promises.push(fetchAssetTypes())
    }
    if (!ciTypes.value || !ciTypes.value.length) {
      promises.push(fetchCiTypes())
    }
    if (!assetStatus.value || !assetStatus.value.length) {
      promises.push(fetchAssetStatus())
    }
    promises.push(fetchAssetForm({ force: true }))
    promises.push(fetchProductForm({ force: true }))
    promises.push(fetchForm(Constants.ASSET_MOVEMENT, { force: true }))
    if (!locations.value || !locations.value.length) {
      promises.push(fetchLocation())
    }
    if (!departments.value || !departments.value.length) {
      promises.push(fetchDepartments())
    }
    if (!companiesOptions.value || !companiesOptions.value.length) {
      promises.push(initCompany())
    }
    promises.push(technicianMethods.initTechnicians())
    if (!impacts.value || !impacts.value.length) {
      promises.push(initImpacts())
    }
    if (!softwareTypes.value || !softwareTypes.value.length) {
      promises.push(fetchSoftwareType())
    }
    if (!currencyIdOptions.value || !currencyIdOptions.value.length) {
      promises.push(fetchCurrency())
    }
    return Promise.all(promises)
  }
}
