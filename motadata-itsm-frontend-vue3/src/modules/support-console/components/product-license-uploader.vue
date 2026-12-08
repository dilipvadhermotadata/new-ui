<template>
  <FlotoAttachment
    :max-files="1"
    :upload-api="uploadApi"
    :show-upload-list="false"
    ignore-preference-validation
    :allowed-extensions="['lic']"
    @change="uploadDoneSuccess"
    @upload-error="uploadDoneError"
    @upload-start="uploadStart"
  >
    <MButton
      id="uploadBtn"
      variant="neutral"
      :loading="processing"
      :disabled="processing"
      class="flex items-center gap-2"
    >
      <MIcon v-if="!processing" name="upload" />
      <span>{{ `${t('upload_license')}` }}</span>
    </MButton>
  </FlotoAttachment>
</template>

<script setup>
import { ref, computed } from 'vue'
import { errorToast, successToast } from '@ui'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'ProductLicenseUploader',
})

// Composables
const { t, tc } = useI18n()

// Reactive state
const showModal = ref(false)
const supportCode = ref('')
const processing = ref(false)

// Computed properties
const uploadApi = computed(() => {
  // Temporarily remove confirmation password popup
  // return `/api/license/upload?supportCode=${encodeURIComponent(supportCode.value)}`
  return `/api/license/upload`
})

// Methods
const uploadStart = () => {
  processing.value = true
}

const handleConfirmAction = (data) => {
  showModal.value = false
  supportCode.value = data
  openFileSelection()
}

const openFileSelection = () => {
  // This method is kept for potential future use with confirmation modal
  // Currently not used as the confirmation modal is commented out
}

const uploadDoneError = (errorMessage) => {
  processing.value = false
  errorToast(errorMessage)
}

const uploadDoneSuccess = () => {
  processing.value = false
  successToast(t('file_uploaded', { fileName: t('license_file') }))
}
</script>

<style scoped>
/* Removed unused overlay styles as the confirmation modal is commented out */
</style>
