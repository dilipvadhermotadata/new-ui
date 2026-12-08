<template>
  <div
    class="hierarchy-item flex items-center min-w-0"
    :class="customClass"
    @click="emit('click')"
    @keydown="($event) => emit('keydown', $event)"
  >
    <div
      class="title-container flex flex-1 items-center min-w-0 sortable-list-item-container"
      style="margin-right: 0"
      :class="{
        'mb-2': useMargin,
        'cursor-move': !disabled,
        'with-bg': useBg,
        seperator: useSeparator,
        'active-item': active,
        'text-neutral': !active,
      }"
    >
      <slot />
    </div>
  </div>
</template>

<script setup>
import { defineProps, defineEmits } from 'vue'

defineOptions({
  name: 'SortableListItem',
})

const emit = defineEmits(['click', 'keydown'])

const props = defineProps({
  disabled: { type: Boolean, default: false },
  active: { type: Boolean, default: false },
  useSeparator: { type: Boolean, default: false },
  useBg: { type: Boolean, default: false },
  useMargin: { type: Boolean, default: false },
  customClass: { type: String, default: '' },
})
</script>
