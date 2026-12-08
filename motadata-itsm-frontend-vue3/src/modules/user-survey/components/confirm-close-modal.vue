<template>
  <FlotoConfirmModal
    open
    @cancel="emit('hide')"
    @confirm="emit('confirm', { surveyStatus: isClosed })"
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
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import * as STATUS from '@/modules/user-survey/helpers/utils'

defineOptions({ name: 'ConfirmCloseModal' })

const props = defineProps({
  moduleName: { type: String, required: true },
})

const emit = defineEmits(['hide', 'confirm'])

const { t, tc } = useI18n()

const isClosed = computed(() => {
  return STATUS.CLOSED
})
</script>
