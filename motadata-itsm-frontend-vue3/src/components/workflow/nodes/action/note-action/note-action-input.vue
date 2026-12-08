<template>
  <div class="note-action-input">
    <FlotoFormItem
      id="note-content"
      rules="required"
      :label="showLabels ? t('noteContent') : ''"
      :validation-label="t('noteContent')"
      :model-value="formData.content"
    >
      <FlotoRichEditor
        v-model="formData.content"
        :available-keywords="availableKeywords"
        :module-name="moduleName"
        :sub-module-name="subModuleName"
        :keyword-placement="keywordPlacement"
      />
    </FlotoFormItem>

    <FlotoFormItem
      id="attachments"
      :label="showLabels ? t('attachments') : ''"
      :validation-label="t('attachments')"
      :model-value="formData.attachments"
    >
      <FlotoFileUploader
        v-model="formData.attachments"
        multiple
        :available-keywords="availableKeywords"
        :module-name="moduleName"
        :sub-module-name="subModuleName"
        :keyword-placement="keywordPlacement"
      />
    </FlotoFormItem>

    <FlotoFormItem
      id="visibility"
      :label="showLabels ? t('visibility') : ''"
      :validation-label="t('visibility')"
      :model-value="formData.visibility"
    >
      <FlotoDropdownPicker
        v-model="formData.visibility"
        as-input
        :placeholder="tc('select')"
        :options="visibilityOptions"
      />
    </FlotoFormItem>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'NoteActionInput' })

const props = defineProps({
  modelValue: { type: Object, required: true },
  showLabels: { type: Boolean, default: false },
  availableKeywords: { type: Array, default: () => [] },
  moduleName: { type: String, default: undefined },
  subModuleName: { type: String, default: undefined },
  keywordPlacement: { type: String, default: 'bottom' },
  fieldActionTypeMap: { type: Object, default: () => ({}) },
  fieldDetailsMap: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()

const formData = ref({
  content: '',
  attachments: [],
  visibility: 'internal',
  ...props.modelValue,
})

const visibilityOptions = [
  { value: 'internal', label: t('internal') },
  { value: 'public', label: t('public') },
]

watch(
  formData,
  () => {
    emit('update:modelValue', formData.value)
  },
  { deep: true }
)

watch(
  () => props.modelValue,
  (newValue) => {
    formData.value = {
      ...formData.value,
      ...newValue,
    }
  },
  { deep: true }
)
</script>
