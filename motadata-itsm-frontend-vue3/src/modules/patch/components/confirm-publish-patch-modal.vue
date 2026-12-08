<template>
  <FlotoConfirmModal
    :open="true"
    @cancel="$emit('hide')"
    @confirm="$emit('confirm', { ...patch, status: 'published' })"
  >
    <template v-slot:icon>
      <MIcon name="check-circle" class="w-full text-secondary-green" size="2x" />
    </template>
    <template v-slot:message>
      <slot name="message">
        {{ __tc('you_want_to_publish_patch') }}
      </slot>
    </template>
  </FlotoConfirmModal>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'ConfirmPublishPatchModal' })

// Props
const props = defineProps({
  patch: { type: Object, required: true },
})

// Emits
const emit = defineEmits(['hide', 'confirm'])

// Composables
const { __tc } = useI18n()
</script>
