<template>
  <div class="flex flex-col">
    <BinaryQualificationList
      v-if="qualType === 'binaryQual'"
      ref="binaryQualificationList"
      qual-type="binaryQual"
      v-bind="childAttrs"
      @update:model-value="handleModelValueUpdate"
    />
    <BatchQualificationList
      v-if="qualType === 'batchQual'"
      ref="batchQualificationList"
      qual-type="batchQual"
      v-bind="childAttrs"
      @update:model-value="handleModelValueUpdate"
    >
      <template v-for="(_, name) in $slots" :key="name" v-slot:[name]="slotData">
        <slot :name="name" v-bind="slotData" />
      </template>
    </BatchQualificationList>
  </div>
</template>

<script setup>
import { computed, useAttrs, ref, watch, provide } from 'vue'
import BinaryQualificationList from './binary-qual-list.vue'
import BatchQualificationList from './batch-qual-list.vue'
import { useWorkflowPickerDataLoader } from '@/components/workflow/composables/useWorkflowPickerDataLoader'

defineOptions({
  name: 'QualificationList',
  inheritAttrs: false,
})

// Props
const props = defineProps({
  qualType: { type: String, default: 'batchQual' },
  moduleName: { type: String, default: undefined },
  qualificationOptions: { type: Array, default: () => [] },
})

// Emits
const emit = defineEmits(['update:model-value'])

// Attrs
const attrs = useAttrs()

// Strip parent's change and update:model-value listeners before passing to child
// (we intercept update:model-value ourselves; change is for parent notification only)
// Re-inject moduleName and qualificationOptions so children still receive them via attrs.
const childAttrs = computed(() => {
  const { onChange: _onChange, 'onUpdate:model-value': _onUpdateModelValue, ...rest } = attrs
  return {
    ...rest,
    'module-name': props.moduleName,
    'qualification-options': props.qualificationOptions,
  }
})

// Load picker store data on-demand
const { ensurePickerData } = useWorkflowPickerDataLoader()

// Provide ensurePickerData + moduleName to descendant components
const qualModuleName = computed(() => props.moduleName)
provide('qualPickerDataLoader', {
  ensurePickerData,
  moduleName: qualModuleName,
})

const basicInputTypes = ['dropdown', 'text', 'textarea', 'number']

// Pre-load picker store data for already-selected qualification rows (edit mode).
function getPickerInputTypes(value) {
  const groups = Array.isArray(value) ? value : value?.groups || []
  if (!groups.length) return []
  const types = groups
    .flatMap((group) => group.operands || [])
    .map((op) => props.qualificationOptions.find((o) => o.value === op.qualification)?.inputType)
    .filter((t) => t && !basicInputTypes.includes(t))
  return [...new Set(types)]
}

watch(
  () => attrs['model-value'] || attrs.modelValue,
  (selectedValue) => {
    if (!selectedValue) return
    if (!props.moduleName) return
    const inputTypes = getPickerInputTypes(selectedValue)
    if (inputTypes.length > 0) {
      ensurePickerData(inputTypes, props.moduleName)
    }
  },
  { immediate: true, deep: true }
)

// Pre-load picker store data for ALL available qualification options when
// qualificationOptions or moduleName changes. In Vue 2 all stores were globally
// initialized at app startup; Vue 3 loads on-demand, so we pre-fetch here.
watch(
  [() => props.qualificationOptions, () => props.moduleName],
  ([options, moduleName]) => {
    if (!options?.length || !moduleName) return
    const inputTypes = [
      ...new Set(options.map((o) => o.inputType).filter((t) => t && !basicInputTypes.includes(t))),
    ]
    if (inputTypes.length > 0) {
      ensurePickerData(inputTypes, moduleName)
    }
  },
  { immediate: true }
)

// Template refs
const binaryQualificationList = ref(null)
const batchQualificationList = ref(null)

// Methods
const handleModelValueUpdate = (value) => {
  emit('update:model-value', value)
  emit('change', value)
}

const collectQualifications = () => {
  if (props.qualType === 'binaryQual') {
    return binaryQualificationList.value?.collectQualifications()
  }
  return batchQualificationList.value?.collectQualifications()
}

// Expose methods
defineExpose({
  collectQualifications,
})
</script>
