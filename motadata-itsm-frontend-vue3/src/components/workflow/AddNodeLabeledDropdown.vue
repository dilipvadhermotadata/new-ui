<template>
  <MDropdown ref="dropdownRef" placement="bottomRight">
    <template #trigger>
      <div
        class="add-node-btn flex items-center justify-center w-[14px] h-[14px] cursor-pointer rounded-full bg-(--primary)"
        @click.stop.prevent
      >
        <MIcon name="plus" size="xs" class="!text-(--primary-button-text)" />
      </div>
    </template>
    <template #menu>
      <MMenu>
        <MMenuItem
          v-for="opt in options"
          :key="opt.key"
          :class="{ 'menu-item-disabled pointer-events-none opacity-50': opt.disabled }"
          @click="!opt.disabled && onSelect(opt)"
        >
          {{ opt.label }}
        </MMenuItem>
      </MMenu>
    </template>
  </MDropdown>
</template>

<script setup>
import { ref } from 'vue'

defineOptions({ name: 'AddNodeLabeledDropdown' })

defineProps({
  options: { type: Array, required: true },
})

const emit = defineEmits(['select'])
const dropdownRef = ref(null)

function onSelect(opt) {
  emit('select', opt)
  dropdownRef.value?.hide?.()
}
</script>
