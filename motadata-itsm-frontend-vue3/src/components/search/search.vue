<template>
  <MRow :gutter="0">
    <MCol :size="12" class="search-container">
      <div class="flex items-center">
        <div v-if="value.length && allowSaveSearch" class="save-search">
          <SaveSearch
            :search="selectedSearch"
            :is-saved="!isDirty"
            @save-as="handleSaveSearch($event, true)"
            @save="handleSaveSearch"
          />
        </div>
        <div class="internal-search-box flex flex-wrap items-center justify-start px-1">
          <ValueSelector
            v-for="(qualification, index) in value"
            :key="`${qualification.paramName}-${index}`"
            class="mx-1"
            :value="qualification"
            :module-name="moduleName"
            :available-asset-type="availableAssetType"
            :available-ci-type="availableCiType"
            :source="getSourceFromParam(qualification.paramName)"
            :credential-profile-type="credentialProfileType"
            :is-requester="isRequester"
            @remove="removeQualification(index)"
            @change="updateQualification($event, index)"
          />
          <div
            :class="{
              'flex-grow': !currentSelectedSource && !currentSelectedAdvancedSource,
            }"
            :style="{
              minWidth:
                !currentSelectedSource && !currentSelectedAdvancedSource ? '200px' : 'unset',
            }"
          >
            <ParamSelector
              v-if="!currentSelectedSource && !currentSelectedAdvancedSource"
              :key="paramSelectorKey"
              ref="paramSelector"
              :sources="availableSources"
              :search-bar-placeholder="computedSearchBarPlaceholder"
              :allow-keywords="allowKeywords"
              @selected="sourceSelected"
              @advanced-search-param-selected="advancedSourceSelected"
              @remove="removeQualification(value.length - 1)"
            />
            <ValueSelector
              v-else-if="currentSelectedSource"
              :key="currentSelectedSourceParam"
              :value="{ operator: {} }"
              :module-name="moduleName"
              :source="currentSelectedSource"
              :available-asset-type="availableAssetType"
              :available-ci-type="availableCiType"
              :credential-profile-type="credentialProfileType"
              :is-requester="isRequester"
              @cancel="sourceCancelled"
              @change="handleNewQualificationSelected"
            />
            <AdvancedValueSelector
              v-else-if="currentSelectedAdvancedSource"
              :value="{ operator: {} }"
              :module-name="moduleName"
              :source="currentSelectedAdvancedSource"
              :transform-sources-fn="transformSources"
              @cancel="advancedSourceCancelled"
              @change="handleNewAdvancedQualificationSelected"
            />
          </div>
        </div>
        <FlotoDeleteBtn
          v-if="isDirty"
          :message="t('confirm_reset_item', { item: t('search') })"
          @confirm="resetSearch"
        >
          <div class="clear-search flex items-center">
            <MIcon name="times" size="lg" />
          </div>
        </FlotoDeleteBtn>
      </div>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, inject } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { transformSearchCriteriasForServer } from '@data/search'
import { findValueObject, buildHierarchy } from '@data/recursive'
import { getSearchSources } from './sources'
import { getFieldByRequesterAccess } from '@modules/support-portal/helpers/field-access'
import {
  flattenFields,
  useOnPortalEnabledModules,
  getOperatorMaps,
  buildDateOperators,
} from '@data/form'
import { generateId } from '@utils/id'
import { assetCiTitle } from '@modules/asset-management/helpers/asset-ci-label'
import {
  customFieldsForAllAssetType,
  customFieldForAssetType,
  customFieldAttributesModuleName,
} from '@modules/asset/helpers/asset-custom-fields'
import { getAssetTypeSystemName } from '@modules/asset/helpers/asset-type'
import IsEqual from 'lodash/isEqual'

// Components
import ParamSelector from './param-selector.vue'
import ValueSelector from './value-selector.vue'
import AdvancedValueSelector from './advanced-value-selector.vue'
import SaveSearch from './save-search.vue'

// Pinia Stores
import { useFormStore } from '@state/form/formStore'
import { usePageStore } from '@state/page/pageStore'
import { useAuthStore } from '@state/auth/authStore'
import { useMspConfigStore } from '@state/msp-config/mspConfigStore'
import { useLicenseComputed } from '@state/license/helpers'

// Constants
import Constants from '@constants'

defineOptions({
  name: 'Search',
  inheritAttrs: false,
})

// Props
const props = defineProps({
  moduleName: { type: String, required: true },
  onlyKeywords: { type: Boolean, default: false },
  shouldNotifyOnDefaultChange: { type: Boolean, default: false },
  excludeSearchParams: { type: Array, default: () => [] },
  additionSearchParams: { type: Array, default: () => [] },
  fixedSearchParams: { type: Array, default: () => [] },
  allowSaveSearch: { type: Boolean, default: true },
  allowKeywords: { type: Boolean, default: true },
  persistCriteria: { type: Boolean, default: false },
  // pageStore entry for the persisted criteria, when the bar must not share its module's entry
  // (e.g. portal My Requests vs the technician Request list). Saved searches stay per module.
  persistKey: { type: String, default: undefined },
  defaultValue: { type: Array, default: () => [] },
  searchBarPlaceholder: { type: String, default: undefined },
  availableAssetType: { type: [String, Array], default: undefined },
  availableCiType: { type: [String, Array, Number], default: undefined },
  searchAttributes: { type: Object, default: () => ({}) },
  credentialProfileType: { type: String, default: 'agent' },
  isRequester: { type: Boolean, default: false },
  // Consumable's allocation view (Support Portal My Assets) shows one row per allocation, not
  // per asset, so only a small, fixed set of fields makes sense to search by - see
  // availableSearchSources below. No effect on any other module or on the Technician Portal.
  isAllocationContext: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['change'])

// Composables
const { t } = useI18n()

// Store instances
const formStore = useFormStore()
const pageStore = usePageStore()
const authStore = useAuthStore()
const mspConfigStore = useMspConfigStore()
const { availableModules } = useLicenseComputed()

// Inject contexts
const searchBarContext = inject('searchBarContext', {
  pickerdata: () => [],
  getSupportData: () => {},
  supportData: {},
  assetTypes: [],
  ciTypes: [],
})

const popupContext = inject('popupContext', {
  popupManagerData: () => [],
  additionalMethods: [],
})

// Template refs
const paramSelector = ref(null)

// Reactive data
const allSources = ref([])
const paramSelectorKey = ref(1)
const isCriteriaChanged = ref(false)
const currentSelectedSourceParam = ref(undefined)
const currentSelectedAdvancedSourceParam = ref(undefined)
const searchCriterias = ref(props.defaultValue || [])

// Track previous defaultValue for deep comparison in watcher
// This prevents infinite loops when defaultValue is a new array reference with same content
let previousDefaultValue = props.defaultValue

// Computed properties from stores
const user = computed(() => authStore.user)
const isPortalLogin = computed(() => authStore.isPortalLogin)
const enableMsp = computed(() => mspConfigStore.enableMsp)

// Module-specific computed properties
const moduleForm = computed(() => {
  return formStore.getFormByModule(props.moduleName)
})

const selectedSearch = computed(() => {
  return pageStore.getPageProperty(props.moduleName, 'selectedSearch')
})

const pageKey = computed(() => props.persistKey || props.moduleName)

const searchCriteriasFromStore = computed(() => {
  return pageStore.getPageProperty(pageKey.value, 'searchCriterias') || []
})

const searchDirtyFromStore = computed(() => {
  return pageStore.getPageProperty(pageKey.value, 'searchDirty') || false
})

// Computed properties
const hasCmdbModule = computed(() => {
  const modules = availableModules.value || []
  return modules.indexOf(Constants.CMDB) >= 0
})

const hasAssetModule = computed(() => {
  const modules = availableModules.value || []
  return modules.indexOf(Constants.ASSET) >= 0
})

const filteredExcludeSearchParams = computed(() => {
  if (!enableMsp.value) {
    return [...props.excludeSearchParams, 'companyId', 'sPortalCompanyIds']
  }
  return props.excludeSearchParams
})

const currentSelectedSource = computed(() => {
  if (currentSelectedSourceParam.value) {
    return allSources.value.find((x) => x.paramName === currentSelectedSourceParam.value)
  }
  return undefined
})

const currentSelectedAdvancedSource = computed(() => {
  if (currentSelectedAdvancedSourceParam.value) {
    return allSources.value.find((x) => x.paramName === currentSelectedAdvancedSourceParam.value)
  }
  return undefined
})

const isDirty = computed(() => {
  if (props.persistCriteria) {
    return searchDirtyFromStore.value
  } else {
    return isCriteriaChanged.value
  }
})

const value = computed({
  get() {
    if (props.persistCriteria) {
      return searchCriteriasFromStore.value
    } else {
      return searchCriterias.value || []
    }
  },
  set(data) {
    if (props.persistCriteria) {
      pageStore.updateSearchCriterias(pageKey.value, data.quals || data)
    } else {
      searchCriterias.value = data.quals || data
    }
  },
})

const usedParams = computed(() => {
  if (value.value) {
    return value.value.map(({ paramName }) => paramName)
  } else {
    return []
  }
})

const availableSources = computed(() => {
  let searchParams = allSources.value
  if (isPortalLogin.value) {
    const sources = allSources.value.filter((source) => source.showOnSupportPortal === true)
    let supportPortalSources = [...sources]
    if (useOnPortalEnabledModules.indexOf(props.moduleName) >= 0) {
      const flattenRequestPortalFields = flattenFields(
        formStore.getPortalFields(props.moduleName) || []
      )
      let fields = getFieldByRequesterAccess(flattenRequestPortalFields, user.value)
      const fieldsParamName = fields.map((i) => {
        return i.paramName || String(i.id)
      })
      // Create a Set to track unique paramNames that are already in supportPortalSources
      const existingParamNames = new Set(supportPortalSources.map((s) => s.paramName))

      allSources.value.forEach((source) => {
        // Only add if the paramName is in fieldsParamName and not already in supportPortalSources
        if (
          fieldsParamName.indexOf(source.paramName) >= 0 &&
          !existingParamNames.has(source.paramName)
        ) {
          supportPortalSources = [...supportPortalSources, source]
        }
      })
    }
    searchParams = supportPortalSources
  }
  return searchParams.filter((source) => {
    return source.exclusive === false || !usedParams.value.includes(source.paramName)
  })
})

const formModuleName = computed(() => {
  if (
    [
      Constants.ASSET_HARDWARE,
      Constants.ASSET_SOFTWARE,
      Constants.ASSET_NON_IT,
      Constants.ASSET_CONSUMABLE,
      Constants.CMDB,
    ].indexOf(props.moduleName) >= 0
  ) {
    return Constants.ASSET
  }
  if ([Constants.TECHNICIAN, Constants.REQUESTER].indexOf(props.moduleName) >= 0) {
    return Constants.USER
  }
  return props.moduleName
})

const customFields = computed(() => {
  let fields =
    (formStore.getFormByModule(formModuleName.value) &&
      formStore.getFormByModule(formModuleName.value).fields) ||
    []
  if (formModuleName.value === Constants.ASSET) {
    const flattenAssetFields = flattenFields(fields)
    fields = flattenAssetFields
      .filter((f) => f.attributes.model === customFieldAttributesModuleName(props.moduleName))
      .map((e) => {
        return {
          ...e,
          showOnSupportPortal: true,
        }
      })
    const allTypefields = customFieldsForAllAssetType(fields, props.moduleName)
    const assetType = findValueObject(
      props.moduleName === Constants.CMDB ? searchBarContext.ciTypes : searchBarContext.assetTypes,
      getAssetTypeSystemName[props.moduleName],
      'children',
      'systemName'
    )
    const assetTypeId =
      props.moduleName === Constants.CMDB
        ? (searchBarContext.ciType || {}).id
        : (assetType || {}).id
    const assetTypeFields = customFieldForAssetType(props.moduleName, fields, [assetTypeId])
    fields = [...allTypefields, ...assetTypeFields]
  }
  if (formModuleName.value === Constants.PURCHASE) {
    fields = fields.filter((f) => !f.attributes.costField || f.attributes.costField === 'false')
  }
  return fields
})

const computedSearchBarPlaceholder = computed(() => {
  if (props.searchBarPlaceholder) {
    return props.searchBarPlaceholder
  }
  if (props.onlyKeywords) {
    return t('search_bar_placeholder_only_keywords')
  }
  if (!props.allowKeywords) {
    return t('search_bar_placeholder_only_field')
  }
  return t('search_bar_placeholder')
})

// Methods
const handleRemoveRef = (index = 0) => {}

// Consumable's allocation view (Support Portal My Assets) shows one row per allocation, not per
// asset, so only these 8 fields make sense to search by - everything else (Category, Managed By,
// Origin, Tags, custom fields, etc.) is dropped. None of these reuse the shared, cross-module
// sources.js entries - Asset Id/Name/Type need a dedicated backend variable (they resolve via a
// sub-query against ConsumableAsset, since the search itself queries AllocationDetail), and
// Status/Quantity/Issued On/Department need their own param names distinct from the generic
// Asset-level ones of the same shape, to avoid colliding with those everywhere else they're used.
const buildConsumableAllocationSearchSources = () => {
  const operatorMaps = getOperatorMaps()
  return [
    {
      key: generateId(),
      name: t('id'),
      paramName: 'consumable_allocation_asset_id',
      paramType: 'variable',
      inputType: 'multiStringValue',
      valueType: 'string',
      exclusive: true,
      showOnSupportPortal: true,
      operators: [...operatorMaps.listCaseInsensitive],
    },
    {
      key: generateId(),
      name: t('name'),
      paramName: 'consumable_allocation_asset_name',
      paramType: 'variable',
      inputType: 'string',
      valueType: 'string',
      exclusive: true,
      showOnSupportPortal: true,
      operators: [...operatorMaps.text],
    },
    {
      key: generateId(),
      name: t('asset_type'),
      paramName: 'consumable_allocation_asset_type',
      vuexOptionKey: 'assetTypes',
      paramType: 'variable',
      inputType: 'assetType',
      valueType: 'long',
      exclusive: true,
      showOnSupportPortal: true,
      operators: [...operatorMaps.list],
    },
    {
      key: generateId(),
      name: t('status'),
      paramName: 'statusId',
      inputType: 'dropdown',
      valueType: 'long',
      vuexOptionKey: `${Constants.ASSET}Status`,
      exclusive: true,
      showOnSupportPortal: true,
      operators: [...operatorMaps.list],
    },
    {
      key: generateId(),
      name: t('location'),
      paramName: 'locationId',
      vuexOptionKey: 'locationOptions',
      paramType: 'variable',
      inputType: 'location',
      valueType: 'long',
      exclusive: true,
      showOnSupportPortal: true,
      operators: [...operatorMaps.list],
    },
    {
      key: generateId(),
      name: t('department'),
      paramName: 'departmentId',
      vuexOptionKey: 'departmentOptions',
      paramType: 'variable',
      inputType: 'department',
      valueType: 'long',
      exclusive: true,
      showOnSupportPortal: true,
      operators: [...operatorMaps.list],
    },
    {
      key: generateId(),
      name: t('quantity_issued'),
      paramName: 'quantity',
      inputType: 'number',
      valueType: 'long',
      allowDecimal: false,
      exclusive: true,
      showOnSupportPortal: true,
      operators: [...operatorMaps.number],
    },
    {
      key: generateId(),
      name: t('issued_on'),
      paramName: 'issuedDate',
      inputType: 'createdTime',
      allowTime: true,
      valueType: 'long',
      exclusive: true,
      showOnSupportPortal: true,
      operators: buildDateOperators(true),
    },
  ]
}

const availableSearchSources = () => {
  if (props.fixedSearchParams.length > 0) {
    return props.fixedSearchParams
  }
  if (props.moduleName === Constants.ASSET_CONSUMABLE && props.isAllocationContext) {
    return buildConsumableAllocationSearchSources()
  }
  return getSearchSources(props.moduleName, customFields.value, searchBarContext.supportData)
}

const notifyParent = () => {
  isCriteriaChanged.value = true
  emit('change', transformSearchCriteriasForServer(props.moduleName, value.value))
}

const handleSaveSearch = (search, saveAs = false) => {
  const params = {
    ...search,
    attributes: props.searchAttributes,
    qualification: value.value,
    id:
      selectedSearch.value && selectedSearch.value.canUpdate ? selectedSearch.value.id : undefined,
  }
  let methodName = `${props.moduleName}${params.id ? 'UpdateSearch' : 'AddSearch'}`
  if (saveAs) {
    methodName = `${props.moduleName}AddSearch`
  }

  if (methodName === `${props.moduleName}AddSearch`) {
    pageStore.addSearch(props.moduleName, params)
  } else if (methodName === `${props.moduleName}UpdateSearch`) {
    pageStore.updateSearch(props.moduleName, params)
  }
}

const resetSearch = (notifyParentFlag = true) => {
  value.value = props.defaultValue
  // Update the previous value tracker to prevent watcher from re-triggering
  previousDefaultValue = props.defaultValue
  if (notifyParentFlag) {
    notifyParent()
  }
  nextTick(() => {
    if (props.persistCriteria) {
      pageStore.setDirty(pageKey.value, false)
    }
    isCriteriaChanged.value = false
  })
}

const handleNewQualificationSelected = (v) => {
  const finalCriteria = { ...v }
  // if boolean value and not touched then set to false
  if (v.valueType === 'boolean' && v.value === undefined) {
    finalCriteria.value = false
  }
  value.value = [...value.value, finalCriteria]
  currentSelectedSourceParam.value = undefined
  notifyParent()
}

const handleNewAdvancedQualificationSelected = (v) => {
  handleNewQualificationSelected(v)
  currentSelectedAdvancedSourceParam.value = undefined
}

const addKeyword = (keyword) => {
  handleNewQualificationSelected({
    keyword,
    value: keyword,
    valueType: 'keyword',
  })
}

const updateQualification = (qualification, index) => {
  value.value = [
    ...value.value.slice(0, index),
    { ...qualification },
    ...value.value.slice(index + 1),
  ]
  notifyParent()
}

const removeQualification = (index) => {
  if (value.value.length >= 1) {
    value.value = [...value.value.slice(0, index), ...value.value.slice(index + 1)]
    notifyParent()
  }
}

const getSourceFromParam = (paramName) => {
  if (!paramName) {
    return {
      valueType: 'keyword',
    }
  }
  return allSources.value.find((s) => s.paramName === paramName) || {}
}

const sourceSelected = (source) => {
  if (!source) {
    return
  }
  if (source.keyword) {
    value.value = [...value.value, { ...source, value: source.keyword, valueType: 'keyword' }]
    notifyParent()
    paramSelectorKey.value++
    return
  }
  currentSelectedSourceParam.value = source.paramName
}

const advancedSourceSelected = (source) => {
  if (!source) {
    return
  }
  currentSelectedSourceParam.value = undefined
  currentSelectedAdvancedSourceParam.value = source.paramName
}

const sourceCancelled = () => {
  currentSelectedSourceParam.value = undefined
}

const advancedSourceCancelled = () => {
  currentSelectedAdvancedSourceParam.value = undefined
  currentSelectedSourceParam.value = undefined
}

const transformSources = (sources) => {
  if (props.fixedSearchParams.length) {
    return props.fixedSearchParams.map((source) => {
      if (source.vuexOptionKey) {
        const vuexKey = source.vuexOptionKey.replace('{moduleName}', props.moduleName)
        const vuexOptions = (searchBarContext && searchBarContext[vuexKey]) || []
        source.options = vuexOptions
      }
      return source
    })
  }
  return sources
    .filter((source) => filteredExcludeSearchParams.value.indexOf(source.paramName) === -1)
    .concat(props.additionSearchParams)
    .map((source) => {
      if (source.vuexOptionKey) {
        const vuexKey = source.vuexOptionKey.replace('{moduleName}', props.moduleName)
        // Try direct array first (Vue2 pattern), then dynamic resolver
        let vuexOptions = (searchBarContext && searchBarContext[vuexKey]) || []
        if (
          (!vuexOptions || !Array.isArray(vuexOptions) || !vuexOptions.length) &&
          searchBarContext &&
          typeof searchBarContext.getOptionsForKey === 'function'
        ) {
          vuexOptions = searchBarContext.getOptionsForKey(vuexKey) || []
        }
        const base = Array.isArray(source.options) ? source.options : []
        const add = Array.isArray(vuexOptions) ? vuexOptions : []
        // robust dedupe by key/id/value
        const merged = base.concat(add)
        const seen = new Set()
        const deduped = []
        merged.forEach((o) => {
          const k = o && (o.key ?? o.id ?? o.value ?? JSON.stringify(o))
          if (seen.has(k)) return
          seen.add(k)
          deduped.push(o)
        })
        source.options = deduped
      }

      return source
    })
}

// Watchers
// Use deep comparison to prevent infinite loops when defaultValue is a new array reference
// with the same content (e.g., `[]` recreated on every render)
// This is the key difference from Vue 2: Vue 3's watch fires on reference change,
// while Vue 2's watcher had implicit shallow comparison caching
watch(
  () => props.defaultValue,
  (newValue) => {
    // Only trigger resetSearch if the value actually changed (deep comparison)
    if (!IsEqual(newValue, previousDefaultValue)) {
      previousDefaultValue = newValue
      resetSearch(props.shouldNotifyOnDefaultChange)
    }
  }
)

watch(currentSelectedSourceParam, (newValue) => {
  if (!newValue) {
    nextTick(() => {
      const paramSelectorRef = paramSelector.value
      if (paramSelectorRef) {
        paramSelectorRef.focusOnInput()
      }
    })
  }
})

watch(value, (newValue) => {
  const advanceSources = []
  newValue.forEach((v) => {
    if (v.qualContext && v.description) {
      const advancedSource = JSON.parse(v.description)
      if (advancedSource.customFieldType === 'dependent') {
        const o = buildHierarchy(advancedSource.options)
        advancedSource.options = o
      }
      if (!allSources.value.find((s) => s.paramName === advancedSource.paramName)) {
        advanceSources.push({
          ...(advancedSource || {}),
          hidden: true,
        })
      }
    }
  })
  allSources.value = [...allSources.value, ...(advanceSources || [])]
})

// Lifecycle
// Initialization (runs during setup, equivalent to Vue 2's created() hook).
// This MUST run before child components mount so that allSources is populated
// when ValueSelector's immediate watcher fires to fetch option display names
// (requester, product, vendor, etc.).
searchBarContext.getSupportData()
if (!props.onlyKeywords) {
  allSources.value = transformSources(availableSearchSources())
  const vuexOptionSources = allSources.value.filter((s) => s.vuexOptionKey)

  // Re-compute sources when async supportData arrives (getSupportData is fire-and-forget)
  watch(
    () => searchBarContext.supportData,
    () => {
      allSources.value = transformSources(availableSearchSources())
    }
  )

  // transformSources bakes the exclusions in, so a caller re-deriving them (e.g. the
  // support portal refetching its config) needs the list rebuilt.
  watch(filteredExcludeSearchParams, () => {
    allSources.value = transformSources(availableSearchSources())
  })

  // Watch for searchBarContext data changes
  vuexOptionSources.forEach(({ vuexOptionKey }) => {
    const interpolatedKey = vuexOptionKey.replace('{moduleName}', props.moduleName)
    // Since searchBarContext properties are getters proxying to computed refs,
    // accessing them inside the watch source function will track dependencies.
    watch(
      () => searchBarContext[interpolatedKey],
      () => {
        allSources.value = transformSources(availableSearchSources())
      }
    )
  })
}

// Lifecycle - popup manager registration (needs component to be mounted)
onMounted(() => {
  const sourceFunctionAvailable = (popupManagerData) => {
    return popupManagerData.some((item) => Object.hasOwn(item, 'destroySearchPopover'))
  }

  const popupManagerMethods = popupContext.additionalMethods

  if (
    popupManagerMethods &&
    Array.isArray(popupManagerMethods) &&
    !sourceFunctionAvailable(popupManagerMethods)
  ) {
    popupContext.additionalMethods.push({
      destroySearchPopover: sourceCancelled,
    })
  }
})

// Expose methods
defineExpose({
  addKeyword,
  resetSearch,
})
</script>

<style lang="less" scoped>
.search-container {
  min-height: 30px;
  background-color: var(--page-background-color);
  border-color: var(--border-color);
  border-width: 1px;

  padding-left: 0.5rem;
  padding-right: 0.5rem;
  border-style: solid;
  border-radius: 4px;

  .internal-search-box {
    flex: 1 1 0%;
    .@{ant-prefix}-tag {
      margin-top: 0.25rem;
      margin-bottom: 0.25rem;
      display: flex;
    }
  }

  .save-search,
  .clear-search {
    color: @neutral-light;
  }
}
</style>
