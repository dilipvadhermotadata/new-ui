<template>
  <aFlotoAnchorLink :aria-label="__tc('reconcile')" @click="triggerAction">
    <MIcon name="merge" class="action-menu-icon" />
    <span class="ml-1 action-menu-text">
      {{ __tc('reconcile') }}
    </span>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template v-slot:icon>
        <MIcon name="merge" class="w-full text-primary" size="2x" />
      </template>
      <template v-slot:message>
        {{
          t('confirm_reconcile', {
            resource: tc(moduleName),
          })
        }}
      </template>
    </FlotoConfirmModal>
  </aFlotoAnchorLink>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { ref } from 'vue'

defineOptions({ name: 'BulkReconcile' })

const props = defineProps({
  moduleName: { type: String, required: true },
  handleReconcileAsset: { type: Function, default: undefined },
})

const emit = defineEmits(['done', 'trigger'])

const { t, tc, __tc } = useI18n()

const showModal = ref(false)
const processing = ref(false)

function handleConfirmAction() {
  emit('done')
  if (props.handleReconcileAsset) {
    processing.value = true
    props
      .handleReconcileAsset()
      .then(() => {
        showModal.value = false
      })
      .finally(() => {
        showModal.value = false
        processing.value = false
      })
      .catch(() => {})
  } else {
    showModal.value = false
  }
}

function triggerAction() {
  emit('trigger')
  // show modal after dropdown is hide
  setTimeout(() => {
    showModal.value = true
  }, 400)
}
</script>
