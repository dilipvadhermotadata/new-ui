<template>
  <div>
    <MRow :gutter="0">
      <MCol :size="12">
        <MRow>
          <MCol :size="6">
            <FlotoFormItem
              rules="required|nonzero"
              :label="t('module')"
              :model-value="formData.moduleName"
            >
              <FlotoModuleSelector
                v-model="formData.moduleName"
                as-dropdown
                :available-modules="moduleOptions"
                @update:model-value="handleModuleChange"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <FlotoContentLoader :loading="loading" :height="100">
          <FlotoFormItem :label="tc('condition')">
            <IfElseList
              ref="qualificationListRef"
              :model-value="formData.qualifications"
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
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { getSupportDataApi } from '@modules/workflow/workflow-api'
import { customFieldAttributesModuleName } from '@modules/asset/helpers/asset-custom-fields'
import { getAssetTypeSystemName } from '@modules/asset/helpers/asset-type'
import IfElseList from '../../if_else/if-else-list.vue'

defineOptions({ name: 'ModuleRelationActionInput' })

const props = defineProps({
  modelValue: { type: Object, default: undefined },
})

const emit = defineEmits(['update:modelValue', 'description-change'])

const { t, tc } = useI18n()

const qualificationListRef = ref(null)
const supportData = ref({})
const loading = ref(false)

const moduleOptions = [
  constants.ASSET_HARDWARE,
  constants.ASSET_SOFTWARE,
  constants.ASSET_NON_IT,
  constants.CMDB,
]

const formData = computed({
  get() {
    return props.modelValue
  },
  set(value) {
    emit('update:modelValue', value)
  },
})

const qualificationOptions = computed(() => {
  return (supportData.value || {}).qualifications || []
})

const moduleName = computed(() => {
  return customFieldAttributesModuleName(formData.value?.moduleName)
})

const availableAssetType = computed(() => {
  return getAssetTypeSystemName[formData.value?.moduleName]
})

watch(
  () => formData.value?.moduleName,
  (newValue) => {
    if (newValue) {
      getSupportDataFn(newValue)
    }
  },
  { immediate: true }
)

function handleModuleChange(value) {
  setDescriptionValue()
  resetQualification()
}

function resetQualification() {
  formData.value = {
    ...formData.value,
    qualifications: {
      groups: [],
      operators: [],
    },
  }
}

function handleChange(value) {
  formData.value = {
    ...formData.value,
    qualifications: value,
  }
}

function getSupportDataFn() {
  loading.value = true
  getSupportDataApi(formData.value.moduleName).then((data) => {
    supportData.value = Object.freeze(data)
    loading.value = false
  })
}

function setDescriptionValue() {
  const relationDescription = t('add_relation_to_module', { module: tc(formData.value.moduleName) })
  emit('description-change', relationDescription)
}
</script>
