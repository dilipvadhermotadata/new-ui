<template>
  <!-- Pinned mode gets a hook class: its rows sit beside compact system rows, so
       the Additional Fields card's looser rhythm must not apply here. -->
  <div v-if="mode === 'pinned'" class="sidebar-pinned-custom-fields">
    <slot />
  </div>
  <slot v-else />
</template>

<script setup>
import { provideCustomFieldPin } from '@/composables/useCustomFieldPin'

defineOptions({ name: 'CustomFieldPinProvider' })

const props = defineProps({
  // 'pinned' renders only the pinned custom fields (the Pinned card);
  // 'unpinned' renders the rest (the fields' own card).
  mode: { type: String, required: true, validator: (v) => ['pinned', 'unpinned'].includes(v) },
  isPinned: { type: Function, required: true },
  togglePin: { type: Function, required: true },
})

provideCustomFieldPin({
  mode: props.mode,
  isPinned: (key) => props.isPinned(key),
  togglePin: (key) => props.togglePin(key),
})
</script>
