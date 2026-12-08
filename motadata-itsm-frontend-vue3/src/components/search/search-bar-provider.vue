<script setup>
import { ref, computed, onMounted, provide } from 'vue'
import Constants from '@constants'

// API imports (matching Vue 2 exactly)
import { getUsersApi } from '@modules/users/users-api'
import { getRolesApi } from '@modules/roles/roles-api'
import { getTemplatesApi } from '@modules/template/templates-api'
import { getDeploymentPoliciesApi } from '@modules/patch-management/api/deployment-policy-api'
import { getGlCodesApi } from '@modules/purchase-management/api/gl-code-api'
import { getCostCentersApi } from '@modules/purchase-management/api/cost-center-api'
import { useVendorMethods } from '@/state/vendor/helpers'
import { useManufacturerMethods } from '@/state/manufacturer/helpers'
import { useProductMethods } from '@/state/product/helpers'
import { useRemoteOfficeMethods } from '@/state/remote-office/helpers'
import { useComputerGroupMethods } from '@/state/computer-group/helpers'
import { useAssetGroupMethods } from '@/state/asset-group/helpers'
import { useAccessScopeMethods } from '@/state/access-scope/helpers'
import { getServiceCatalogsApi } from '@modules/service-catalog/service-catalog-api'
import { searchImagesApi } from '@modules/os-deployment/os-deployment-api'
import { getScheduleSurveysApi } from '@modules/user-survey/user-survey-api'
import {
  getCredentialProfileApi,
  getDiscoverPollerConfigApi,
} from '@modules/asset-management/api/discovery-agents-api'
import { getSoftwareLicenseTypesApi } from '@modules/asset-management/api/software-license-type-api'
import { getCompaniesApi } from '@modules/organization/company-api'
import { searchSsoConfigApi } from '@modules/it-infrastructure/api/sso-config-api'
import { getListingSupportDataApi } from '@modules/workflow/workflow-api'
import { getFileServerListApi } from '@modules/patch-management/patch-management-api'
import { fieldValueOperators } from '@data/operator'
import { flattenRecursive } from '@data/recursive'
import { buildRelationalQualificationStructure } from '@data/qualification'
import { searchCategoriesApi } from '@modules/category/category-api'
import { getDepartmentsApi } from '@state/department/api'
import { searchLocationsApi } from '@state/location/api'
import { searchAssetTypesApi } from '@modules/asset-management/api/asset-type-api'
import { getGroupsApi } from '@modules/user-groups/user-groups-api'
import { getAssetTypeSystemName } from '@modules/asset/helpers/asset-type'
import { useI18n } from '@/composables/useI18n'
// Pinia Store Helpers (matching Vue 2 computed pattern)
import { useCategoryComputed } from '@state/category/helpers'
import { useStatusComputed } from '@state/status/helpers'
import { usePriorityComputed } from '@state/priority/helpers'
import { useImpactComputed } from '@state/impact/helpers'
import { useUrgencyComputed } from '@state/urgency/helpers'
import { useTechnicianComputed } from '@state/technician/helpers'
import { useUserGroupComputed } from '@state/user-group/helpers'
import { useDepartmentComputed } from '@state/department/helpers'
import { useLocationComputed } from '@state/location/helpers'
import { useTaskComputed } from '@state/task/helpers'
import { useSourceComputed } from '@state/source/helpers'
import { useSoftwareTypeComputed } from '@state/software-type/helpers'
import { useAssetTypeComputed } from '@state/asset-type/helpers'
import { useCiTypeComputed } from '@state/ci-type/helpers'
import { useBusinessServiceComputed } from '@state/business-service/helpers'
import { useRiskTypeComputed } from '@state/risk-type/helpers'
import { useReleaseRiskTypeComputed } from '@state/release-risk-type/helpers'
import { useProjectRiskTypeComputed } from '@state/project-risk-type/helpers'
import { useChangeTypeComputed } from '@state/change-type/helpers'
import { useReasonTypeComputed } from '@state/reason-type/helpers'
import { useReleaseReasonTypeComputed } from '@state/release-reason-type/helpers'
import { useReleaseTypeComputed } from '@state/release-type/helpers'
import { useProjectTypeComputed } from '@state/project-type/helpers'
import { useContractTypeComputed } from '@state/contract-type/helpers'

// Store Methods (matching Vue 2 methods pattern)
import { useBusinessServiceMethods } from '@state/business-service/helpers'
import { useRiskTypeMethods } from '@state/risk-type/helpers'
import { useChangeTypeMethods } from '@state/change-type/helpers'
import { useReasonTypeMethods } from '@state/reason-type/helpers'
import { useReleaseTypeMethods } from '@state/release-type/helpers'
import { useReleaseRiskTypeMethods } from '@state/release-risk-type/helpers'
import { useReleaseReasonTypeMethods } from '@state/release-reason-type/helpers'
import { useContractTypeMethods } from '@state/contract-type/helpers'
import { useProjectTypeMethods } from '@state/project-type/helpers'
import { useProjectRiskTypeMethods } from '@state/project-risk-type/helpers'
import { useCategoryMethods } from '@state/category/helpers'

// Props (matching Vue 2 exactly)
const props = defineProps({
  moduleName: { type: String, required: true },
  preventSupportedApi: { type: Boolean, default: false },
  preventApi: { type: Boolean, default: false },
  subModuleName: { type: String, default: undefined },
  credentialProfileType: { type: String, default: 'agent' },
  isRequester: { type: Boolean, default: false },
})

const { tc } = useI18n()

// Data (matching Vue 2 data() exactly)
const supportData = ref([])
const requesterOptions = ref([])
const productOptions = ref([])
const vendorOptions = ref([])
const osImageOptions = ref([])
const roleOptions = ref([])
const remoteOfficeOptions = ref([])
const templateOptions = ref([])
const deploymentPolicyOptions = ref([])
const serviceCatalogOptions = ref([])
const scheduleSurveyOptions = ref([])
const glCodeOptions = ref([])
const costCenterOptions = ref([])
const softwareLicenseTypeOptions = ref([])
const assetGroupOptions = ref([])
const archivedOptionsMap = ref({})
const companyOptions = ref([])
const fileServerOptions = ref([])
const ssoConfigOptions = ref([])
const manufacturerOptions = ref([])
const pollerOptions = ref([])
const computerGroupOptions = ref([])
const credentialProfileOptions = ref([])
const customScopeOptions = ref([])

// Store Computed (matching Vue 2 computed pattern exactly)
const categoryComputed = useCategoryComputed()
const statusComputed = useStatusComputed()
const priorityComputed = usePriorityComputed()
const impactComputed = useImpactComputed()
const urgencyComputed = useUrgencyComputed()
const technicianComputed = useTechnicianComputed()
const userGroupComputed = useUserGroupComputed()
const departmentComputed = useDepartmentComputed()
const locationComputed = useLocationComputed()
const taskComputed = useTaskComputed()
const businessServiceComputed = useBusinessServiceComputed()
const riskTypeComputed = useRiskTypeComputed()
const changeTypeComputed = useChangeTypeComputed()
const releaseTypeComputed = useReleaseTypeComputed()
const releaseRiskTypeComputed = useReleaseRiskTypeComputed()
const releaseReasonTypeComputed = useReleaseReasonTypeComputed()
const reasonTypeComputed = useReasonTypeComputed()
const sourceComputed = useSourceComputed()
const softwareTypeComputed = useSoftwareTypeComputed()
const assetTypeComputed = useAssetTypeComputed()
const ciTypeComputed = useCiTypeComputed()
const contractTypeComputed = useContractTypeComputed()
const projectTypeComputed = useProjectTypeComputed()
const projectRiskTypeComputed = useProjectRiskTypeComputed()

// Store Methods (matching Vue 2 methods pattern exactly)
const businessServiceMethods = useBusinessServiceMethods()
const riskTypeMethods = useRiskTypeMethods()
const changeTypeMethods = useChangeTypeMethods()
const reasonTypeMethods = useReasonTypeMethods()
const releaseTypeMethods = useReleaseTypeMethods()
const releaseRiskTypeMethods = useReleaseRiskTypeMethods()
const releaseReasonTypeMethods = useReleaseReasonTypeMethods()
const contractTypeMethods = useContractTypeMethods()
const projectTypeMethods = useProjectTypeMethods()
const projectRiskTypeMethods = useProjectRiskTypeMethods()
const categoryMethods = useCategoryMethods()

// Computed (matching Vue 2 computed exactly)
const parentModuleName = computed(() => {
  if (
    [
      Constants.ASSET_HARDWARE,
      Constants.ASSET_SOFTWARE,
      Constants.ASSET_NON_IT,
      Constants.ASSET_CONSUMABLE,
    ].indexOf(props.moduleName) >= 0
  ) {
    return Constants.ASSET
  }
  return props.moduleName
})

const credentialProfileTypeForAPi = computed(() => {
  if (props.credentialProfileType === Constants.INTEGRATION_CONNECTOR) {
    return Constants.INTEGRATION_CONNECTOR
  }
  if (props.credentialProfileType === Constants.FILE_SERVER) {
    return Constants.FILE_SERVER
  }
  return Constants.AGENT
})

// Methods (matching Vue 2 methods exactly)
const getSupportData = () => {
  if (props.preventSupportedApi) {
    return true
  }
  if (props.moduleName === Constants.KNOWLEDGE) {
    return
  }
  return getListingSupportDataApi(
    [Constants.TECHNICIAN, Constants.REQUESTER].indexOf(props.moduleName) >= 0
      ? Constants.USER
      : props.moduleName
  ).then((data) => {
    supportData.value = Object.freeze(
      data.qualifications.filter((qualification) => {
        return (
          (
            qualification.operators.filter(
              (operator) => fieldValueOperators.indexOf(operator.key) >= 0
            ) || []
          ).length > 0
        )
      })
    )
  })
}

const fetchRequesters = (ids) => {
  if (ids === 'current_user') {
    return
  }
  // Match Vue 2 signature and mapping
  return getUsersApi('requester', { ids, cxoUser: true }, undefined, undefined, undefined, {
    archived: true,
  }).then(({ items }) => {
    const unassignedOption = {
      text: tc('unassigned'),
      key: 0,
      label: tc('unassigned'),
      value: 0,
      id: 0,
      avatar: 'user',
      avatarType: 'icon',
    }
    const fetched = items.map((i) => ({ ...i, key: i.id, text: i.text, archived: false }))
    // Merge into the shared pool instead of replacing it. Multiple user-reference
    // filters (requesterId, createdById, managerId, ...) all resolve their pill
    // label from this single list, so overwriting it dropped labels for values
    // selected in the other fields (bug 43281). Fetched entries win on id clash.
    const byId = new Map()
    ;[unassignedOption, ...requesterOptions.value, ...fetched].forEach((o) => {
      byId.set(o.id, o)
    })
    requesterOptions.value = Object.freeze([...byId.values()])
  })
}

const { resolveVendors } = useVendorMethods()
const { resolveManufacturers, searchManufacturers } = useManufacturerMethods()
const { resolveProducts } = useProductMethods()
const { resolveRemoteOffices } = useRemoteOfficeMethods()
const { resolveComputerGroups } = useComputerGroupMethods()
const { resolveAssetGroups, searchAssetGroups } = useAssetGroupMethods()

const fetchProducts = (ids) => {
  resolveProducts(ids).then((items) => {
    productOptions.value = items.map((i) => ({ ...i, key: i.id, text: i.text }))
  })
}

const fetchVendors = (ids) => {
  // Store-resolved: ids picked from the dropdown are already in the store,
  // so saving a filter costs no request.
  resolveVendors(ids).then((items) => {
    vendorOptions.value = items.map((i) => ({ ...i, key: i.id, text: i.text }))
  })
}

// Self-fetching picker: pull the full image list once so the applied-filter
// pill can resolve imageId -> name (ids arg unused; list is small, ≤1000).
const fetchOsImages = () => {
  searchImagesApi().then(({ items }) => {
    osImageOptions.value = items.map((i) => ({ ...i, key: i.id, text: i.displayName || i.name }))
  })
}

const fetchRoles = (_ids) => {
  getRolesApi(null, 1000, 0, {
    fullobject: false,
    ...(props.isRequester ? { userType: 'requester' } : {}),
  }).then(({ items }) => {
    roleOptions.value = items.map((i) => ({ ...i, key: i.id, text: i.text }))
  })
}

const fetchRemoteOffices = (ids) => {
  resolveRemoteOffices(ids).then((items) => {
    remoteOfficeOptions.value = items.map((i) => ({ ...i, key: i.id, text: i.name }))
  })
}

const fetchTemplates = (moduleName) => {
  getTemplatesApi({ moduleName }).then(({ items }) => {
    templateOptions.value = items.map((i) => ({ ...i, key: i.id, text: i.name }))
  })
}

const fetchDeploymentPolicy = (ids) => {
  getDeploymentPoliciesApi({ ids }).then(({ items }) => {
    deploymentPolicyOptions.value = items.map((i) => ({ ...i, key: i.id, text: i.name }))
  })
}

const getServiceCatalogOptions = (ids) => {
  const filter = {}
  if (ids) {
    filter.ids = ids
  }
  getServiceCatalogsApi({ ids }).then(({ items }) => {
    serviceCatalogOptions.value = items.map((i) => ({ ...i, key: i.id, text: i.name }))
  })
}

// const fetchServiceCatalogs = (ids) => {
//   getServiceCatalogsApi(ids).then((data) => {
//     serviceCatalogOptions.value = Object.freeze(data)
//   })
// }

const getManufacturerOptions = (ids) => {
  // Mount calls this with no ids to fill the dropdown, which filters its options
  // client-side and so needs the whole catalog, not the store's first page.
  const options = ids?.length
    ? resolveManufacturers(ids)
    : searchManufacturers({}, 1000).then(({ items }) => items)
  options.then((items) => {
    manufacturerOptions.value = items.map((i) => ({ ...i, key: i.id, text: i.name }))
  })
}

const getScheduleSurveyOptions = (ids) => {
  const filter = {}
  if (ids) {
    filter.ids = ids
  }
  getScheduleSurveysApi({ ids }).then(({ items }) => {
    scheduleSurveyOptions.value = items.map((i) => ({ ...i, key: i.id, text: i.name }))
  })
}

const getGlCodeOptions = (ids) => {
  const filter = {}
  if (ids) {
    filter.ids = ids
  }
  getGlCodesApi({ ids }).then(({ items }) => {
    glCodeOptions.value = items.map((i) => ({ ...i, key: i.id, text: i.glCode }))
  })
}

const getCostCenterOptions = (ids) => {
  const filter = {}
  if (ids) {
    filter.ids = ids
  }
  getCostCentersApi({ ids }).then(({ items }) => {
    costCenterOptions.value = items.map((i) => ({ ...i, key: i.id, text: i.name }))
  })
}

const getAssetGroupOptions = (ids) => {
  // Same two modes as the manufacturer list above.
  const options = ids?.length
    ? resolveAssetGroups(ids, parentModuleName.value)
    : searchAssetGroups({}, 1000, parentModuleName.value).then(({ items }) => items)
  options.then((items) => {
    assetGroupOptions.value = items.map((i) => ({ ...i, key: i.id, text: i.name }))
  })
}

const getSoftwareLicenseTypeOptions = (ids) => {
  const filter = {}
  if (ids) {
    filter.ids = ids
  }
  getSoftwareLicenseTypesApi({ ids }).then(({ items }) => {
    softwareLicenseTypeOptions.value = items.map((i) => ({ ...i, key: i.id, text: i.name }))
  })
}

const getCompanyOptions = (ids) => {
  const filter = {}
  if (ids) {
    filter.ids = ids
  }
  getCompaniesApi({ ids }).then(({ items }) => {
    companyOptions.value = items.map((i) => ({ ...i, key: i.id, text: i.name }))
  })
}

const getFileServerOptions = (ids) => {
  const filter = {}
  if (ids) {
    filter.ids = ids
  }
  getFileServerListApi({ ids }).then(({ items }) => {
    fileServerOptions.value = items.map((i) => ({ ...i, key: i.id, text: i.name }))
  })
}

const getSSOConfigOptions = (ids) => {
  const filter = {}
  if (ids) {
    filter.ids = ids
  }
  searchSsoConfigApi({ ids }).then(({ items }) => {
    ssoConfigOptions.value = items.map((i) => ({ ...i, key: i.id, text: i.name }))
  })
}

// const fetchManufacturerOptions = () => {
//   getManufacturerCatalogsApi().then((data) => {
//     manufacturerOptions.value = Object.freeze(data)
//   })
// }

const fetchPollers = (ids) => {
  return getDiscoverPollerConfigApi({ ids }).then(({ items }) => {
    pollerOptions.value = items.map((i) => ({ ...i, key: i.id, text: i.name }))
  })
}

const fetchComputerGroups = (ids) => {
  return resolveComputerGroups(Array.isArray(ids) ? ids : [ids]).then((items) => {
    computerGroupOptions.value = items.map((i) => ({ ...i, key: i.id, text: i.name }))
  })
}

const fetchCredentialProfileOptions = (ids) => {
  return getCredentialProfileApi({ ids }, credentialProfileTypeForAPi.value).then(({ items }) => {
    credentialProfileOptions.value = items.map((i) => ({ ...i, key: i.id, text: i.name }))
  })
}

const { resolveAccessScopesNow } = useAccessScopeMethods()
// Store-resolved, so chips picked from the dropdown cost no request. Enabled scopes only.
const fetchCustomScopes = (ids) => {
  return resolveAccessScopesNow(ids).then((items) => {
    customScopeOptions.value = items
      .filter((i) => i.enabled !== false)
      .map((i) => ({ ...i, key: i.id, text: i.name }))
  })
}

// const getAssetGroupOptions = () => {
//   fetchAssetGroups()
// }

// const getSoftwareLicenseTypeOptions = () => {
//   fetchSoftwareLicenseTypes()
// }

// const getGlCodeOptions = () => {
//   fetchGlCodes()
// }

// const getCostCenterOptions = () => {
//   fetchCostCenters()
// }

// const getServiceCatalogOptions = () => {
//   fetchServiceCatalogs()
// }

// const getManufacturerOptions = () => {
//   fetchManufacturerOptions()
// }

// const getScheduleSurveyOptions = () => {
//   fetchScheduleSurveys()
// }

// Create searchBarContext (matching Vue 2 provide() exactly)
const searchBarContext = {
  name: 'searchBarData',
  // search bar selected value get list
  getRequesters: fetchRequesters,
  getProducts: fetchProducts,
  getVendors: fetchVendors,
  getOsImages: fetchOsImages,
  getRoles: fetchRoles,
  getRemoteOffices: fetchRemoteOffices,
  getDeploymentPolicy: fetchDeploymentPolicy,
  getTemplates: fetchTemplates,
  getCompanies: getCompanyOptions,
  getSsoConfigs: getSSOConfigOptions,
  // fetch archive options
  getArchivedOptions: fetchArchivedOptions,
  getSupportData: getSupportData,
  // Keep both spellings for backward compatibility
  getSerciceCatalogs: getServiceCatalogOptions,
  getServiceCatalogs: getServiceCatalogOptions,
  getManufacturers: getManufacturerOptions,
  getPollers: fetchPollers,
  getComputerGroups: fetchComputerGroups,
  getCredentialProfiles: fetchCredentialProfileOptions,
  getCustomScopes: fetchCustomScopes,
  getFileServers: getFileServerOptions,
}

// Add support data
Object.defineProperty(searchBarContext, 'supportData', {
  enumerable: true,
  get: () => supportData.value,
})

Object.defineProperty(searchBarContext, 'requesterOptions', {
  enumerable: true,
  get: () => requesterOptions.value,
})

Object.defineProperty(searchBarContext, 'availableFlatAssetType', {
  enumerable: true,
  get: () => {
    if (
      props.moduleName === Constants.PRINT_TEMPLATE &&
      props.subModuleName === Constants.ASSET_MOVEMENT
    ) {
      return [
        getAssetTypeSystemName[Constants.ASSET_HARDWARE],
        getAssetTypeSystemName[Constants.ASSET_NON_IT],
      ]
    }
    return undefined
  },
})

// set availabe asset types property on asset type picker in search bar
Object.defineProperty(searchBarContext, 'availableAssetType', {
  enumerable: true,
  get: () => {
    if (props.moduleName === Constants.SNMP_PROPERTY_DEVICE) {
      return getAssetTypeSystemName.snmp_devices
    }
    if (props.moduleName === Constants.BASELINE) {
      return getAssetTypeSystemName.computer
    }
    return parentModuleName.value === Constants.ASSET
      ? getAssetTypeSystemName[props.moduleName]
      : undefined
  },
})

// set availabe CI types property on CI type picker in search bar
Object.defineProperty(searchBarContext, 'availableCiType', {
  enumerable: true,
  get: () => {
    if (props.moduleName === Constants.SNMP_PROPERTY_DEVICE) {
      return ['Network Devices', 'Printers']
    }
    return parentModuleName.value === Constants.CMDB ? ['Base CI'] : undefined
  },
})

// add status

// Backward-compat key used by sources.vue: '{moduleName}Status'
// Provide the same list under a static key so components that pass
// the uninterpolated vuexOptionKey can still resolve options.
Object.defineProperty(searchBarContext, '{moduleName}Status', {
  enumerable: true,
  get: () => {
    const list = statusComputed[`${parentModuleName.value}Status`]?.value || []
    if (parentModuleName.value === Constants.TASK) {
      return list.filter((s) => (s.systemName || '').toLowerCase() !== 'cancelled')
    }
    return list
  },
})
// Define static keys only when they differ from the parent module to avoid redefinition
if (
  parentModuleName.value === Constants.ASSET &&
  !Object.prototype.hasOwnProperty.call(searchBarContext, `${Constants.ASSET}Status`)
) {
  Object.defineProperty(searchBarContext, `${Constants.ASSET}Status`, {
    enumerable: true,
    get: () => {
      return statusComputed[`${Constants.ASSET}Status`]?.value || []
    },
  })
}
if (
  parentModuleName.value === Constants.CMDB &&
  !Object.prototype.hasOwnProperty.call(searchBarContext, `${Constants.CMDB}Status`)
) {
  Object.defineProperty(searchBarContext, `${Constants.CMDB}Status`, {
    enumerable: true,
    get: () => {
      return statusComputed[`${Constants.CMDB}Status`]?.value || []
    },
  })
}

// add priority
Object.defineProperty(searchBarContext, 'priorityOptions', {
  enumerable: true,
  get: () => priorityComputed.priorityOptions?.value || [],
})

// add category
Object.defineProperty(searchBarContext, '{moduleName}Categories', {
  enumerable: true,
  get: () => {
    const getCategoriesByModule = categoryComputed.getCategoriesByModule?.value
    if (getCategoriesByModule) {
      return getCategoriesByModule(props.moduleName) || []
    }
    return []
  },
})

Object.defineProperty(searchBarContext, 'assetCategories', {
  enumerable: true,
  get: () => {
    const getCategoriesByModule = categoryComputed.getCategoriesByModule?.value
    if (getCategoriesByModule) {
      return getCategoriesByModule(Constants.ASSET) || []
    }
    return []
  },
})

Object.defineProperty(searchBarContext, 'serviceCategories', {
  enumerable: true,
  get: () => {
    const getCategoriesByModule = categoryComputed.getCategoriesByModule?.value
    if (getCategoriesByModule) {
      return getCategoriesByModule(Constants.SERVICE_CATALOG) || []
    }
    return []
  },
})

// add impact
Object.defineProperty(searchBarContext, 'impactOptions', {
  enumerable: true,
  get: () => impactComputed.impactOptions?.value || [],
})

// add urgency
Object.defineProperty(searchBarContext, 'urgencyOptions', {
  enumerable: true,
  get: () => urgencyComputed.urgencyOptions?.value || [],
})

// add technicians
Object.defineProperty(searchBarContext, 'technicianOptions', {
  enumerable: true,
  get: () => technicianComputed.technicianOptions?.value || [],
})

// add technicians group
Object.defineProperty(searchBarContext, 'technicianGroupsOptions', {
  enumerable: true,
  get: () => userGroupComputed.technicianGroupsOptions?.value || [],
})

// add requesters group
Object.defineProperty(searchBarContext, 'requesterGroupsOptions', {
  enumerable: true,
  get: () => userGroupComputed.requesterGroupsOptions?.value || [],
})

// add user groups
Object.defineProperty(searchBarContext, 'userGroupsOptions', {
  enumerable: true,
  get: () => userGroupComputed.userGroupsOptions?.value || [],
})

// add service catalog
Object.defineProperty(searchBarContext, 'serviceCatalogOptions', {
  enumerable: true,
  get: () => serviceCatalogOptions.value,
})

// add manufacturers
Object.defineProperty(searchBarContext, 'manufacturerOptions', {
  enumerable: true,
  get: () => manufacturerOptions.value,
})

// add schedule survey
Object.defineProperty(searchBarContext, 'scheduleSurveyOptions', {
  enumerable: true,
  get: () => scheduleSurveyOptions.value,
})

// add department
Object.defineProperty(searchBarContext, 'departmentOptions', {
  enumerable: true,
  get: () => departmentComputed.departmentOptions?.value || [],
})

// add location
Object.defineProperty(searchBarContext, 'locationOptions', {
  enumerable: true,
  get: () => locationComputed.locationOptions?.value || [],
})

// add task type
Object.defineProperty(searchBarContext, 'taskTypeOptions', {
  enumerable: true,
  get: () => taskComputed.taskTypeOptions?.value || [],
})

// add source
Object.defineProperty(searchBarContext, 'sourceOptions', {
  enumerable: true,
  get: () => sourceComputed.sourceOptions?.value || [],
})

// add asset type
Object.defineProperty(searchBarContext, 'assetTypes', {
  enumerable: true,
  get: () => assetTypeComputed.assetTypeOptions?.value || [],
})

// add CI type
Object.defineProperty(searchBarContext, 'ciTypes', {
  enumerable: true,
  get: () => ciTypeComputed.ciTypeOptions?.value || [],
})

// add business service
Object.defineProperty(searchBarContext, 'businessServiceOptions', {
  enumerable: true,
  get: () => businessServiceComputed.businessServiceOptions?.value || [],
})

// add risk type
Object.defineProperty(searchBarContext, 'riskTypeOptions', {
  enumerable: true,
  get: () => riskTypeComputed.riskTypeOptions?.value || [],
})

// add release risk type (match Vue 2 key)
Object.defineProperty(searchBarContext, 'releaseReleaseRiskTypeOptions', {
  enumerable: true,
  get: () => releaseRiskTypeComputed.releaseReleaseRiskTypeOptions?.value || [],
})

// add change type
Object.defineProperty(searchBarContext, 'changeTypeOptions', {
  enumerable: true,
  get: () => changeTypeComputed.changeTypeOptions?.value || [],
})

// add release type
Object.defineProperty(searchBarContext, 'releaseTypeOptions', {
  enumerable: true,
  get: () => releaseTypeComputed.releaseTypeOptions?.value || [],
})

// add reason type
Object.defineProperty(searchBarContext, 'reasonTypeOptions', {
  enumerable: true,
  get: () => reasonTypeComputed.reasonTypeOptions?.value || [],
})

// add release reason type
Object.defineProperty(searchBarContext, 'releaseReasonTypeOptions', {
  enumerable: true,
  get: () => releaseReasonTypeComputed.releaseReasonTypeOptions?.value || [],
})

// add product
Object.defineProperty(searchBarContext, 'productOptions', {
  enumerable: true,
  get: () => productOptions.value,
})

// add vendor
Object.defineProperty(searchBarContext, 'vendorOptions', {
  enumerable: true,
  get: () => vendorOptions.value,
})

// add os image
Object.defineProperty(searchBarContext, 'osImageOptions', {
  enumerable: true,
  get: () => osImageOptions.value,
})

// add role
Object.defineProperty(searchBarContext, 'roleOptions', {
  enumerable: true,
  get: () => roleOptions.value,
})

// add remoteOffice
Object.defineProperty(searchBarContext, 'remoteOfficeOptions', {
  enumerable: true,
  get: () => remoteOfficeOptions.value,
})

// add template
Object.defineProperty(searchBarContext, 'templateOptions', {
  enumerable: true,
  get: () => templateOptions.value,
})

// add deployment policy
Object.defineProperty(searchBarContext, 'deploymentPolicyOptions', {
  enumerable: true,
  get: () => deploymentPolicyOptions.value,
})

// add software Type
Object.defineProperty(searchBarContext, 'softwareTypeOptions', {
  enumerable: true,
  get: () => softwareTypeComputed.softwareTypeOptions?.value || [],
})

// add gl-code
Object.defineProperty(searchBarContext, 'glCodeOptions', {
  enumerable: true,
  get: () => glCodeOptions.value,
})

// add cost-center
Object.defineProperty(searchBarContext, 'costCenterOptions', {
  enumerable: true,
  get: () => costCenterOptions.value,
})

// add asset group
Object.defineProperty(searchBarContext, 'assetGroupOptions', {
  enumerable: true,
  get: () => assetGroupOptions.value,
})

// add software license type
Object.defineProperty(searchBarContext, 'softwareLicenseTypeOptions', {
  enumerable: true,
  get: () => softwareLicenseTypeOptions.value,
})

// add contract type
Object.defineProperty(searchBarContext, 'contractTypeOptions', {
  enumerable: true,
  get: () => contractTypeComputed.contractTypeOptions?.value || [],
})

// add project type
Object.defineProperty(searchBarContext, 'projectTypeOptions', {
  enumerable: true,
  get: () => projectTypeComputed.projectTypeOptions?.value || [],
})

// add project risk type
Object.defineProperty(searchBarContext, 'projectRiskTypeOptions', {
  enumerable: true,
  get: () => projectRiskTypeComputed.projectRiskTypeOptions?.value || [],
})

// add company
Object.defineProperty(searchBarContext, 'companyOptions', {
  enumerable: true,
  get: () => companyOptions.value,
})

// add file server
Object.defineProperty(searchBarContext, 'fileServerOptions', {
  enumerable: true,
  get: () => fileServerOptions.value,
})

// add sso config
Object.defineProperty(searchBarContext, 'ssoConfigOptions', {
  enumerable: true,
  get: () => ssoConfigOptions.value,
})

// add archived options
Object.defineProperty(searchBarContext, 'archivedOptionsMap', {
  enumerable: true,
  get: () => archivedOptionsMap.value,
})

// add poller
Object.defineProperty(searchBarContext, 'pollerOptions', {
  enumerable: true,
  get: () => pollerOptions.value,
})

Object.defineProperty(searchBarContext, 'computerGroupOptions', {
  enumerable: true,
  get: () => computerGroupOptions.value,
})

Object.defineProperty(searchBarContext, 'credentialProfileOptions', {
  enumerable: true,
  get: () => credentialProfileOptions.value,
})

Object.defineProperty(searchBarContext, 'customScopeOptions', {
  enumerable: true,
  get: () => customScopeOptions.value,
})

// Provide the searchBarContext (matching Vue 2 provide() exactly)
provide('searchBarContext', searchBarContext)

// Lifecycle (matching Vue 2 created() exactly)
onMounted(() => {
  if (props.preventApi) {
    return
  }

  // Initialize stores
  // const sourceStore = useSourceStore()
  // sourceStore.init()

  // const licenseStore = useLicenseStore()
  // licenseStore.init()

  // Ensure service catalog categories are fetched separately and cached in store
  try {
    categoryMethods.fetchServiceCategories && categoryMethods.fetchServiceCategories()
  } catch {
    /* ignore */
  }

  // api calls here --> start
  if ([Constants.ASSET, Constants.CMDB].indexOf(parentModuleName.value) >= 0) {
    getAssetGroupOptions()
  }
  if (props.moduleName === Constants.SOFTWARE_LICENSE) {
    getSoftwareLicenseTypeOptions()
  }
  if (props.moduleName === Constants.PURCHASE) {
    getGlCodeOptions()
    getCostCenterOptions()
  }
  if (props.moduleName === Constants.USER_SURVEY) {
    getScheduleSurveyOptions()
  }
  if (props.moduleName === Constants.USER_SURVEY || props.moduleName === Constants.REQUEST) {
    getServiceCatalogOptions()
  }
  if (props.moduleName === Constants.ASSET_HARDWARE) {
    getManufacturerOptions()
  }
  // api calls here --> end

  if (
    props.moduleName === Constants.PROBLEM ||
    props.moduleName === Constants.CMDB ||
    props.moduleName === Constants.RELEASE ||
    parentModuleName.value === Constants.ASSET
  ) {
    if (!businessServiceComputed.isBusinessServiceLoaded?.value) {
      businessServiceMethods.fetchBusinessServices()
    }
  }

  if (props.moduleName === Constants.CHANGE) {
    // fetch problem specific vuex things
    if (!riskTypeComputed.isRiskTypeLoaded?.value) {
      riskTypeMethods.fetchRiskTypes()
    }
    if (!changeTypeComputed.isChangeTypeLoaded?.value) {
      changeTypeMethods.fetchChangeTypes()
    }
    if (!reasonTypeComputed.isReasonTypeLoaded?.value) {
      reasonTypeMethods.fetchReasonTypes()
    }
  }
  if (props.moduleName === Constants.RELEASE) {
    // if (!businessServiceComputed.isBusinessServiceLoaded?.value) {
    //   businessServiceMethods.fetchBusinessServices()
    // }
    if (!releaseRiskTypeComputed.isReleaseRiskTypeLoadedOption?.value) {
      releaseRiskTypeMethods.fetchReleaseRiskTypes()
    }
    if (!releaseTypeComputed.isReleaseTypeLoaded?.value) {
      releaseTypeMethods.fetchReleaseTypes()
    }
    if (!releaseReasonTypeComputed.isReleaseReasonTypeLoaded?.value) {
      releaseReasonTypeMethods.fetchReleaseReasonTypes()
    }
  }

  if (props.moduleName === Constants.CONTRACT) {
    // fetch problem specific vuex things
    if (!contractTypeComputed.isContractTypesLoaded?.value) {
      contractTypeMethods.fetchContractTypes()
    }
  }
  if (props.moduleName === Constants.PROJECT) {
    if (!projectTypeComputed.isProjectTypeLoaded?.value) {
      projectTypeMethods.fetchProjectTypes()
    }
  }
  if (props.moduleName === Constants.PROJECT) {
    if (!projectRiskTypeComputed.isProjectRiskTypeLoaded?.value) {
      projectRiskTypeMethods.fetchProjectRiskTypes()
    }
  }
})

// ---- Archived options support (parity with Vue 2) ----
// const apiMap = {
//   departmentOptions: getDepartmentsApi,
//   technicianOptions: getUsersApi,
//   technicianGroupsOptions: getGroupsApi,
//   '{moduleName}Categories': searchCategoriesApi,
//   assetCategories: searchCategoriesApi,
//   assetTypes: searchAssetTypesApi,
//   ciTypes: searchAssetTypesApi,
//   locationOptions: searchLocationsApi,
// }

function fetchFn(ids, vuexOptionKey) {
  const apiMap = {
    departmentOptions: getDepartmentsApi,
    technicianOptions: getUsersApi,
    technicianGroupsOptions: getGroupsApi,
    '{moduleName}Categories': searchCategoriesApi,
    assetCategories: searchCategoriesApi,
    assetTypes: searchAssetTypesApi,
    ciTypes: searchAssetTypesApi,
    locationOptions: searchLocationsApi,
  }
  const archivedIds = ids.filter((id) => {
    if (['my_group', 'current_user'].indexOf(id) >= 0) return false
    const interpolatedKey = vuexOptionKey.replace('{moduleName}', props.moduleName)
    let allItems = searchBarContext[interpolatedKey]
    if (
      [
        '{moduleName}Categories',
        'locationOptions',
        'departmentOptions',
        'dependent',
        'assetTypes',
        'ciTypes',
      ].indexOf(vuexOptionKey) >= 0
    ) {
      allItems = flattenRecursive(searchBarContext[interpolatedKey])
    }
    const presentIds = (allItems || []).map((o) => o.key || o.id || o.value)
    return presentIds.indexOf(id) === -1
  })

  const archivedIdsQual = buildRelationalQualificationStructure(
    'id',
    'in',
    archivedIds,
    'long',
    'db'
  )

  switch (vuexOptionKey) {
    case 'departmentOptions':
      return apiMap[vuexOptionKey]({ quals: [archivedIdsQual] }, undefined, undefined, {
        archived: true,
      })
    case 'technicianOptions':
      return apiMap[vuexOptionKey](
        'technician',
        { ids: archivedIds },
        undefined,
        undefined,
        undefined,
        { archived: true }
      )
    case 'technicianGroupsOptions':
      return apiMap[vuexOptionKey](
        'technician',
        { quals: [archivedIdsQual] },
        undefined,
        undefined,
        { archived: true }
      )
    case '{moduleName}Categories':
      return apiMap[vuexOptionKey](
        props.moduleName,
        { quals: [archivedIdsQual] },
        undefined,
        undefined,
        { archived: true }
      )
    case 'assetCategories':
      return apiMap[vuexOptionKey](
        Constants.ASSET,
        { quals: [archivedIdsQual] },
        undefined,
        undefined,
        { archived: true }
      )
    case 'assetTypes':
      return apiMap[vuexOptionKey](
        Constants.ASSET,
        'assettype',
        { quals: [archivedIdsQual] },
        undefined,
        undefined,
        { archived: true }
      )
    case 'ciTypes':
      return apiMap[vuexOptionKey](
        Constants.CMDB,
        'citype',
        { quals: [archivedIdsQual] },
        undefined,
        undefined,
        { archived: true }
      )
    case 'locationOptions':
      return apiMap[vuexOptionKey]({ quals: [archivedIdsQual] }, undefined, undefined, {
        archived: true,
      })
    default:
      return undefined
  }
}

function fetchArchivedOptions(missingIds, vuexOptionKey) {
  const ids = Array.isArray(missingIds) ? missingIds : [missingIds]
  if (!ids.length) return Promise.resolve()
  const req = fetchFn(ids, vuexOptionKey)
  if (!req) return Promise.resolve()
  return req.then((data) => {
    const items = data.items || []
    archivedOptionsMap.value = {
      ...archivedOptionsMap.value,
      [vuexOptionKey]: Object.freeze(
        items.map((c) => ({
          color: c.color,
          key: c.id,
          text: `${c.name}`,
          disabled: c.archived || c.disabled,
          archived: c.archived,
        }))
      ),
    }
  })
}
</script>

<template>
  <slot />
</template>
