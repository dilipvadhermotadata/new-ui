<template>
  <span>
    <MButton variant="default" class="mx-2" @click="triggerAction">{{
      tc('scan_existing_software')
    }}</MButton>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template #icon>
        <MIcon name="search" class="w-full text-netural" size="2x" />
      </template>
      <template #message>
        {{ t('consfirm_scan_existing_software') }}
      </template>
    </FlotoConfirmModal>
  </span>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'ScanExistingSoftwareBtn' })

const props = defineProps({
  handleScanExistingSoftware: { type: Function, default: undefined },
})

const emit = defineEmits(['done', 'trigger'])

const { t, tc } = useI18n()

const showModal = ref(false)
const processing = ref(false)

function handleConfirmAction() {
  emit('done')
  if (props.handleScanExistingSoftware) {
    processing.value = true
    props
      .handleScanExistingSoftware()
      .then(() => {
        showModal.value = false
      })
      .finally(() => {
        processing.value = false
        showModal.value = false
      })
      .catch(() => {})
  } else {
    showModal.value = false
  }
}

function triggerAction() {
  emit('trigger')
  setTimeout(() => {
    showModal.value = true
  }, 400)
}
</script>
