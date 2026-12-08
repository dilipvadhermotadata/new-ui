<template>
  <FlotoContentLoader :loading="loading" skeleton="form" class="flex flex-col flex-1 h-full">
    <FlotoForm ref="formRef" class="flex flex-col flex-1 pb-4" @submit="handleSubmit">
      <MRow :gutter="0" class="px-4">
        <MCol :lg="8" :sm="10" auto-size>
          <FlotoFormItem
            id="name-input"
            v-model="template.name"
            :placeholder="t('template_name')"
            :label="t('template_name')"
            rules="required|short_text"
          />
          <FlotoFormItem
            v-if="isAsset || assetMovementModel"
            id="asset-type"
            :label="tc('asset_type')"
            rules="required|nonzero"
            v-model="template.assetTypeId"
          >
            <FlotoAssetTypePicker
              v-model="template.assetTypeId"
              :available-flat-asset-type="
                assetMovementModel
                  ? [
                      getAssetTypeSystemName[Constants.ASSET_HARDWARE],
                      getAssetTypeSystemName[Constants.ASSET_NON_IT],
                    ]
                  : []
              "
              :disabled="template.id"
              :system-name="
                assetMovementModel
                  ? getAssetTypeSystemName[Constants.ASSET_HARDWARE]
                  : availableAssetType
              "
              :available-asset-type="
                assetMovementModel
                  ? [
                      getAssetTypeSystemName[Constants.ASSET_HARDWARE],
                      getAssetTypeSystemName[Constants.ASSET_NON_IT],
                    ]
                  : availableAssetType
              "
              as-input
              mandatory
            />
          </FlotoFormItem>
          <FlotoFormItem
            v-if="isCmdb"
            id="ci-type"
            :label="tc('ci_type')"
            rules="required|nonzero"
            v-model="template.ciTypeId"
          >
            <FlotoCITypePicker
              v-model="template.ciTypeId"
              :disabled="template.id"
              as-input
              mandatory
            />
          </FlotoFormItem>
          <FlotoFormItem
            v-if="isRequest || isServiceCatalog"
            id="visibility"
            :label="t('template_visbility')"
            rules="required"
            v-model="template.visibility"
          >
            <MRadioGroup
              v-model="template.visibility"
              :options="portalOptions"
              :disabled="!!template.id"
              as-button
            />
          </FlotoFormItem>
          <FlotoFormItem
            v-if="assetMovementModel"
            id="asset-movement"
            :label="tc('asset_movement')"
            rules="required|nonzero"
            v-model="template.movementType"
          >
            <AssetMovementTypePicker
              v-model="template.movementType"
              :disabled="template.id"
              as-input
            />
          </FlotoFormItem>
          <FlotoFormItem
            id="description-input"
            v-model="template.description"
            :label="t('template_description')"
            :placeholder="t('template_description')"
            type="textarea"
          />
          <FlotoFormItem
            id="pritn-format-input"
            :label="t('print_format')"
            rules="required"
            style="position: relative"
            v-model="template.content"
          >
            <KeywordSelector
              ref="contentKeywordPopup"
              :available-keywords="availableKeywords"
              :module-name="moduleName"
              placement="bottom"
              @selected="insertKeywordForContent"
              @hide="contentKeywordSelectorHide"
            />
            <div class="inline-block w-full">
              <FlotoRichEditor
                :key="renderCount"
                ref="templateFormat"
                v-model="template.content"
                :min-rows="25"
                :placeholder="t('print_format')"
                :disallowed-extensions="['font-family']"
              />
            </div>
          </FlotoFormItem>
          <FlotoFormItem
            v-if="props.moduleName !== Constants.ASSET_CONSUMABLE"
            id="placeholder-configure"
            :label="t('placeholder_configuration')"
          >
            <PlaceholderConfigureInput
              v-model="template.configurableKeywordList"
              :module-name="moduleName"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <template v-slot:submit>
        <span />
      </template>
    </FlotoForm>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import GroupBy from 'lodash/groupBy'
import { useI18n } from '@/composables/useI18n'
import { getAssetTypeSystemName } from '@/modules/asset/helpers/asset-type'
import { useAssetTypeMethods } from '@/state/asset-type/helpers'
import { useCiTypeMethods } from '@/state/ci-type'
import KeywordSelector from '@/components/email-keywords/keyword-selector.vue'
import {
  getServiceCatalogKeywordsApi,
  getPrintTemplateKeywordsApi,
  TransformKeyword,
} from '@/state/keyword/api'
import AssetMovementTypePicker from '@/components/data-picker/asset-movement-type-picker.vue'
import PlaceholderConfigureInput from '@/components/placeholder-configure/placeholder-configure-input.vue'
import Constants from '@/constants'

defineOptions({ name: 'PrintTemplateForm' })

const props = defineProps({
  defaultValue: {
    type: Object,
    default() {
      return {}
    },
  },
  assetMovementModel: { type: Boolean, default: false },
  moduleName: { type: String, required: true },
  parentId: {
    type: Number,
    default: undefined,
  },
})

const emit = defineEmits(['save'])

const { t, tc } = useI18n()
const { fetchAssetTypes } = useAssetTypeMethods()
const { fetchCiTypes } = useCiTypeMethods()

const contentKeywordPopup = ref(null)
const templateFormat = ref(null)
const formRef = ref(null)
const renderCount = ref(1)
const template = ref({ ...props.defaultValue })
const availableKeywords = ref({})
const placeholderOptions = ref([])
const loading = ref(true)

const isAsset = computed(() => {
  return (
    [
      Constants.ASSET_HARDWARE,
      Constants.ASSET_SOFTWARE,
      Constants.ASSET_NON_IT,
      Constants.ASSET_CONSUMABLE,
    ].indexOf(props.moduleName) >= 0
  )
})

const isCmdb = computed(() => props.moduleName === Constants.CMDB)

const isRequest = computed(() => props.moduleName === Constants.REQUEST)

const isServiceCatalog = computed(() => props.moduleName === Constants.SERVICE_CATALOG)

const availableAssetType = computed(() => {
  return getAssetTypeSystemName[props.moduleName] || undefined
})

const portalOptions = computed(() => [
  { value: 'technician_portal', text: tc('technician_portal') },
  { value: 'support_portal', text: tc('support_portal') },
])

// watchers
watch(
  () => template.value.assetTypeId,
  () => {
    handleAssetTypeChange()
  },
  { immediate: true }
)

watch(
  () => template.value.ciTypeId,
  () => {
    handleAssetTypeChange()
  },
  { immediate: true }
)

watch(
  () => template.value.movementType,
  () => {
    handleAssetTypeChange()
  },
  { immediate: true }
)

watch(
  () => props.defaultValue,
  () => {
    template.value = { ...props.defaultValue }
  },
  { deep: true, immediate: true }
)

// created logic
fetchKeywords()

// The type pickers read their names from these stores, and the form is reachable
// directly by URL, so it can't rely on the list having loaded them. Both no-op
// once loaded.
if (isCmdb.value) {
  fetchCiTypes()
} else if (isAsset.value || props.assetMovementModel) {
  fetchAssetTypes()
}

function handleAssetTypeChange() {
  // The type is locked on edit, so a change there is the CI picker's mandatory default
  // filling a type the server never returned — clearing would wipe the saved format.
  if (!template.value.id) {
    template.value = {
      ...template.value,
      content: '',
    }
    renderCount.value++
  }
  fetchKeywords()
}

function insertKeywordForContent(keyword) {
  templateFormat.value.addContentAtCurrentPosition(keyword.keyword)
}

function contentKeywordSelectorHide() {
  templateFormat.value.focus()
}

function handleSubmit() {
  emit('save', template.value)
}

function submit() {
  formRef.value?.submit()
}

defineExpose({ submit })

function fetchKeywords() {
  if (props.moduleName === Constants.SERVICE_CATALOG && props.parentId) {
    getServiceCatalogKeywordsApi(props.parentId, {
      definedPropertyType: 'print_template_type',
    }).then((data) => {
      loading.value = false
      availableKeywords.value = data.keywords
    })
  } else {
    getPrintTemplateKeywordsApi(
      props.assetMovementModel
        ? `assetmovement/${template.value.movementType || props.moduleName}`
        : props.moduleName,
      undefined,
      (!props.assetMovementModel &&
        (isCmdb.value ? template.value.ciTypeId : template.value.assetTypeId)) ||
        null,
      {
        definedPropertyType: 'print_template_type',
      }
    ).then((data) => {
      loading.value = false
      const keyword = data.keywords.map((d) => ({
        groupName: d.groupName,
        displayName: d.displayName,
        customFieldType: d.fieldType,
        model: d.model,
        ...(d.fieldType
          ? {
              keyword:
                d.groupName === 'Purchase Price Custom Fields'
                  ? `{#custom.${d.model}.price.${d.displayName}#}`
                  : `{#custom.${d.model}.${d.displayName}#}`,
            }
          : { keyword: d.keyword }),
      }))
      availableKeywords.value = GroupBy(keyword.map(TransformKeyword), 'group')
    })
  }
}
</script>
