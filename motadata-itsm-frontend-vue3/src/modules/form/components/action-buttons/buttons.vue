<template>
  <div class="actions cursor-pointer flex gap-2">
    <!-- Drag Handle -->
    <button type="button" class="cursor-move">
      <MIcon name="arrows" />
    </button>

    <!-- Collapse Button (for full width fields) -->
    <CollapseButton
      v-if="fieldWidthText === 'full' && allowSplitField"
      @click="$emit('collapse')"
    />

    <!-- Expand Button (for non-full width fields) -->
    <ExpandButton v-if="fieldWidthText !== 'full' && allowSplitField" @click="$emit('expand')" />

    <!-- Duplicate Button -->
    <ControlDuplicateBtn
      v-if="blockedBtns.indexOf('duplicate') === -1"
      data-action-button="duplicate"
      @click="$emit('duplicate')"
    />

    <!-- Edit Button -->
    <ControlEditBtn
      v-if="blockedBtns.indexOf('edit') === -1"
      data-action-button="edit"
      @click="$emit('edit')"
    />

    <!-- Delete Button -->
    <ControlDeleteBtn
      v-if="blockedBtns.indexOf('delete') === -1"
      data-action-button="delete"
      @show="$emit('remove-trigger', $event)"
      @cancel="$emit('clear')"
      @click="$emit('remove')"
    />
  </div>
</template>

<script setup>
import ControlDeleteBtn from './delete.vue'
import ControlDuplicateBtn from './duplicate.vue'
import ControlEditBtn from './edit.vue'
import CollapseButton from './collapse.vue'
import ExpandButton from './expand.vue'

defineOptions({
  name: 'ActionButtons',
})

defineProps({
  blockedBtns: {
    type: Array,
    default: () => [],
  },
  fieldWidthText: {
    type: String,
    default: 'half',
  },
  allowSplitField: {
    type: Boolean,
    default: true,
  },
})

defineEmits(['remove', 'duplicate', 'remove-trigger', 'edit', 'clear', 'collapse', 'expand'])
</script>

<style lang="less" scoped>
.actions {
  a,
  button {
    color: inherit;
    margin: 0.5rem;
  }
}
</style>
