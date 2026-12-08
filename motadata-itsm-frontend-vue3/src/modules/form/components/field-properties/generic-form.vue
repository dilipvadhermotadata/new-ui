<template>
  <div class="px-2">
    <MRow v-if="moduleName === Constants.USER_SURVEY">
      <MCol :size="12">
        <FlotoFormItem
          v-model="modelValue.question"
          auto-focus
          :label="t('question')"
          :placeholder="t('question')"
          rules="required|max:500"
          type="textarea"
        />
      </MCol>
    </MRow>
    <MRow v-else>
      <MCol :size="6">
        <FlotoFormItem
          v-model="modelValue.title"
          auto-focus
          :label="t('name')"
          :placeholder="t('name')"
          rules="required|short_text"
          :disabled="modelValue.isSystemField && modelValue.canEditName !== true"
        />
      </MCol>
      <MCol v-if="!hideHintText" :size="6">
        <FlotoFormItem
          v-model="modelValue.attributes.placeholder"
          :label="t('hint_text')"
          :placeholder="t('hint_text')"
        />
      </MCol>
      <MCol v-if="moduleName === Constants.ASSET_MOVEMENT" :size="6">
        <FlotoFormItem
          v-model="modelValue.attributes.movementType"
          rules="required"
          :label="t('movement_type', 2)"
        >
          <AssetMovementTypePicker
            v-model="modelValue.attributes.movementType"
            as-input
            multiple
            searchable
            :placeholder="t('movement_type', 2)"
          />
        </FlotoFormItem>
      </MCol>
      <MCol
        v-if="
          excludeFromAiFields.indexOf(modelValue.type) === -1 &&
          showAiFields &&
          excludeSystemAIFields.paramName.indexOf(modelValue.paramName) === -1 &&
          excludeSystemAIFields.inputType.indexOf(modelValue.inputType) === -1
        "
        :size="6"
      >
        <FlotoFormItem
          v-model="modelValue.description"
          :label="t('description')"
          :placeholder="t('description')"
          rules="subject"
        />
      </MCol>
      <slot name="additional-fields" />
    </MRow>
    <slot />
    <!-- <AssetAdditionalFields
      v-if="moduleName === Constants.ASSET"
      v-model="modelValue.attributes"
      :disable="Boolean(modelValue.id)"
    /> -->
    <MDivider />
    <slot name="appearance-header">
      <!-- <h4 class="text-primary">
        {{ t('appearance') }}
      </h4> -->
    </slot>
    <slot name="appearance">
      <!-- <MRow>
        <MCol>
          <FlotoFormItem
            v-model="modelValue.attributes.inputWidth"
            type="number"
            :max="100"
            :min="40"
            :step="10"
            style="max-width: 200px"
            :precision="0"
            :formatter="(value) => `${value}%`"
            :parser="(value) => value.replace('%', '')"
            rules="required"
            :label="t('input_width')"
            :placeholder="t('input_width')"
          />
        </MCol>
      </MRow>
      <MDivider /> -->
    </slot>
    <!-- <h4 v-if="!hideRequired" class="text-primary">
      {{ t('behaviour') }}
    </h4> -->
    <template
      v-if="
        (useOnPortal.indexOf(moduleName) >= 0 &&
          ['templateId', 'transitionModelId'].indexOf(modelValue.paramName) === -1) ||
        modelValue.type === 'transition_model'
      "
    >
      <MRow>
        <MCol
          v-if="
            hideRequesterSection.indexOf(modelValue.inputType) === -1 &&
            modelValue.inputType !== 'transition_model'
          "
          :size="6"
        >
          <h6>{{ t('requester') }}</h6>
          <MRow class="my-3">
            <MCol>
              <MCheckbox
                v-model:checked="modelValue.useOnPortal"
                :disabled="
                  disabledSystemFields.indexOf(modelValue.paramName) >= 0 ||
                  Boolean(modelValue.sectionId)
                "
              >
                {{ t('view') }}
              </MCheckbox>
            </MCol>
          </MRow>
          <MRow
            v-if="
              modelValue.useOnPortal && !(disabledSystemFields.indexOf(modelValue.paramName) >= 0)
            "
          >
            <MCol>
              <FlotoFormItem :label="t('requester_group_access_level')">
                <FlotoRequesterGroupPicker
                  v-model="modelValue.requesterGroups"
                  :disabled="Boolean(modelValue.sectionId)"
                  as-input
                  allow-clear
                  multiple
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow
            v-if="
              (alwaysEditableSystemFields.indexOf(modelValue.paramName) === -1 &&
                !hideRequesterCanEdit) ||
              modelValue.type === 'transition_model'
            "
            class="my-3"
          >
            <MCol>
              <MCheckbox
                v-model:checked="modelValue.requesterCanEdit"
                :disabled="disableRequesterEditRequiredCheckbox"
              >
                {{ t('edit') }}
              </MCheckbox>
            </MCol>
          </MRow>
          <MRow v-if="!hideRequired" class="my-3">
            <MCol>
              <MCheckbox
                v-model:checked="modelValue.requesterRequired"
                :disabled="
                  disabledRequiredCheckbox ||
                  (hideRequesterCanEdit
                    ? disableRequesterEditRequiredCheckbox
                    : !modelValue.requesterCanEdit)
                "
              >
                {{ t('required') }}
              </MCheckbox>
            </MCol>
          </MRow>
        </MCol>
        <MCol :size="6">
          <h6 v-if="!hideRequired">{{ t('technician') }}</h6>
          <MRow v-if="!hideRequired" class="my-3">
            <MCol>
              <MCheckbox v-model:checked="modelValue.required" :disabled="disabledRequiredCheckbox">
                {{ t('required') }}
              </MCheckbox>
            </MCol>
          </MRow>
        </MCol>
      </MRow>
    </template>
    <template v-else>
      <MRow v-if="!hideRequired" class="my-3">
        <MCol>
          <MCheckbox v-model:checked="modelValue.required" :disabled="disabledRequiredCheckbox">
            {{ t('required') }}
          </MCheckbox>
        </MCol>
      </MRow>
    </template>
    <MRow
      v-if="
        (hideSupportedFields && hideSupportedFields.indexOf(modelValue.paramName) >= 0) ||
        modelValue.type === 'transition_model'
      "
    >
      <MCol>
        <MDivider
          v-if="
            (useOnPortal.indexOf(moduleName) >= 0 &&
              ['templateId', 'transitionModelId'].indexOf(modelValue.paramName) === -1) ||
            modelValue.type === 'transition_model'
          "
        ></MDivider>
        <MCheckbox
          v-model:checked="modelValue.markAsHidden"
          :disabled="disabledMarkAsHiddenCheckbox"
        >
          {{ t('hide') }}
        </MCheckbox>
      </MCol>
    </MRow>
    <MDivider
      v-if="
        (showSystemManagedField &&
          [Constants.REQUEST, Constants.SERVICE_CATALOG].indexOf(moduleName) >= 0) ||
        ([Constants.REQUEST, Constants.SERVICE_CATALOG].indexOf(moduleName) >= 0 &&
          enabledGdprCompliance &&
          piiMarkSupportedSystemCustomFields.indexOf(modelValue.inputType) >= 0)
      "
    />
    <MRow
      v-if="
        showSystemManagedField &&
        [
          Constants.REQUEST,
          Constants.SERVICE_CATALOG,
          Constants.ASSET,
          Constants.SOFTWARE_LICENSE,
        ].indexOf(moduleName) >= 0
      "
      class="my-3"
    >
      <MCol>
        <MCheckbox
          v-model:checked="modelValue.attributes.systemManagedField"
          :disabled="disableSystemManagedFieldCheckbox"
        >
          {{ t('system_managed_field') }}
        </MCheckbox>
      </MCol>
    </MRow>
    <MRow
      v-if="
        [Constants.USER, Constants.REQUEST, Constants.SERVICE_CATALOG].indexOf(moduleName) >= 0 &&
        enabledGdprCompliance &&
        piiMarkSupportedSystemCustomFields.indexOf(modelValue.inputType) >= 0
      "
      class="mb-3"
    >
      <MCol>
        <MCheckbox
          v-model:checked="modelValue.pii"
          :disabled="modelValue.id && modelValue.isSystemField"
        >
          {{ t('pii') }}
        </MCheckbox>
      </MCol>
    </MRow>
    <MRow
      v-if="
        [Constants.CHANGE, Constants.RELEASE].indexOf(moduleName) >= 0 && !modelValue.isSystemField
      "
    >
      <MCol :size="6">
        <FlotoFormItem
          :label="t('value_stage', { value: t(moduleName) })"
          :placeholder="t('select')"
        >
          <ChangeStagePicker
            v-model="modelValue.stage"
            :module-name="moduleName"
            :disabled="Boolean(modelValue.sectionId)"
          />
        </FlotoFormItem>
      </MCol>
    </MRow>
    <MRow
      v-if="
        excludeFromAiFields.indexOf(modelValue.type) === -1 &&
        showAiFields &&
        excludeSystemAIFields.paramName.indexOf(modelValue.paramName) === -1 &&
        excludeSystemAIFields.inputType.indexOf(modelValue.inputType) === -1
      "
    >
      <MCol>
        <MDivider v-if="!(showSystemManagedField || enabledGdprCompliance)"></MDivider>
        <MCheckbox
          v-model:checked="modelValue.aiManagedField"
          :disabled="disabledSystemFields.indexOf(modelValue.paramName) >= 0"
        >
          {{ t('ai_accessible') }}

          <MTooltip>
            <template #trigger>
              <MIcon name="info-circle" class="ml-1 text-primary" />
            </template>
            {{ t('ai_managed_field_info') }}
          </MTooltip>
        </MCheckbox>
      </MCol>
    </MRow>
    <slot name="behaviour" />
    <slot name="additional-content" />
    <MDivider />
    <!-- <MRow>
      <MCol :size="6">
        <FlotoFormItem
          :label="`${t('event_name_to_run_script')}`"
          :rules="{ required: modelValue.scriptId }"
        >
          <MRadioGroup
            v-model="modelValue.scriptEvent"
            as-button
            :options="scriptEventOptions"
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="6">
        <FlotoFormItem :label="`${t('script_to_run')}`">
          <FlotoDropdownPicker
            v-model="modelValue.scriptId"
            as-input
            allow-clear
            :options="scriptOptions"
          />
        </FlotoFormItem>
      </MCol>
    </MRow> -->
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { usePreferenceStore } from '@state/preference/preferenceStore'
import { useLicenseStore } from '@state/license/licenseStore'
import ChangeStagePicker from '@components/data-picker/change-stage-picker.vue'
import AssetMovementTypePicker from '@components/data-picker/asset-movement-type-picker.vue'
// import AssetAdditionalFields from './asset-additional-fields.vue'
import {
  disabledSystemFieldsBehaviour,
  useOnPortalEnabledModules,
  hideRequesterSection,
  alwaysEditableSystemFields,
  excludeFromAiFields,
  piiMarkSupportedSystemCustomFields,
  excludeSystemAIFields,
} from '@data/form'
import { searchCustomScriptApi } from '../../custom-script-api'

defineOptions({
  name: 'GenericForm',
})

// Props
const props = defineProps({
  modelValue: { type: Object, required: true },
  inProgress: { type: Boolean, required: false, default: false },
  hideHintText: { type: Boolean, required: false, default: false },
  showSystemManagedField: { type: Boolean, required: false, default: false },
  hideRequired: { type: Boolean, required: false, default: false },
  hideRequesterCanEdit: { type: Boolean, required: false, default: false },
  hideUseOnPortal: { type: Boolean, required: false, default: false },
  moduleName: { type: String, required: true },
  hideSupportedFields: {
    type: Array,
    default() {
      return []
    },
  },
  disableRequiredSection: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['update:modelValue', 'submit', 'cancel'])

// Composables
const { t } = useI18n()
const preferenceStore = usePreferenceStore()
const licenseStore = useLicenseStore()

// Reactive data
const scriptEventOptions = ref([
  { text: t('change'), value: 'change' },
  { text: t('blur'), value: 'blur' },
])

const scriptOptions = ref([])
const disabledSystemFields = ref(disabledSystemFieldsBehaviour)
const disableAssetFields = ref(false)
const hideRequesterSectionData = ref(hideRequesterSection)
const alwaysEditableSystemFieldsData = ref(alwaysEditableSystemFields)
const piiMarkSupportedSystemCustomFieldsData = ref(piiMarkSupportedSystemCustomFields)

// Computed properties from stores
const enabledGdprCompliance = computed(() => preferenceStore.enabledGdprCompliance)
const hasProjectRequesterLicense = computed(() => licenseStore.hasProjectRequesterLicense)

const hasAiLicense = computed(() => {
  return (licenseStore.availableModules || []).indexOf(Constants.AI_STUDIO) >= 0
})

const showAiFields = computed(() => {
  return (
    hasAiLicense.value &&
    [
      Constants.REQUEST,
      Constants.SERVICE_CATALOG,
      Constants.TASK,
      Constants.PROBLEM,
      Constants.CHANGE,
      Constants.RELEASE,
      Constants.ASSET,
      Constants.CMDB,
    ].indexOf(props.moduleName) >= 0
  )
})

// Computed properties
const useOnPortal = computed(() => {
  return useOnPortalEnabledModules.filter((module) => {
    if ([Constants.PROJECT, Constants.TASK].indexOf(module) >= 0) {
      return hasProjectRequesterLicense.value
    }
    return true
  })
})

const disableSystemManagedFieldCheckbox = computed(() => {
  let condition =
    Boolean(
      props.modelValue.attributes.assetComponentType &&
      props.modelValue.attributes.assetComponentType.length
    ) ||
    Boolean(
      props.modelValue.attributes.assetPropertyType &&
      props.modelValue.attributes.assetPropertyType.length
    )
  return props.modelValue.required || props.modelValue.requesterRequired || condition
})

const disableRequesterEditRequiredCheckbox = computed(() => {
  if (!props.modelValue.useOnPortal || props.modelValue.attributes.systemManagedField) {
    return true
  }
  return false
})

const disabledRequiredCheckbox = computed(() => {
  let condition =
    Boolean(
      props.modelValue.attributes.assetComponentType &&
      props.modelValue.attributes.assetComponentType.length
    ) ||
    Boolean(
      props.modelValue.attributes.assetPropertyType &&
      props.modelValue.attributes.assetPropertyType.length
    ) ||
    Boolean(
      props.modelValue.attributes.ciPropertyType &&
      props.modelValue.attributes.ciPropertyType.length
    )
  if (
    ([Constants.REQUEST, Constants.SERVICE_CATALOG, Constants.ASSET].indexOf(props.moduleName) >=
      0 &&
      (props.modelValue.attributes.systemManagedField === true ||
        props.modelValue.attributes.systemManagedField === 'true')) ||
    condition
  ) {
    return true
  }
  return (
    disabledSystemFields.value.indexOf(props.modelValue.paramName) >= 0 ||
    props.disableRequiredSection
  )
})

const disabledMarkAsHiddenCheckbox = computed(() => {
  if (props.modelValue.required) {
    return true
  }
  return false
})

// Watchers — use emit instead of direct prop mutation to stay Vue 3 compliant.
// Each watcher emits the full updated modelValue so the parent stays as the
// single source of truth.
watch(
  () => props.modelValue.attributes.assetComponentType,
  (newValue) => {
    if (newValue) {
      emit('update:modelValue', {
        ...props.modelValue,
        required: false,
        attributes: { ...props.modelValue.attributes, systemManagedField: false },
      })
    }
  },
  { immediate: true }
)

watch(
  () => props.modelValue.attributes.assetPropertyType,
  (newValue) => {
    if (newValue) {
      emit('update:modelValue', {
        ...props.modelValue,
        required: false,
        attributes: { ...props.modelValue.attributes, systemManagedField: false },
      })
    }
  },
  { immediate: true }
)

watch(
  () => props.modelValue.useOnPortal,
  (newValue) => {
    if (!newValue) {
      emit('update:modelValue', {
        ...props.modelValue,
        requesterRequired: false,
        requesterCanEdit: false,
      })
    }
  },
  { immediate: true }
)

watch(
  () => props.modelValue.required,
  (newValue) => {
    if (newValue) {
      emit('update:modelValue', { ...props.modelValue, markAsHidden: false })
    }
  },
  { immediate: true }
)

watch(
  () => props.modelValue.requesterCanEdit,
  (newValue) => {
    if (!newValue) {
      emit('update:modelValue', { ...props.modelValue, requesterRequired: false })
    }
  },
  { immediate: true }
)

watch(
  () => props.modelValue.attributes.systemManagedField,
  (newValue) => {
    if (newValue) {
      emit('update:modelValue', { ...props.modelValue, requesterCanEdit: false })
    }
  }
)

// Methods
const fetchAllScriptOptions = () => {
  searchCustomScriptApi({}, 1000, 0).then(
    (data) =>
      (scriptOptions.value = data.items.map((i) => ({
        text: i.name,
        key: i.id,
      })))
  )
}

// Requester groups are fetched by FlotoRequesterGroupPicker itself, only when it renders.
</script>
