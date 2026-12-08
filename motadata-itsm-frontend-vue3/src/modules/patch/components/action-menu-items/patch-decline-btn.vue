<template>
  <a @click="triggerAction">
    <slot name="trigger">
      <MButton id="decline-btn" class="button-action-md button-error" variant="default">
        <MIcon name="times" size="md" />
        {{ t('decline') }}
      </MButton>
    </slot>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template v-slot:icon>
        <MIcon name="times" class="w-full text-secondary-red" size="2x" />
      </template>
      <template v-slot:message>
        {{
          t('confirm_decline', {
            resource: tc(moduleName),
          })
        }}
      </template>
    </FlotoConfirmModal>
  </a>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'

defineOptions({ name: 'DeclineBtn' })

// Props
const props = defineProps({
  moduleName: {
    type: String,
    default: () => Constants.PATCH,
  },
  bindShortcut: { type: Boolean, default: false },
  handleDeclineFn: { type: Function, default: undefined },
})

// Emits
const emit = defineEmits(['refresh', 'trigger'])

// Composables
const { t, tc } = useI18n()

// State
const showModal = ref(false)
const processing = ref(false)

// Methods
const handleConfirmAction = () => {
  if (props.handleDeclineFn) {
    processing.value = true
    props
      .handleDeclineFn()
      .then(() => {
        showModal.value = false
        emit('refresh')
      })
      .finally(() => {
        showModal.value = false
        processing.value = false
      })
  } else {
    showModal.value = false
  }
}

const triggerAction = () => {
  emit('trigger')
  // show modal after dropdown is hide
  setTimeout(() => {
    showModal.value = true
  }, 400)
}
</script>
