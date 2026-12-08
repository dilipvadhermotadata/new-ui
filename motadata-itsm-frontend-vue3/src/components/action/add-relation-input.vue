<template>
  <div>
    <MRow :gutter="0">
      <MCol :size="12">
        <MRow>
          <MCol :size="6">
            <FlotoFormItem
              v-model="formData.moduleName"
              rules="required|nonzero"
              :label="t('module')"
            >
              <FlotoModuleSelector
                v-model="formData.moduleName"
                as-dropdown
                :available-modules="moduleOptions"
                @update:model-value="handleChange"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <FlotoContentLoader :loading="loading" :height="100">
          <FlotoFormItem
            v-model="formData.qualifications"
            :label="tc('condition')"
            rules="required_qualification"
          >
            <QualificationList
              ref="qualificationList"
              v-model="formData.qualifications"
              :module-name="moduleName"
              :sub-module-name="formData.moduleName"
              :operators="(formData.qualifications || {}).operators || []"
              :qualification-options="qualificationOptions"
              :available-asset-type="availableAssetType"
              @update:model-value="handleChange"
            />
          </FlotoFormItem>
        </FlotoContentLoader>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { ref, computed, watch, reactive } from 'vue'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { getSupportDataApi } from '@/modules/workflow/workflow-api'
import QualificationList from '@/components/qualification/qualification-list.vue'
import { customFieldAttributesModuleName } from '@/modules/asset/helpers/asset-custom-fields'
import { getAssetTypeSystemName } from '@/modules/asset/helpers/asset-type'

defineOptions({ name: 'AddRelationForm' })

const props = defineProps({
  modelValue: { type: Object, default: undefined },
})

const emit = defineEmits(['update:modelValue', 'updateRelationDescription'])

const { t, tc } = useI18n()
const qualificationList = ref(null)

const moduleOptions = [
  constants.ASSET_HARDWARE,
  constants.ASSET_SOFTWARE,
  constants.ASSET_NON_IT,
  constants.CMDB,
]

const supportData = ref({})
const loading = ref(false)

// Initialize formData BEFORE the watch (equivalent of Vue 2 created())
const value = props.modelValue || {}
const qualifications = value.qualifications || {}
const formData = reactive({
  moduleName: value.moduleName,
  qualifications: {
    groups: qualifications.groups || [],
    operators: qualifications.operators || [],
  },
})

const qualificationOptions = computed(() => {
  return (supportData.value || {}).qualifications || []
})

const moduleName = computed(() => {
  return customFieldAttributesModuleName(formData.moduleName)
})

const availableAssetType = computed(() => {
  return getAssetTypeSystemName[formData.moduleName]
})

// Watch AFTER formData is initialized (matches Vue 2 created → watch order)
watch(
  () => formData.moduleName,
  (newValue, oldValue) => {
    if (newValue) {
      if (!props.modelValue?.guid || oldValue) {
        resetQualification()
        setDescriptionValue()
      }
      getSupportData(newValue)
    }
  },
  { immediate: true }
)

function resetQualification() {
  formData.qualifications = {
    groups: [],
    operators: [],
  }
}

function handleChange() {
  emit('update:modelValue', { ...(props.modelValue || {}), ...formData })
}

function getSupportData(moduleNameValue) {
  loading.value = true
  getSupportDataApi(moduleNameValue || formData.moduleName).then((data) => {
    supportData.value = Object.freeze(data)
    loading.value = false
  })
}

function setDescriptionValue() {
  const relationDescription = tc('add_relation_to_module', { module: tc(formData.moduleName) })
  emit('updateRelationDescription', relationDescription)
}
</script>
