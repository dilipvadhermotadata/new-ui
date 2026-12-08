<template>
  <GenericForm
    :model-value="modelValue"
    :in-progress="inProgress"
    :module-name="moduleName"
    @submit="handleSubmit"
    @cancel="$emit('cancel')"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <MRow>
      <!-- <MCol :sm="6" :size="12">
        <FlotoFormItem
          :label="t('default_value')"
          :placeholder="t('default_value')"
        >
          <TreePicker
            :key="rendorTreePickerCount"
            v-model="modelValue.defaultValue"
            :options="defaultValueOptions"
            searchable
            as-input
            :placeholder="t('type_to_search')"
          />
        </FlotoFormItem>
      </MCol> -->
      <MCol v-if="isSystemFieldSupported" :size="12">
        <FlotoFormItem
          v-model="modelValue.fieldResolutionType"
          :label="`${t('type')}`"
          rules="required"
        >
          <MRadioGroup
            v-model="modelValue.fieldResolutionType"
            as-button
            :options="fieldResolutionTypeOptionsData"
            :disabled="Boolean(modelValue.id)"
          />
        </FlotoFormItem>
      </MCol>
      <MCol
        v-if="isSystemFieldSupported && modelValue.fieldResolutionType === 'system_field'"
        :size="6"
      >
        <FlotoFormItem
          :label="t('system_field')"
          rules="required|nonzero"
          v-model="modelValue.fieldReferenceType"
        >
          <CustomSystemFieldMappingPicker
            v-model="modelValue.fieldReferenceType"
            :module-name="moduleName"
            :disabled="Boolean(modelValue.id)"
            field-type="DependentField"
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="12">
        <MCheckbox v-model:checked="modelValue.attributes.allowOnlyToSelectDependentLeafNode">
          {{ t('allow_leaf_node_only') }}
        </MCheckbox>
      </MCol>
      <MCol :size="12" class="mt-2">
        <MCheckbox v-model:checked="modelValue.attributes.displayHierarchyInReport">
          {{ t('allow_entire_hierarchy_report') }}
        </MCheckbox>
      </MCol>
    </MRow>
    <MDivider v-if="!isSystemFieldSupported || modelValue.fieldResolutionType === 'user_defined'" />
    <MRow v-if="!isSystemFieldSupported || modelValue.fieldResolutionType === 'user_defined'">
      <MCol :size="12" class="mb-4">
        <slot name="header">
          <div class="text-neutral-light md-text-base">
            {{ t('option', 3) }}
            <small> ({{ t('drag_to_change_order', { field: t('option') }) }}) </small>
          </div>
        </slot>
      </MCol>
      <MCol :size="12">
        <FlotoFormItem
          v-model="modelValue.tree"
          rules="required"
          :validation-label="t('option', 2)"
        >
          <DependentOptionTree
            v-model="modelValue.tree"
            :field-id="modelValue.id"
            :module-name="moduleName"
            :export-file-name="modelValue.title"
          />
        </FlotoFormItem>
      </MCol>
    </MRow>
  </GenericForm>
</template>

<script setup>
// import TreePicker from '@components/tree-picker/tree-picker'
// import { flattenRecursive } from '@data/recursive'
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useBaseFieldProperties } from '../../composables/useBaseFieldProperties'
import { fieldResolutionTypeOptions } from '@data/form'
import DependentOptionTree from './dependent-field-details/dependent-options-tree.vue'
import CustomSystemFieldMappingPicker from './custom-system-field-mapping-picker.vue'

defineOptions({
  name: 'DependentProperties',
})

// Props
const props = defineProps({
  modelValue: { type: Object, required: true },
  inProgress: { type: Boolean, required: false, default: false },
  moduleName: { type: String, required: true },
})

// Emits
const emit = defineEmits(['update:modelValue', 'submit', 'cancel'])

// Composables
const { t } = useI18n()
const { GenericForm, handleSubmit } = useBaseFieldProperties(props, emit)

// Reactive data
const fieldResolutionTypeOptionsData = fieldResolutionTypeOptions()

// Computed properties
const isSystemFieldSupported = computed(() => {
  return [Constants.TASK, Constants.SOFTWARE_LICENSE].indexOf(props.moduleName) === -1
})
</script>
