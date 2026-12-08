<template>
  <MModal
    ref="modal"
    :open="modalVisible"
    centered
    overlay-class-name="floto-confirm-modal"
    class="max-w-md"
    :get-popup-container="() => document.body"
    v-bind="$attrs"
    @success="handleConfirm"
    @cancel="handleCancel"
    @hide="handleHide"
    @visibleChange="handleVisibleChange"
  >
    <!-- Trigger -->
    <template #trigger="{ open }">
      <slot name="trigger" :open="open"></slot>
    </template>

    <!-- Body -->
    <slot>
      <MRow class="items-center">
        <MCol :size="2" class="" :class="{ 'shadow-none': noIconShadow }">
          <slot name="icon"></slot>
        </MCol>
        <MCol :size="10" class="flex items-center">
          <slot name="message"></slot>
        </MCol>
      </MRow>
    </slot>

    <!-- Footer -->
    <template #footer="{ success, cancel }">
      <slot name="actions" :success="success" :cancel="cancel" :processing="processing">
        <MButton id="yes-btn" :loading="processing" @click.stop="handleConfirm">
          {{ t('yes') }}
        </MButton>
        <MButton
          v-if="!processing"
          id="no-btn"
          class="mx-1"
          variant="default"
          @click.stop="handleCancel"
        >
          {{ t('no') }}
        </MButton>
      </slot>
    </template>
  </MModal>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'FlotoConfirmModal' })

// Props
const props = defineProps({
  modelValue: { type: Boolean, default: false }, // use v-model instead of open
  noIconShadow: { type: Boolean, default: false },
  processing: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['update:modelValue', 'confirm', 'cancel', 'hide'])

// Composables
const { t } = useI18n()

// State
const modalVisible = ref(props.modelValue)

// Sync with v-model
watch(
  () => props.modelValue,
  (val) => {
    modalVisible.value = val
  }
)

watch(modalVisible, (val) => {
  emit('update:modelValue', val)
  if (!val) emit('hide')
})

// Handlers
const handleConfirm = () => {
  emit('confirm')
  modalVisible.value = false
}

const handleCancel = () => {
  emit('cancel')
  modalVisible.value = false
}

const handleHide = () => {
  emit('hide')
}

const handleVisibleChange = (visible) => {
  modalVisible.value = visible
}
</script>
<style lang="less">
.floto-confirm-modal {
  .@{ant-prefix}-modal-content {
    max-width: 450px;
  }

  .icon-container {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 70px;
    height: 70px;
    border-radius: 50%;
    //box-shadow: 2px 2px 30px -4px rgba(0, 0, 0, 0.6);
    // box-shadow: 2px 2px 30px -4px rgba(0, 0, 0, 0.6);
    // box-shadow: 2px 2px 30px -4px rgba(0, 0, 0, 0.6);

    &.without-shadow {
      box-shadow: none;
    }
  }
}
</style>
