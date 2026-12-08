<template>
  <span class="inline-flex items-center">
    <MTooltip v-if="iconOnly">
      <template #trigger>
        <MButton
          variant="transparent"
          :shadow="false"
          class="small-icon-button cursor-pointer"
          @click="triggerAction"
        >
          <MIcon name="copy" size="lg" />
        </MButton>
      </template>
      {{ t('clone') }}
    </MTooltip>
    <FlotoAnchorLink v-else :aria-label="t('clone')" @click="triggerAction">
      <MIcon name="copy" class="action-menu-icon" />
      <span class="!mx-1 action-menu-text">
        {{ t('clone') }}
      </span>
    </FlotoAnchorLink>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template #icon>
        <MIcon name="copy" class="w-full text-primary" size="2x" />
      </template>
      <template #message>
        {{
          t('confirm_clone', {
            resource: t(moduleName),
          })
        }}
      </template>
    </FlotoConfirmModal>
  </span>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'Clone',
})

// Props
const props = defineProps({
  moduleName: { type: String, required: true },
  handleCloneRequest: { type: Function, default: undefined },
  iconOnly: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['trigger', 'done'])

// I18n
const { t } = useI18n()

// Data
const showModal = ref(false)
const processing = ref(false)

// Methods
const triggerAction = () => {
  emit('trigger')
  // show modal after dropdown is hidden
  setTimeout(() => {
    showModal.value = true
  }, 400)
}

const handleConfirmAction = () => {
  if (props.handleCloneRequest) {
    processing.value = true
    props
      .handleCloneRequest()
      .then((data) => {
        showModal.value = false
        emit('done', data)
      })
      .catch(() => {
        showModal.value = false
      })
      .finally(() => {
        processing.value = false
      })
  } else {
    showModal.value = false
    emit('done')
  }
}
</script>
