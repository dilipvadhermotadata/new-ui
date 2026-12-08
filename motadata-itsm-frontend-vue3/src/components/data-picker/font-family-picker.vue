<template>
  <FlotoDropdownPicker v-bind="$attrs" :options="options">
    <template #trigger="slotProps">
      <slot name="trigger" v-bind="slotProps" />
    </template>
    <template #menu-item="{ item, selectItem }">
      <div class="dropdown-item flex items-center" @click.stop="selectItem(item)">
        <span
          class="mx-1 text-ellipsis"
          :style="
            item.key !== 'Default'
              ? { display: 'block', fontFamily: item.key }
              : { display: 'block' }
          "
        >
          {{ item.text }}
        </span>
      </div>
    </template>
  </FlotoDropdownPicker>
</template>

<script setup>
import { DEFAULT_FONT_FAMILY } from '@/editor/font-family'
import { computed } from 'vue'

defineOptions({ name: 'FontFamilyPicker' })

const options = computed(() => [
  { text: 'Default', key: 'Default' },
  ...DEFAULT_FONT_FAMILY.map((f) => ({ text: f.name, key: f.value })),
])
</script>
