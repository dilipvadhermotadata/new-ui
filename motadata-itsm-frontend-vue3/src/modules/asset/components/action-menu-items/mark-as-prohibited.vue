<template>
  <FlotoAnchorLink :aria-label="t('mark_as_prohibited')" @click="triggerAction">
    <MIcon name="ban" class="action-menu-icon" />
    <span class="ml-1 action-menu-text">
      {{ t('mark_as_prohibited') }}
    </span>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template v-slot:icon>
        <SpamIcon class="w-full" />
      </template>
      <template v-slot:message>
        {{
          t('confirm_mark_as_prohibited', {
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
import SpamIcon from '@assets/icons/custom/modal/spam.svg'

defineOptions({ name: 'MarkAsProhibited' })

const props = defineProps({
  moduleName: { type: String, required: true },
  bindShortcut: { type: Boolean, default: false },
  handleProhibitedSoftware: { type: Function, default: undefined },
})

const { t } = useI18n()

const emit = defineEmits(['done', 'trigger'])

const showModal = ref(false)
const processing = ref(false)

function handleConfirmAction() {
  emit('done')
  if (props.handleProhibitedSoftware) {
    processing.value = true
    props
      .handleProhibitedSoftware()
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
