<template>
  <a @click="triggerAction">
    <MButton variant="default" class="mx-2">{{ tc('run_now') }}</MButton>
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
        {{ t('onsfirm_run_now') }}
      </template>
    </FlotoConfirmModal>
  </a>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'RunNowButton' })

const props = defineProps({
  handleRunNow: { type: Function, default: undefined },
})

const emit = defineEmits(['done', 'trigger'])

const { t, tc } = useI18n()

const showModal = ref(false)
const processing = ref(false)

function handleConfirmAction() {
  emit('done')
  if (props.handleRunNow) {
    processing.value = true
    props
      .handleRunNow()
      .then(() => {
        showModal.value = false
      })
      .finally(() => {
        processing.value = false
        showModal.value = false
      })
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
