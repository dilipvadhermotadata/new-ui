<template>
  <MPopover
    ref="mPopoverRef"
    v-model:open="isOpen"
    trigger="click"
    overlay-class-name="form-overlay"
    :placement="popoverPlacment"
    :overlay-style="{ minWidth: '450px' }"
    @hide="onHide"
  >
    <template v-slot:trigger>
      <slot name="trigger" />
    </template>
    <template v-slot:content>
      <MRow>
        <MCol>
          <h6 class="text-primary"><slot name="heading" /></h6>
        </MCol>
      </MRow>
      <FlotoForm ref="form" layout="vertical" @submit="onSubmit">
        <FlotoFormItem
          id="name-input"
          rules="required|short_text"
          v-model="formData.name"
          :label="t('name')"
        >
          <MInput v-model="formData.name" auto-focus :placeholder="t('name')" />
        </FlotoFormItem>
        <FlotoFormItem
          v-if="useColor"
          v-model="formData.color"
          :label="t('color')"
          :placeholder="t('color')"
        >
          <ColorPicker id="color-picker" v-model="formData.color" />
        </FlotoFormItem>
        <FlotoFormItem
          v-if="useDescription"
          v-model="formData.description"
          :label="t('description')"
          :placeholder="t('description')"
          type="textarea"
        />
        <template v-slot:submit>
          <MButton id="update-save-btn" type="submit" variant="primary">
            {{ formData.id ? t('update') : t('save') }}
          </MButton>
          <MButton id="cancel-btn" variant="default" @click="hide">
            {{ t('cancel') }}
          </MButton>
        </template>
      </FlotoForm>
    </template>
  </MPopover>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'
import ColorPicker from '@/components/color-picker.vue'

defineOptions({ name: 'SingleEntryForm' })

const props = defineProps({
  createFn: { type: Function, default: undefined },
  updateFn: { type: Function, default: undefined },
  parent: { type: Object, default: undefined },
  useColor: { type: Boolean, default: false },
  useDescription: { type: Boolean, default: false },
  defaultValue: {
    type: Object,
    default() {
      return {}
    },
  },
})

const emit = defineEmits(['submit', 'hide', 'update'])

const { t } = useI18n()
const { isRtl } = useAuthComputed()

const mPopoverRef = ref(null)
const isOpen = ref(false)
const formData = ref({ ...props.defaultValue })

const popoverPlacment = computed(() => {
  return isRtl.value ? 'bottomRight' : 'bottomLeft'
})

watch(
  () => props.defaultValue,
  (newValue) => {
    formData.value = { ...newValue }
  }
)

watch(isOpen, (val) => {
  if (val) {
    formData.value = { ...props.defaultValue }
  }
})

function hide() {
  isOpen.value = false
}

function onHide() {
  formData.value = { ...props.defaultValue }
  emit('hide')
}

function onSubmit() {
  emit('submit', formData.value)
  hide()
}
</script>
