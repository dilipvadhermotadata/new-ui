<template>
  <MPopover
    v-model:open="isOpen"
    trigger="click"
    :placement="placement"
    :get-popup-container="getPopupContainer"
    overlay-class-name="picker-overlay"
  >
    <template #trigger>
      <div
        ref="triggerRef"
        class="absolute pointer-events-none opacity-0"
        :style="{
          left: `${position.x}px`,
          top: `${position.y}px`,
          width: '1px',
          height: '1px',
          zIndex: -1,
        }"
      />
    </template>
    <template #content>
      <div class="bg-[var(--page-background-color)] min-w-[150px]">
        <MMenu class="border-0 p-1" :selectable="false">
          <MMenuItem
            v-for="option in options"
            :key="option.key"
            class="cursor-pointer rounded-md hover:bg-[var(--dropdown-hover-bg)]"
            @click="handleSelect(option.key)"
          >
            <div class="flex items-center gap-2 px-2 py-1.5 text-[length:var(--text-base)]">
              <span class="rte-menu-icon" v-html="option.icon" />
              <span>{{ option.text }}</span>
            </div>
          </MMenuItem>
        </MMenu>
      </div>
    </template>
  </MPopover>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { createAlignOptions } from '../config/toolbar-config'

const props = defineProps({
  open: { type: Boolean, default: false },
  position: { type: Object, default: () => ({ x: 0, y: 0 }) },
  getPopupContainer: { type: Function, default: undefined },
  /** Flipped to a `top*` value by the caller when the menu would fall off-screen. */
  placement: { type: String, default: 'bottomLeft' },
})

const emit = defineEmits(['update:open', 'select'])

const { t } = useI18n()
const triggerRef = ref(null)
const options = computed(() => createAlignOptions(t))

const isOpen = computed({
  get: () => props.open,
  set: (val) => emit('update:open', val),
})

const handleSelect = (key) => {
  emit('select', key)
  isOpen.value = false
}

const triggerPopover = () => {
  nextTick(() => {
    triggerRef.value?.click()
  })
}

defineExpose({ triggerPopover })
</script>

<style scoped>
/* Raw SVGs from the toolbar icon set draw at their own 48px viewBox size and
   carry a hardcoded fill — pin both so menu rows match the toolbar buttons. */
.rte-menu-icon :deep(svg) {
  width: 16px;
  height: 16px;
}

.rte-menu-icon :deep(svg path) {
  fill: var(--neutral-regular);
}
</style>
