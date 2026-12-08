/**
 * In the app, signing in warms the lookup stores (sources, statuses, categories,
 * departments, locations, asset/CI types, groups, technicians, time zones) and
 * the license store lists the enabled modules. Several pickers only *read* those
 * stores, so stories that render them wrap the story in `withPickerStores`,
 * which does the same warm-up against the mocked API before rendering.
 */
import { ref } from 'vue'
import { useLicenseStore } from '@state/license/licenseStore'
import { useSourceStore } from '@state/source/sourceStore'
import { useStatusStore } from '@state/status/statusStore'
import { useCategoryStore, useCategoryConfigStore } from '@state/category/categoryStore'
import { useDepartmentStore } from '@state/department/departmentStore'
import { useLocationStore } from '@state/location/locationStore'
import { useAssetTypeStore } from '@state/asset-type/assetTypeStore'
import { useCiTypeStore } from '@state/ci-type/ciTypeStore'
import { useTimezoneStore } from '@state/timezone/timezoneStore'
import { useUserGroupStore } from '@state/user-group/userGroupStore'
import { useTechnicianStore } from '@state/technician/technicianStore'

const MODULES = [
  'request',
  'problem',
  'change',
  'release',
  'asset',
  'cmdb',
  'task',
  'project',
  'product',
  'vendor',
]

export function warmPickerStores() {
  const license = useLicenseStore()
  license.$patch({ license: { ...(license.license || {}), availableModules: MODULES } })
  return Promise.allSettled([
    useSourceStore().fetch({ force: true }),
    useStatusStore().fetch('request', { force: true }),
    useCategoryConfigStore().fetchConfig(),
    useCategoryStore().fetch('request', { force: true }),
    useCategoryStore().fetch('service_catalog', { force: true }),
    useDepartmentStore().fetch({ force: true }),
    useLocationStore().fetch({ force: true }),
    useAssetTypeStore().fetch({ force: true }),
    useCiTypeStore().fetch({ force: true }),
    useTimezoneStore().fetch(),
    useUserGroupStore().fetchUserGroups({ force: true }),
    useUserGroupStore().fetchTechnicianGroups({ force: true }),
    useUserGroupStore().fetchRequesterGroups({ force: true }),
    useTechnicianStore().fetch({ force: true }),
  ])
}

/** Decorator: render the story once the lookup stores are warm. */
export const withPickerStores = (story) => ({
  components: { story },
  setup() {
    const ready = ref(false)
    warmPickerStores().finally(() => (ready.value = true))
    return { ready }
  },
  template: '<story v-if="ready" />',
})
