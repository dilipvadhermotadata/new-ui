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
        <FlotoScrollView suppress-x class="max-h-[300px]">
          <div
            class="px-2.5 py-1 text-[length:var(--text-caption)] font-semibold uppercase leading-[1.4] tracking-[0.04em] text-[var(--neutral-light)]"
          >
            {{ t('heading') }}
          </div>
          <MMenu class="border-0 p-1" :selectable="false">
            <MMenuItem
              v-for="style in textStyles"
              :key="style.key"
              class="cursor-pointer rounded-md hover:bg-[var(--dropdown-hover-bg)]"
              @click="handleStyleSelect(style)"
            >
              <div class="flex items-center gap-2 px-2 py-1.5 text-[length:var(--text-base)]">
                <span class="rte-menu-icon" v-html="style.icon" />
                <span>{{ style.text }}</span>
              </div>
            </MMenuItem>
          </MMenu>
          <div class="mx-2 my-1 h-px bg-[var(--border-color)]" />
          <div
            class="px-2.5 py-1 text-[length:var(--text-caption)] font-semibold uppercase leading-[1.4] tracking-[0.04em] text-[var(--neutral-light)]"
          >
            {{ t('font_size') }}
          </div>
          <MMenu class="border-0 p-1" :selectable="false">
            <MMenuItem
              v-for="size in sizes"
              :key="size.key"
              class="cursor-pointer rounded-md hover:bg-[var(--dropdown-hover-bg)]"
              @click="handleSelect(size.key)"
            >
              <div class="px-2 py-1.5 text-[length:var(--text-base)]">
                {{ size.text }}
              </div>
            </MMenuItem>
          </MMenu>
        </FlotoScrollView>
      </div>
    </template>
  </MPopover>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { DEFAULT_FONT_SIZES } from '../font-size'
import { createTextStyleOptions } from '../config/toolbar-config'

defineOptions({ name: 'FontSizePopover' })

const props = defineProps({
  open: { type: Boolean, default: false },
  position: { type: Object, default: () => ({ x: 0, y: 0 }) },
  placement: { type: String, default: 'bottomLeft' },
  getPopupContainer: { type: Function, default: undefined },
})

const emit = defineEmits(['update:open', 'select', 'select-style'])

const { t } = useI18n()
const triggerRef = ref(null)
const textStyles = computed(() => createTextStyleOptions(t))
const sizes = computed(() => [
  { text: 'Default', key: 'Default' },
  ...DEFAULT_FONT_SIZES.map((s) => ({ text: s, key: s })),
])

const isOpen = computed({
  get: () => props.open,
  set: (val) => emit('update:open', val),
})

const handleSelect = (sizeKey) => {
  emit('select', sizeKey)
  isOpen.value = false
}

const handleStyleSelect = (style) => {
  emit('select-style', style.level ?? null)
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
