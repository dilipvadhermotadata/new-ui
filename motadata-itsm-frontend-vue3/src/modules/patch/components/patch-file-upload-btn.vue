<template>
  <MPopover
    v-model:open="isOpen"
    trigger="click"
    destroy-tooltip-on-hide
    placement="bottomRight"
    :overlay-style="{ width: '300px' }"
    overlay-class-name="form-overlay"
    @hide="handleHide"
  >
    <template #trigger>
      <MButton variant="primary" :shadow="false">
        {{ t('upload_file') }}
      </MButton>
    </template>
    <template #content>
      <h6>{{ t('upload_file') }}</h6>
      <FlotoForm :key="rendorCount" @submit="handleFormSubmit">
        <FlotoFormItem
          :label="`${t('upload_patch_file')}`"
          rules="required"
          auto-focus
          v-model="file"
        >
          <FlotoAttachment
            v-model="file"
            upload-api="/api/upload/bigdeliverable?type=patches"
            ignore-preference-validation
            :allowed-extensions="['cab', 'msi', 'exe', 'msu', 'msp']"
          />
        </FlotoFormItem>
        <template #submit>
          <div class="flex justify-end">
            <MButton type="submit" variant="primary" class="mx-1">
              {{ t('upload') }}
            </MButton>
            <MButton variant="default" @click="cancel">
              {{ t('cancel') }}
            </MButton>
          </div>
        </template>
      </FlotoForm>
    </template>
  </MPopover>
</template>

<script setup>
import { ref, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { uploadPatchFileDetailsApi } from '../patch-api'

defineOptions({ name: 'PatchFileUploadBtn' })

// Props
const props = defineProps({
  resourceId: { type: Number, required: true },
  defaultFileData: { type: Array, default: undefined },
})

// Emits
const emit = defineEmits(['refresh'])

// Composables
const { t } = useI18n()
const tc = (key, count) => t(key, count)

// State
const isOpen = ref(false)
const rendorCount = ref(1)
const file = ref([])

// Methods
const handleFormSubmit = () => {
  const requestFiles = [...file.value, ...(props.defaultFileData || [])]
  uploadPatchFileDetailsApi(props.resourceId, requestFiles).then(() => {
    emit('refresh')
    nextTick(() => {
      cancel()
    })
  })
}

const handleHide = () => {
  file.value = []
  rendorCount.value++
}

const cancel = () => {
  isOpen.value = false
}
</script>
