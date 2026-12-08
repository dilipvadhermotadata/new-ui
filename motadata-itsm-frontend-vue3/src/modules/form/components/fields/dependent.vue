<template>
  <FieldContainer
    :field="field"
    :section-id="sectionId"
    v-bind="containerAttrs"
    v-on="containerListeners"
  >
    <FlotoFormItem
      v-if="disabled"
      v-model="currentValue"
      :key="`${field.id}-${field.title}-${field.guid}-disabled`"
      :label="field.title"
      :rules="validationsRules"
    >
      <CustomAsSystemPicker
        v-if="field.fieldResolutionType === 'system_field'"
        text-only
        :as-input="false"
        :model-value="currentValue"
        :module-name="field.moduleName || moduleName"
        placeholder="---"
        :field-reference-type="field.fieldReferenceType"
      />
      <span v-else>
        {{ getDependentFieldValue() || '---' }}
      </span>
    </FlotoFormItem>
    <FlotoFormItem
      v-else
      v-model="currentValue"
      :key="`${field.id}-${field.title}-${field.guid}-enabled`"
      :label="field.title"
      :rules="validationsRules"
    >
      <div
        :class="{
          block: true,
          'w-full': field.attributes?.widthClass !== 'w-full',
          'w-1/2': field.attributes?.widthClass === 'w-full',
          'pe-3': field.attributes?.widthClass === 'w-full',
        }"
      >
        <component
          :is="
            field.fieldResolutionType === 'system_field' && field.fieldReferenceType
              ? CustomAsSystemPicker
              : TreePicker
          "
          v-model="currentValue"
          :module-name="field.moduleName || moduleName"
          as-input
          searchable
          :disabled="disabled || mode === 'builder' || isDisable || loadingTreeData"
          :read-only="readOnly"
          :only-leaf-node-selectable="field.attributes?.allowOnlyToSelectDependentLeafNode"
          :placeholder="
            loadingTreeData ? 'Loading...' : field.attributes?.placeholder || 'Select an option'
          "
          :options="internalOptions"
          :hidden-options-keys="hiddenOptionsKeys"
          :visible-options-keys="visibleOptionsKeys"
          allow-clear
          :full-path="true"
          :field-reference-type="field.fieldReferenceType"
          v-bind="attrs"
          v-on="listeners"
        />
      </div>
    </FlotoFormItem>
  </FieldContainer>
</template>

<script setup>
import { computed, onMounted, ref, watch, useAttrs } from 'vue'
import TreePicker from '@/components/tree-picker/_base-tree-picker.vue'
import { flattenRecursive } from '@data/recursive'
import { useFormField, useFormFieldProps } from '../../composables/useFormField'
import CustomAsSystemPicker from './custom-as-system.vue'
defineOptions({
  name: 'Dependent',
})

const props = defineProps({
  ...useFormFieldProps,
  moduleName: { type: String, default: undefined },
})

const emit = defineEmits([
  'update:modelValue',
  'update-value',
  'field-blur',
  'requesterIdSelected',
  'customAsSystemRequesterIdSelected',
  'technicianSelected',
  'remove-executed-script',
  'custom-sript-set-value-executed',
])

// Use form field composable with props and emit
const {
  field,
  sectionId,
  currentValue,
  isDisable,
  isMandatory,
  isPortalLogin,
  containerAttrs,
  containerListeners,
  listeners,
  attrs,
  hiddenOptionsKeys,
  visibleOptionsKeys,
  FieldContainer,
} = useFormField(props, emit)

// Local state for tree data
const loadingTreeData = ref(false)

// Computed properties
const isRequired = computed(() => {
  return (
    (!isPortalLogin.value && field.value.required) ||
    (isPortalLogin.value && field.value.requesterRequired) ||
    isMandatory.value
  )
})

const validationsRules = computed(() => {
  const rules = {
    required: isRequired.value || false,
    nonzero: isRequired.value || false,
  }
  return rules
})

const internalOptions = computed(() => {
  let options = field.value.tree || []
  if (attrs['additional-options']) {
    options = (attrs['additional-options'] || []).concat(options)
  }
  return options
})

// Methods
const getDependentFieldValue = () => {
  const flattenedTree = flattenRecursive(field.value.tree)
  return (flattenedTree.find((o) => o.id === currentValue.value) || {}).name
}

// Lifecycle
onMounted(() => {
  if (currentValue.value && field.value.fieldResolutionType === 'user_defined') {
    const flattenedTree = flattenRecursive(field.value.tree)
    const selected = flattenedTree.find((f) => f.id === currentValue.value)
    if (!selected) {
      emit('update-value', 0)
    }
  }
})
</script>
