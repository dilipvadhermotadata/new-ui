<template>
  <div class="request-signature-action-input">
    <FlotoContentLoader :loading="loading">
      <FlotoFormItem
        :label="t('digital_signature_template')"
        :validation-label="t('digital_signature_template')"
        rules="required"
        v-model="formData.templateConfigId"
      >
        <FlotoDropdownPicker
          v-model="formData.templateConfigId"
          as-input
          searchable
          :placeholder="tc('select')"
          :options="templateOptions"
          @change="handleTemplateChange"
        />
      </FlotoFormItem>
    </FlotoContentLoader>
  </div>
</template>

<script setup>
import { reactive, ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { searchTemplatesApi } from '@/modules/digital-signature/digital-signature-api.js'
import {
  buildFlatQualificationStructure,
  buildRelationalQualificationStructure,
} from '@/data/qualification'

const { t, tc } = useI18n()

defineOptions({ name: 'RequestSignatureActionInput' })

const props = defineProps({
  modelValue: {
    type: Object,
    default: () => ({}),
  },
  moduleName: {
    type: String,
    default: undefined,
  },
})

const emit = defineEmits(['update:modelValue'])

const DEFAULT_OFFSET = 0
const DEFAULT_SIZE = 100

const formData = reactive({
  templateConfigId: props.modelValue.templateConfigId || null,
  ...props.modelValue,
})

const templateOptions = ref([])
const loading = ref(true)

watch(
  () => props.modelValue,
  (val) => {
    if (val && val.templateConfigId !== undefined) {
      formData.templateConfigId = val.templateConfigId
    }
  },
  { deep: true }
)

watch(
  formData,
  () => {
    emit('update:modelValue', { ...formData })
  },
  { deep: true }
)

function fetchTemplates() {
  loading.value = true
  const qualifications = buildFlatQualificationStructure([
    buildRelationalQualificationStructure('enabled', 'equal', true, 'boolean', 'db'),
  ])
  searchTemplatesApi({ ...qualifications, module: props.moduleName }, DEFAULT_SIZE, DEFAULT_OFFSET)
    .then(({ items }) => {
      templateOptions.value = (items || []).map((t) => ({
        key: t.id,
        id: t.id,
        label: t.name || t.label || t.text || String(t.id),
        text: t.name || t.label || t.text || String(t.id),
        value: t.id,
      }))
    })
    .finally(() => {
      loading.value = false
    })
}

function handleTemplateChange(templateConfigId) {
  formData.templateConfigId = templateConfigId
  emit('update:modelValue', { ...formData, templateConfigId })
}

watch(
  () => props.moduleName,
  () => {
    fetchTemplates()
  },
  { immediate: true }
)
</script>
