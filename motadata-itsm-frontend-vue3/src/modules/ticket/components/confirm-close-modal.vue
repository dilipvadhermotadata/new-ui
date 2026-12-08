<template>
  <FlotoConfirmModal :open="true" @hide="handleHide" @confirm="handleConfirm" @cancel="handleHide">
    <template #icon>
      <MIcon name="check-circle" class="w-full text-secondary-green" size="2x" />
    </template>
    <template #message>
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
import { useStatusMethods } from '@/state/status'
import { useI18n } from '@/composables/useI18n'
import { stageConstants } from '@/utils/status'
import constants from '@/constants'

defineOptions({
  name: 'ConfirmCloseModal',
})

const props = defineProps({
  moduleName: { type: String, required: true },
})

const emit = defineEmits(['confirm', 'hide'])

const { t, tc } = useI18n()
const statusMethods = useStatusMethods()

const closeStatusId = computed(() => {
  if (props.moduleName === constants.CHANGE || props.moduleName === constants.RELEASE) {
    return (statusMethods.findStatus(props.moduleName, 'closed', 'close') || {}).id
  }
  return (statusMethods.findStatus(props.moduleName, 'closed') || {}).id
})

const handleConfirm = () => {
  emit('confirm', { statusId: closeStatusId.value })
}

const handleHide = () => {
  emit('hide')
}
</script>
