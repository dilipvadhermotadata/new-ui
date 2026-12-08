<template>
  <a @click="triggerAction">
    <MButton id="stop-btn" :disabled="disabled" variant="default" class="mr-2 !flex items-center">
      <MIcon name="stop" size="lg"></MIcon> {{ tc('stop') }}
    </MButton>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template v-slot:icon>
        <MIcon name="stop" class="w-full text-secondary-red" size="lg" />
      </template>
      <template v-slot:message>
        {{
          t('confirm_stop', {
            resource: __tc(message),
          })
        }}
      </template>
    </FlotoConfirmModal>
  </a>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'StopDiscoveryServiceBtn' })

const { t, tc, __tc } = useI18n()

const props = defineProps({
  handleStopDiscoveryService: { type: Function, default: undefined },
  disabled: { type: Boolean, default: false },
  message: { type: String, default: '' },
})

const emit = defineEmits(['done', 'trigger'])

const showModal = ref(false)
const processing = ref(false)

function handleConfirmAction() {
  emit('done')
  if (props.handleStopDiscoveryService) {
    processing.value = true
    props.handleStopDiscoveryService().finally(() => {
      showModal.value = false
      processing.value = false
    })
  } else {
    showModal.value = false
    processing.value = false
  }
}

function triggerAction() {
  if (props.disabled) {
    return
  }
  emit('trigger')
  // show modal after dropdown is hide
  setTimeout(() => {
    showModal.value = true
  }, 400)
}
</script>
