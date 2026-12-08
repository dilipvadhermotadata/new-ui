<template>
  <FlotoAnchorLink :aria-label="t('upgrade')" @click="triggerAction">
    <MIcon name="upgrade" class="action-menu-icon" />
    <span class="ml-1 action-menu-text">
      {{ t('upgrade') }}
    </span>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template v-slot:icon>
        <MIcon name="upgrade" class="w-full text-primary" size="2x" />
      </template>
      <template v-slot:message>
        {{
          t('confirm_upgrade', {
            resource: tc(moduleName),
          })
        }}
      </template>
    </FlotoConfirmModal>
  </FlotoAnchorLink>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { ref } from 'vue'

defineOptions({
  name: 'Upgrade',
})

const { t, tc } = useI18n()

const props = defineProps({
  moduleName: { type: String, required: true },
  handleUpgradeItems: { type: Function, default: undefined },
})

const emit = defineEmits(['done', 'trigger'])

const showModal = ref(false)
const processing = ref(false)

const handleConfirmAction = () => {
  emit('done')
  if (props.handleUpgradeItems) {
    processing.value = true
    props
      .handleUpgradeItems()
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
  setTimeout(() => {
    showModal.value = true
  }, 400)
}
</script>
