<template>
  <FlotoAnchorLink :aria-label="`${__t('execute_uninstallation')}`" @click="triggerAction">
    <MTooltip>
      <template v-slot:trigger>
        <MButton variant="transparent" :shadow="false" class="small-icon-button">
          <MIcon name="search-minus" size="lg" />
        </MButton>
      </template>
      {{ __t('execute_uninstallation') }}
    </MTooltip>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template v-slot:icon>
        <MIcon name="search-minus" class="w-full text-primary" size="2x" />
      </template>
      <template v-slot:message>
        {{ t('ask_execute_uninstallation') }}
      </template>
      <template v-slot:actions="{ processing: loading, success, cancel }">
        <MButton id="yes-btn" :loading="loading" @click.stop="success">
          {{ t('yes') }}
        </MButton>
        <MButton v-if="!loading" id="cancel-btn" variant="default" @click.stop="cancel">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoConfirmModal>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'ExecuteUninstallationAgentNetworkScan',
})

const { t, __t } = useI18n()

const props = defineProps({
  handleExecuteUninstallation: { type: Function, default: undefined },
})

const emit = defineEmits(['done', 'trigger'])

const showModal = ref(false)
const processing = ref(false)

const handleConfirmAction = (scanPurpose = true) => {
  emit('done')
  if (props.handleExecuteUninstallation) {
    processing.value = true
    props
      .handleExecuteUninstallation(scanPurpose)
      .then(() => {
        showModal.value = false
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
