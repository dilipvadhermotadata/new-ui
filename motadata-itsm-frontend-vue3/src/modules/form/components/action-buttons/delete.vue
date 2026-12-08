<template>
  <FlotoAnchorLink :aria-label="t('delete')" href="javascript:;" @click.stop="triggerRemoveAction">
    <MTooltip>
      <template #trigger>
        <MIcon name="times" />
      </template>
      {{ t('delete') }}
    </MTooltip>

    <FlotoConfirmModal
      :open="showConfirmModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @hide="showConfirmModal = false"
      @confirm="handleConfirm"
      @cancel="handleCancel"
    >
      <template #icon>
        <MIcon name="exclamation-triangle" class="w-full text-secondary-red" size="2x" />
      </template>
      <template #message>
        <b>
          <span class="text-secondary-red">
            {{ t('confirm_remove_control_item') }}
          </span>
          <br />
          {{
            t('confirm_delete_item', {
              resource: t('field'),
            })
          }}
        </b>
      </template>
      <template #actions="{ success, cancel }">
        <MButton id="ok-btn" @click.stop="success">
          {{ okTextValue }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click.stop="cancel">
          {{ cancelTextValue }}
        </MButton>
      </template>
    </FlotoConfirmModal>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref, nextTick, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'

const { t } = useI18n()

defineOptions({
  name: 'ControlDeleteBtn',
})

const props = defineProps({
  okText: {
    type: String,
    default: '',
  },
  cancelText: {
    type: String,
    default: '',
  },
})

// Computed properties for default text values
const defaultOkText = computed(() => t('yes'))
const defaultCancelText = computed(() => t('cancel'))

// Use computed properties for the actual text values
const okTextValue = computed(() => props.okText || defaultOkText.value)
const cancelTextValue = computed(() => props.cancelText || defaultCancelText.value)

const emit = defineEmits(['show', 'click', 'cancel'])

const showConfirmModal = ref(false)
const processing = ref(false)

const triggerRemoveAction = () => {
  emit('show')
  setTimeout(() => {
    showConfirmModal.value = true
  }, 400)
}

const handleConfirm = () => {
  processing.value = true
  emit('click')
  nextTick(() => {
    showConfirmModal.value = false
    processing.value = false
  })
}

const handleCancel = () => {
  showConfirmModal.value = false
  processing.value = false
  emit('cancel')
}
</script>
