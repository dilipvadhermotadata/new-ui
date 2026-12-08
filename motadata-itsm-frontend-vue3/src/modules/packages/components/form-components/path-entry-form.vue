<template>
  <MPopover
    ref="mPopoverRef"
    trigger="click"
    placement="bottomLeft"
    overlay-class-name="form-overlay"
    :disabled="disabled"
    :overlay-style="{ minWidth: '650px' }"
    v-model:open="isPopoverOpen"
    @hide="handleHide"
    @show="handleShow"
  >
    <template v-slot:trigger>
      <slot name="trigger" />
    </template>
    <template #content>
      <MRow>
        <MCol>
          <h6 class="text-primary"><slot name="heading"></slot></h6>
        </MCol>
      </MRow>
      <FlotoForm ref="form" layout="vertical" @submit="onSubmit">
        <FlotoFormItem v-model="formData.path" rules="required|subject" :label="t('path')">
          <MInput
            ref="inputRef"
            v-model="formData.path"
            placeholder="e.g. \Server NameFolderabc-setup"
          />
        </FlotoFormItem>
        <template v-slot:submit>
          <MButton type="submit" variant="primary" class="mx-1">
            {{ formData.id ? t('update') : t('add') }}
          </MButton>
          <MButton variant="default" @click="hide">
            {{ t('cancel') }}
          </MButton>
        </template>
      </FlotoForm>
    </template>
  </MPopover>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'PatchEntryForm' })

const props = defineProps({
  defaultValue: {
    type: Object,
    default() {
      return {}
    },
  },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['hide', 'submit'])

const { t } = useI18n()

const mPopoverRef = ref(null)
const inputRef = ref(null)
const form = ref(null)
const isPopoverOpen = ref(false)
const formData = ref({
  ...props.defaultValue,
})

watch(
  () => props.defaultValue,
  (newValue) => {
    formData.value = { ...newValue }
  }
)

function hide() {
  isPopoverOpen.value = false
  formData.value = { ...props.defaultValue }
}

function handleHide() {
  emit('hide')
  formData.value = { ...props.defaultValue }
}

function handleShow() {
  setTimeout(() => {
    inputRef.value && inputRef.value.focus()
  }, 400)
}

function onSubmit() {
  emit('submit', formData.value)
  hide()
}
</script>
