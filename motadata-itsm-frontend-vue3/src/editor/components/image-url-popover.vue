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
        <FlotoForm @submit="handleFormSubmit">
          <FlotoFormItem v-model="image" :label="t('image')" rules="required">
            <FlotoAttachment
              v-model="image"
              as-link
              :use-public-api="usePublicApi"
              ignore-preference-validation
              :max-files="1"
              :button-text="t('select_image') || 'Select image'"
              :allowed-extensions="imageAllowedExtensions"
            />
          </FlotoFormItem>
          <template #submit>
            <div class="flex justify-end">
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
import { usePreferenceComputed } from '@/state/preference/helpers'
import { buildImageUrlFromRefFileName } from '@/data/attachment'

defineOptions({ name: 'ImageUrlPopover' })

const props = defineProps({
  open: { type: Boolean, default: false },
  position: { type: Object, default: () => ({ x: 0, y: 0 }) },
  placement: { type: String, default: 'bottomRight' },
  getPopupContainer: { type: Function, default: undefined },
  usePublicApi: { type: Boolean, default: false },
  allowedExtensions: {
    type: Array,
    default: () => ['png', 'jpg', 'jpeg'],
  },
})

const emit = defineEmits(['update:open', 'insert'])

const { t } = useI18n()
const preferenceComputed = usePreferenceComputed()

const triggerRef = ref(null)
const image = ref([])

const fileExtensionsNames = preferenceComputed.fileExtensionsNames
const fileExtensionMode = preferenceComputed.fileExtensionMode

const imageAllowedExtensions = computed(() => {
  const preferenceFileExtensions = fileExtensionsNames.value
    ? Array.isArray(fileExtensionsNames.value)
      ? fileExtensionsNames.value
      : String(fileExtensionsNames.value)
          .split(',')
          .map((s) => s.trim().toLowerCase())
    : []
  const allowed = props.allowedExtensions || ['png', 'jpg', 'jpeg']
  if (fileExtensionMode.value === 'allow') {
    return allowed.filter((ext) => preferenceFileExtensions.includes(ext.toLowerCase()))
  }
  if (fileExtensionMode.value === 'block') {
    return allowed.filter((ext) => !preferenceFileExtensions.includes(ext.toLowerCase()))
  }
  return allowed
})

const isOpen = computed({
  get: () => props.open,
  set: (val) => emit('update:open', val),
})

const handlePopoverShow = () => {
  image.value = []
}

const handleFormSubmit = () => {
  const first = image.value?.[0]
  if (first?.refFileName) {
    const imageUrl = buildImageUrlFromRefFileName(first.refFileName)
    emit('insert', imageUrl)
    close()
  }
}

const close = () => {
  isOpen.value = false
  image.value = []
}

const triggerPopover = () => {
  nextTick(() => {
    triggerRef.value?.click()
  })
}

defineExpose({ triggerPopover })
</script>
