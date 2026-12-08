import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'
import { flattenHierarchyForExport } from './recursive'
import { getCategoriesApi } from '@/state/category/api'
import { fetchDepartmentsApi } from '@/state/department/api'
import { getLocationsApi } from '@/state/location/api'
import { getAssetGroupsApi } from '@/modules/asset-management/api/asset-group-api'
import { useTechnicianComputed, useTechnicianMethods } from '@/state/technician/helpers'
import { buildExportBlob } from '@utils/file-download'

/**
 * ECM_001 row builders. Each returns the rows for one config module, header
 * first, covering every configured record rather than what the screen's search
 * currently shows. Labels resolve at call time so they follow the user's language.
 */

const __t = getRootTranslator()
const __tc = getRootPluaralTranslator()

/** ECM_001 ships csv and excel only - no pdf, no word. */
export function exportFormatOptions() {
  return [
    { text: __t('csv'), value: 'csv' },
    { text: __t('excel'), value: 'excel' },
  ]
}

/** Adapts a row builder to ExportButton's downloadFn, which saves the blob. */
export function exportBlobFn(rowsFn) {
  return async (formData) => buildExportBlob(await rowsFn(), formData.exportFormat)
}

export function buildCategoryExportRows(moduleName) {
  return getCategoriesApi(moduleName).then((categories) =>
    flattenHierarchyForExport(categories, [
      { key: 'categoryPrefix', label: __t('prefix') },
      { key: 'name', label: __t('category') },
    ])
  )
}

export function buildDepartmentExportRows() {
  return fetchDepartmentsApi().then((departments) =>
    flattenHierarchyForExport(departments, [
      { key: 'name', label: __t('department') },
      { key: 'description', label: __t('description') },
      { key: 'departmentHeadName', label: __t('department_head') },
    ])
  )
}

export function buildLocationExportRows() {
  return getLocationsApi().then((locations) =>
    flattenHierarchyForExport(locations, [
      { key: 'name', label: __t('location') },
      { key: 'description', label: __t('description') },
      { key: 'latitude', label: __t('latitude') },
      { key: 'longitude', label: __t('longitude') },
    ])
  )
}

/** Flat list, so it pages until it has every group. */
export async function buildAssetGroupExportRows(moduleName) {
  // the list only loads technicians for rows it rendered, but the export covers
  // every page - start filling the store now so it overlaps the paging
  const { initTechnicians } = useTechnicianMethods()
  const { technicianOptions } = useTechnicianComputed()
  const technicians = initTechnicians()

  const pageSize = 1000
  const groups = []
  let page
  do {
    page = await getAssetGroupsApi(moduleName, {}, pageSize, groups.length)
    groups.push(...page.items)
  } while (page.items.length && groups.length < page.total)

  await technicians
  // owner column identifies the technician by email, so the CSV round-trips on import
  const ownerLabels = new Map(
    technicianOptions.value.map((option) => [
      option.id,
      option.email || option.userLogOnName || option.name,
    ])
  )

  return [
    [__t('name'), __t('owner'), __tc('email', 2), __t('description')],
    ...groups.map((group) => [
      group.name,
      ownerLabels.get(group.owner) || '',
      (group.assetGroupEmails || []).join(', '),
      group.description,
    ]),
  ]
}
