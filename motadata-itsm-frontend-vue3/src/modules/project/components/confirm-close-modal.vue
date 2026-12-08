<template>
  <FlotoConfirmModal
    open
    @cancel="$emit('hide')"
    @confirm="$emit('confirm', { projectStatus: 'closed' })"
  >
    <template v-slot:icon>
      <MIcon name="check-circle" class="w-full text-secondary-green" size="2x" />
    </template>
    <template v-slot:message>
      <slot name="message">
        {{
          t('confirm_close', {
            resource: tc(moduleName),
          })
        }}
      </slot>
    </template>
  </FlotoConfirmModal>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

defineProps({
  moduleName: { type: String, required: true },
})

defineEmits(['hide', 'confirm'])

const { t, tc } = useI18n()
</script>
