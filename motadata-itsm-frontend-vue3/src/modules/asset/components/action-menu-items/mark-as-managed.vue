<template>
  <FlotoAnchorLink :aria-label="t('mark_as_managed')" @click="triggerAction">
    <MIcon name="hand-holding-box" class="action-menu-icon" />
    <span class="ml-1 action-menu-text">
      {{ t('mark_as_managed') }}
    </span>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template v-slot:icon>
        <MIcon name="hand-holding-box" size="2x" />
      </template>
      <template v-slot:message>
        {{
          t('confirm_mark_as_managed', {
            resource: t(moduleName, 2),
          })
        }}
      </template>
    </FlotoConfirmModal>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'MarkAsManaged' })

const props = defineProps({
  moduleName: { type: String, required: true },
  bindShortcut: { type: Boolean, default: false },
  handleManagedSoftware: { type: Function, default: undefined },
})

const emit = defineEmits(['done', 'trigger'])

const { t } = useI18n()

const showModal = ref(false)
const processing = ref(false)

function handleConfirmAction() {
  emit('done')
  if (props.handleManagedSoftware) {
    processing.value = true
    props
      .handleManagedSoftware()
      .then(() => {
        showModal.value = false
      })
      .finally(() => (processing.value = false))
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
