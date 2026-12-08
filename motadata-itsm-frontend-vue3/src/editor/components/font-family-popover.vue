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
          <MMenu class="border-0 p-1">
            <MMenuItem
              v-for="font in fonts"
              :key="font.key"
              class="cursor-pointer rounded-md hover:bg-[var(--dropdown-hover-bg)]"
              @click="handleSelect(font.key)"
            >
              <div
                class="px-2 py-1.5 text-sm"
                :style="font.key !== 'Default' ? { fontFamily: font.key } : {}"
              >
                {{ font.text }}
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
import { DEFAULT_FONT_FAMILY } from '../font-family'

defineOptions({ name: 'FontFamilyPopover' })

const props = defineProps({
  open: { type: Boolean, default: false },
  position: { type: Object, default: () => ({ x: 0, y: 0 }) },
  placement: { type: String, default: 'bottomLeft' },
  getPopupContainer: { type: Function, default: undefined },
})

const emit = defineEmits(['update:open', 'select'])

const triggerRef = ref(null)
const fonts = computed(() => [
  { text: 'Default', key: 'Default' },
  ...DEFAULT_FONT_FAMILY.map((f) => ({ text: f.name, key: f.value })),
])

const isOpen = computed({
  get: () => props.open,
  set: (val) => emit('update:open', val),
})

const handleSelect = (fontKey) => {
  emit('select', fontKey)
  isOpen.value = false
}

const triggerPopover = () => {
  nextTick(() => {
    triggerRef.value?.click()
  })
}

defineExpose({ triggerPopover })
</script>
