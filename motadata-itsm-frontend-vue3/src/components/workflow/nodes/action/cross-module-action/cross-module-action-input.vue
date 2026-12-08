<template>
  <div class="cross-module-action-input">
    <FlotoFormItem
      id="target-module"
      rules="required"
      :label="showLabels ? t('targetModule') : ''"
      :validation-label="t('targetModule')"
      :model-value="formData.targetModule"
    >
      <FlotoDropdownPicker
        v-model="formData.targetModule"
        as-input
        :placeholder="tc('select')"
        :options="moduleOptions"
        @update:model-value="handleModuleChange"
      />
    </FlotoFormItem>

    <template v-if="formData.targetModule">
      <FlotoFormItem
        id="action-type"
        rules="required"
        :label="showLabels ? t('actionType') : ''"
        :validation-label="t('actionType')"
        :model-value="formData.actionType"
      >
        <FlotoDropdownPicker
          v-model="formData.actionType"
          as-input
          :placeholder="tc('select')"
          :options="actionTypeOptions"
          @update:model-value="handleActionTypeChange"
        />
      </FlotoFormItem>

      <template v-if="formData.actionType">
        <FlotoFormItem
          id="target-items"
          rules="required"
          :label="showLabels ? t('targetItems') : ''"
          :validation-label="t('targetItems')"
          :model-value="formData.targetItemIds"
        >
          <FlotoItemPicker
            v-model="formData.targetItemIds"
            multiple
            :placeholder="t('selectItems')"
            :module="formData.targetModule"
            :available-keywords="availableKeywords"
            :module-name="moduleName"
            :sub-module-name="subModuleName"
            :keyword-placement="keywordPlacement"
          />
        </FlotoFormItem>

        <template v-if="showFieldMappings">
          <FlotoFormItem
            v-for="field in availableFields"
            :id="`field-mapping-${field.id}`"
            :key="field.id"
            :label="showLabels ? field.label : ''"
            :validation-label="field.label"
            :model-value="formData.fieldMappings[field.id]"
          >
            <FlotoValueInput
              v-model="formData.fieldMappings[field.id]"
              :input-type="field.type"
              use-new-tags-input
              :available-keywords="availableKeywords"
              :module-name="moduleName"
              :sub-module-name="subModuleName"
              :keyword-placement="keywordPlacement"
            />
          </FlotoFormItem>
        </template>

        <FlotoFormItem
          v-if="showRelationType"
          id="relation-type"
          rules="required"
          :label="showLabels ? t('relationType') : ''"
          :validation-label="t('relationType')"
          :model-value="formData.relationType"
        >
          <FlotoDropdownPicker
            v-model="formData.relationType"
            as-input
            :placeholder="tc('select')"
            :options="relationTypeOptions"
          />
        </FlotoFormItem>

        <FlotoFormItem
          id="notification-options"
          :label="showLabels ? t('notificationOptions') : ''"
          :validation-label="t('notificationOptions')"
          :model-value="formData.notificationOptions"
        >
          <FlotoCheckboxGroup
            v-model="formData.notificationOptions"
            :options="notificationOptionsList"
          />
        </FlotoFormItem>
      </template>
    </template>
  </div>
</template>

<script setup>
import { reactive, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'CrossModuleActionInput' })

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

const formData = reactive({
  targetModule: null,
  actionType: null,
  targetItemIds: [],
  fieldMappings: {},
  relationType: null,
  notificationOptions: ['email'],
  ...props.modelValue,
})

const availableFields = []

const moduleOptions = computed(() => [
  { value: 'asset', label: t('asset') },
  { value: 'ticket', label: t('ticket') },
  { value: 'change', label: t('change') },
  { value: 'problem', label: t('problem') },
])

const actionTypeOptions = computed(() => [
  { value: 'create', label: t('create') },
  { value: 'update', label: t('update') },
  { value: 'delete', label: t('delete') },
  { value: 'relate', label: t('relate') },
])

const relationTypeOptions = computed(() => [
  { value: 'related', label: t('related') },
  { value: 'parent', label: t('parent') },
  { value: 'child', label: t('child') },
])

const notificationOptionsList = computed(() => [
  { value: 'email', label: t('email') },
  { value: 'inApp', label: t('inApp') },
  { value: 'sms', label: t('sms') },
])

const showFieldMappings = computed(() => ['create', 'update'].includes(formData.actionType))
const showRelationType = computed(() => formData.actionType === 'relate')

watch(
  formData,
  (newVal) => {
    emit('update:modelValue', { ...newVal })
  },
  { deep: true }
)

watch(
  () => props.modelValue,
  (newValue) => {
    Object.assign(formData, newValue)
  },
  { deep: true }
)

function handleModuleChange() {
  formData.actionType = null
  formData.targetItemIds = []
  formData.fieldMappings = {}
  formData.relationType = null
}

function handleActionTypeChange() {
  formData.targetItemIds = []
  formData.fieldMappings = {}
  formData.relationType = null
}
</script>
