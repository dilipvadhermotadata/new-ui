<template>
  <FlotoBorderedActions
    :class="{
      'sortable-chosen': mode === 'builder' && (currentEditingItem || {}).guid === field.guid,
      'field-border-action':
        !((currentHoverActiveItemId === field.guid || isHovering) && !isDragging) &&
        mode === 'builder',
      'cursor-move': mode === 'builder',
    }"
    :active="(currentHoverActiveItemId === field.guid || isHovering) && !isDragging"
    :disabled="mode !== 'builder' || hideAction"
    :size="'default'"
    :data-field-type="field.isSystemField ? 'system' : field.inputType || field.type"
    :data-field-mandatory="field.required"
    @mouseenter="isHovering = true"
    @mouseleave="isHovering = false"
    @click="mode === 'builder' && $emit('field-edit', field)"
  >
    <div
      v-if="
        mode === 'builder' &&
        [constants.ASSET, constants.CMDB].indexOf(field.moduleName) >= 0 &&
        field.assetCiTypeName
      "
      class="field-asset-type-name-info bg-neutral-lightest px-2 font-thin"
    >
      {{ field.assetCiTypeName }}
    </div>
    <template v-if="mode === 'builder'" #actions>
      <ActionButtons
        :blocked-btns="blockedButtons"
        :field-width-text="fieldWidthText"
        :allow-split-field="allowSplitField"
        @remove="$emit('field-remove', field)"
        @duplicate="$emit('duplicate', field)"
        @remove-trigger="$emit('field-remove-trigger', field)"
        @edit="$emit('field-edit', field)"
        @clear="$emit('field-hover-clear')"
        @collapse="collapseField"
        @expand="expandField"
      />
    </template>
    <slot />
  </FlotoBorderedActions>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute } from 'vue-router'
import ActionButtons from '../action-buttons/buttons.vue'
import constants from '@constants'

defineOptions({
  name: 'FieldContainer',
  inheritAttrs: false,
})

const props = defineProps({
  mode: { type: String, required: true },
  currentEditingItem: { type: Object, default: undefined },
  currentHoverActiveItemId: { type: String, default: undefined },
  isDragging: { type: Boolean, default: false },
  field: { type: Object, required: true },
  sectionId: { type: String, required: false, default: undefined },
  allowSplitField: { type: Boolean, default: true },
  hideAction: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'update-value', 'field-blur', 'requesterIdSelected', 'customAsSystemRequesterIdSelected', 'technicianSelected', 'remove-executed-script', 'custom-sript-set-value-executed', 'field-change', 'field-edit', 'field-hover-clear', 'field-remove', 'field-remove-trigger', 'duplicate'])

const route = useRoute()

// Reactive state
const isHovering = ref(false)

// Computed properties
const blockedButtons = computed(() => {
  const btns = []
  if (
    props.field.canDelete !== true ||
    (route.params.moduleName === constants.PURCHASE && props.field.attributes.costField === 'true')
  ) {
    btns.push('delete')
  }
  if (props.field.canUpdate !== true) {
    btns.push('edit')
  }
  if (props.field.isSystemField) {
    btns.push('duplicate')
  }
  return btns
})

const fieldWidthText = computed(() => {
  let widthClass = (props.field.attributes || {}).widthClass
  if (widthClass) {
    const size = widthClass.split('-')[1]
    if (size === 'full') {
      return 'full'
    }
    return 'half'
  }
  return 'half'
})

// Methods
const expandField = () => {
  const field = {
    ...props.field,
    attributes: {
      ...props.field.attributes,
      widthClass: 'w-full',
    },
  }
  delete field.tree
  emit('field-change', field)
}

const collapseField = () => {
  const field = {
    ...props.field,
    attributes: {
      ...props.field.attributes,
      widthClass: 'w-1/2',
    },
  }
  delete field.tree
  emit('field-change', field)
}
</script>

<style lang="less" scoped>
.field-container {
  .ant-form-item {
    margin-bottom: 0 !important;
  }
}

.field-asset-type-name-info {
  position: absolute;
  right: 8px;
  color: var(--text-color-common-secondary);
}
</style>
