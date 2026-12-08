<template>
  <FlotoAnchorLink :aria-label="t('wake_up_now')" @click="triggerAction">
    <MIcon name="ethernet" class="action-menu-icon" />
    <span class="ml-1 action-menu-text">
      {{ t('wake_up_now') }}
    </span>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template v-slot:icon>
        <MIcon name="ethernet" class="w-full text-primary" size="2x" />
      </template>
      <template v-slot:message>
        {{
          t('confirm_wake_up_now', {
            resource: t(moduleName),
          })
        }}
      </template>
    </FlotoConfirmModal>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref } from 'vue'
import { successToast, errorToast } from '@motadata/ui'
import { wakeUpNowApi } from '@modules/asset/asset-api'
import { useI18n } from '@/composables/useI18n'
const props = defineProps({
  moduleName: { type: String, required: true },
  resourceId: { type: Number, required: true },
})

const emit = defineEmits(['done', 'trigger'])
const { t } = useI18n()
const showModal = ref(false)
const processing = ref(false)

const handleConfirmAction = () => {
  emit('done')
  wakeUpNowApi(props.resourceId)
    .then((response) => {
      showModal.value = false
      successToast((response || {}).warningMessage || (response || {}).userMessage)
    })
    .catch((e) => {
      showModal.value = false
      errorToast(((e.response || {}).data || {}).userMessage)
    })
}

const triggerAction = () => {
  emit('trigger')
  // show modal after dropdown is hide
  setTimeout(() => {
    showModal.value = true
  }, 400)
}
</script>
