<template>
  <FlotoAnchorLink :aria-label="`${tc('cancel_deployment')}`" @click="triggerAction">
    <MTooltip>
      <template v-slot:trigger>
        <MButton variant="transparent" class="small-icon-button">
          <MIcon name="times" class="action-menu-icon !text-secondary-red" size="lg" />
        </MButton>
      </template>
      {{ t('cancel_deployment') }}
    </MTooltip>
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
          t('confirm_cancel', {
            resource: tc(moduleName),
          })
        }}
      </template>
    </FlotoConfirmModal>
  </FlotoAnchorLink>
</template>
<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'CancelAgentActions' })

const { t, tc } = useI18n()

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  updateApi: { type: Function, default: undefined },
  refreshList: { type: Function, default: undefined },
})

const emit = defineEmits(['trigger'])

const showModal = ref(false)
const processing = ref(false)

function handleConfirmAction(data, forceUpdate = false) {
  showModal.value = false
  processing.value = true
  return props
    .updateApi({
      ...props.resource,
      ...data,
      remoteDeployStage: 'cancelled',
    })
    .then((response) => {
      if (props.refreshList) {
        props.refreshList()
      }
      return response
    })
    .finally(() => {
      processing.value = false
    })
}

function triggerAction() {
  emit('trigger')
  setTimeout(() => {
    showModal.value = true
  }, 400)
}
</script>
