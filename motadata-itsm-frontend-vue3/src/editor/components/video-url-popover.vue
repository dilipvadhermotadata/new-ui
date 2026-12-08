<template>
  <MPopover
    v-model:open="isOpen"
    trigger="click"
    :placement="placement"
    :get-popup-container="getPopupContainer"
    :overlay-style="{ width: '300px' }"
    @show="handlePopoverShow"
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
      <div class="bg-[var(--page-background-color)]">
        <FlotoForm @submit="handleSubmit">
          <FlotoFormItem
            ref="inputRef"
            v-model="url"
            :label="`${t('video_link')}`"
            rules="required|url"
            placeholder="http://youtube.com/embed/xyz"
            @keydown.esc="close"
          />
          <template #submit>
            <div class="flex justify-end mt-4">
              <MButton type="submit" size="small" class="mx-1">
                {{ t('add') }}
              </MButton>
              <MButton size="small" variant="default" @click="close">
                {{ t('cancel') }}
              </MButton>
            </div>
          </template>
        </FlotoForm>
      </div>
    </template>
  </MPopover>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'VideoUrlPopover' })

const props = defineProps({
  open: { type: Boolean, default: false },
  position: { type: Object, default: () => ({ x: 0, y: 0 }) },
  placement: { type: String, default: 'bottomLeft' },
  getPopupContainer: { type: Function, default: undefined },
})

const emit = defineEmits(['update:open', 'insert'])

const { t, tc } = useI18n()

const triggerRef = ref(null)
const inputRef = ref(null)
const url = ref('')

const isOpen = computed({
  get: () => props.open,
  set: (val) => emit('update:open', val),
})

const handlePopoverShow = () => {
  nextTick(() => {
    inputRef.value?.focus()
  })
}

const handleSubmit = () => {
  if (url.value?.trim()) {
    emit('insert', url.value.trim())
    close()
  }
}

const close = () => {
  isOpen.value = false
  url.value = ''
}

const triggerPopover = () => {
  nextTick(() => {
    triggerRef.value?.click()
  })
}

defineExpose({ triggerPopover })
</script>
