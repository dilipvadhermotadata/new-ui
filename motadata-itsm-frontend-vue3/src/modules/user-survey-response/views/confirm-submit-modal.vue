<template>
  <FlotoConfirmModal v-model="internalVisible" @cancel="handleHide" @confirm="handleConfirm">
    <template v-slot:icon>
      <MIcon name="check-circle" class="w-full text-secondary-green" size="2x" />
    </template>
    <template v-slot:message>
      <slot name="message">
        {{
          t('confirm_submit', {
            resource: tc(moduleName),
          })
        }}
      </slot>
    </template>
  </FlotoConfirmModal>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

const props = defineProps({
  moduleName: {
    type: String,
    required: true,
  },
})

const { t, tc } = useI18n()

const emit = defineEmits(['hide', 'confirm'])

// Manage modal visibility locally so confirm/cancel can close it
const internalVisible = ref(true)

const handleHide = () => {
  internalVisible.value = false
  emit('hide')
}

const handleConfirm = () => {
  internalVisible.value = false
  emit('confirm')
}

defineOptions({
  name: 'ConfirmSubmitModal',
})
</script>
