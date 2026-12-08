<template>
  <MCol>
    <div>
      <small class="text-neutral">{{ t('service_catalog') }}</small>
    </div>
    <ServiceCatalogPicker
      v-model="formData.serviceCatalogId"
      :allow-clear="false"
      v-bind="$attrs"
      as-input
      @selected="handleSelectCatalog"
    />
    <div class="pt-2">
      <small class="text-neutral">{{ t('field') }}</small>
    </div>
    <FlotoDropdownPicker
      :model-value="formData.fieldId"
      v-bind="$attrs"
      searchable
      as-input
      :allow-clear="false"
      :options="fieldOptions"
      @change="handleFieldChange"
      @update:model-value="(value) => (formData.fieldId = value)"
    />
    <ValueInput
      v-if="currentSelectedSource && Object.keys(currentSelectedSource).length"
      advanced-value-input
      :type="currentSelectedSource.inputType"
      :value-type="currentSelectedSource.valueType"
      :placeholder="currentSelectedSource.name"
      :param-name="currentSelectedSource.paramName"
      :options="sourceOptions"
      :custom-field-type="currentSelectedSource.customFieldType"
      v-bind="$attrs"
      :operator="{}"
      :allow-decimal="currentSelectedSource.allowDecimal"
      :allow-time="currentSelectedSource.allowTime"
      :value="undefined"
      :to-value="undefined"
      :operators="currentSelectedSource.operators"
      :module-name="moduleName"
      :source="currentSelectedSource"
      @selected="handleValueSelected"
    />
  </MCol>
</template>

<script setup>
import { ref, computed, inject, watch, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Pick from 'lodash/pick'
import { dependentFieldOptionKeys } from '@data/dependent-field-options'
import { flattenRecursive } from '@data/recursive'
import { useAuthStore } from '@state/auth/authStore'
import { usePageStore } from '@state/page/pageStore'
import { getFormApi } from '@modules/form/form-api'
import ServiceCatalogPicker from '@components/data-picker/service-catalog-picker.vue'
import { getSearchSources } from '../sources'
import ValueInput from '../value-input.vue'
import Constants from '@constants'

defineOptions({
  name: 'ServiceCatalogCustomFiled',
  inheritAttrs: false,
})

// Props
const props = defineProps({
  transformSourcesFn: { type: Function, required: true },
  persistCriteria: { type: Boolean, default: false },
  moduleName: { type: String, required: true },
})

// Emits
const emit = defineEmits(['change'])

// Composables
const { t } = useI18n()
const authStore = useAuthStore()
const pageStore = usePageStore()

// Inject
const searchBarContext = inject('searchBarContext', {})

// Reactive data
const fieldOptions = ref([])
const allCustomFiledSources = ref([])
const formData = ref({})
const searchCriterias = ref([])

// Computed properties from stores
const user = computed(() => authStore.user)
const isPortalLogin = computed(() => authStore.isPortalLogin)

// Computed properties
const value = computed({
  get() {
    if (props.persistCriteria) {
      return pageStore.getPageProperty(props.moduleName, 'searchCriterias') || []
    } else {
      return searchCriterias.value || []
    }
  },
  set(data) {
    if (props.persistCriteria) {
      pageStore.updateSearchCriterias(props.moduleName, data.quals || data)
    } else {
      searchCriterias.value = data.quals || data
    }
  },
})

const currentSelectedSource = computed(() => {
  if (formData.value.fieldId) {
    return allCustomFiledSources.value.find((x) => `${x.paramName}` === `${formData.value.fieldId}`)
  }
  return undefined
})

const sourceOptions = computed(() => {
  const selectedSource = currentSelectedSource.value
  if (!selectedSource) {
    return []
  }

  let options = selectedSource.options || []
  if (selectedSource.customFieldType === 'dropdown' && !selectedSource.fieldReferenceType) {
    options = [{ text: t('none'), key: '', id: '' }, ...options]
  }
  const archivedOpions = searchBarContext.archivedOptionsMap?.[selectedSource.vuexOptionKey]
  if (archivedOpions) {
    options = [...options, ...(archivedOpions || [])]
  }
  if (selectedSource.fieldDetailsOptions && selectedSource.fieldDetailsOptions.length) {
    options = [
      ...options,
      ...selectedSource.fieldDetailsOptions.map((o) => ({
        ...o,
        disabled: true,
      })),
    ]
  }
  return options
})

// Watchers
watch(
  () => formData.value.serviceCatalogId,
  (newValue) => {
    if (newValue) {
      getServiceForm(newValue)
    }
  }
)

// Methods
const handleSelectCatalog = ({ text }) => {
  formData.value = {
    ...formData.value,
    serviceCatalogName: text,
  }
}

const handleValueSelected = ({ operator, value, toValue }) => {
  const selectedSource = currentSelectedSource.value
  if (!selectedSource) return

  const currentSelectedSourceData = {
    ...selectedSource,
    name: `${selectedSource.name} (${formData.value.serviceCatalogName})`,
  }
  if (currentSelectedSourceData.customFieldType === 'dependent') {
    const options = flattenRecursive(currentSelectedSourceData.options)
    currentSelectedSourceData.options = options.map((o) => Pick(o, dependentFieldOptionKeys))
  }
  emit('change', {
    displayName: currentSelectedSourceData.name,
    paramName: currentSelectedSourceData.paramName,
    valueType: currentSelectedSourceData.valueType,
    paramType: currentSelectedSourceData.paramType,
    operator,
    value,
    toValue,
    // add left operand additional params for dependentField is true
    ...(currentSelectedSourceData.inputType === 'dependent' ||
    currentSelectedSourceData.customFieldType === 'dependent'
      ? { leftOperandAdditionalParams: { dependentField: true } }
      : {}),
    qualContext: formData.value.serviceCatalogId,
    description: JSON.stringify(currentSelectedSourceData),
  })
}

const handleFieldChange = (fieldId) => {
  formData.value = {
    ...formData.value,
    fieldId: fieldId,
  }
}

const getServiceForm = (serviceCatalogId) => {
  getFormApi(
    Constants.SERVICE_CATALOG,
    serviceCatalogId,
    {
      archived: true,
    },
    isPortalLogin.value
  ).then((data) => {
    const fields = isPortalLogin.value ? data.fields.filter((f) => f.useOnPortal) : data.fields
    const onlyCustomFileds = true
    allCustomFiledSources.value = props.transformSourcesFn(
      getSearchSources(Constants.REQUEST, fields, searchBarContext.supportData, onlyCustomFileds)
    )
    fieldOptions.value = allCustomFiledSources.value.map((s) => ({
      key: s.paramName,
      text: s.name,
    }))
  })
}

// Lifecycle
onMounted(() => {
  // Initialize if needed
})
</script>
