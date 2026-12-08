<template>
  <MPopover
    trigger="click"
    overlay-class-name="form-overlay"
    :placement="popoverPlacement"
    :overlay-style="{ minWidth: '450px' }"
    :open="isOpen"
    @openChange="handleOpenChange"
  >
    <template #trigger>
      <slot>
        <a tabindex="0" role="button" class="flex items-center mb-4">
          <MTooltip>
            <template #trigger>
              <span class="text-primary flex items-center">
                <MIcon name="plus-circle" size="lg" class="mr-1"></MIcon>
                {{ t('add_status') }}
              </span>
            </template>
            {{ t('add_status') }}
          </MTooltip>
        </a>
      </slot>
    </template>
    <template #content>
      <FlotoForm ref="formRef" layout="vertical" @submit="onSubmit">
        <FlotoFormItem
          id="name-input"
          v-model="formValue.name"
          rules="required|short_text"
          :label="`${moduleName === Constants.REQUEST ? tc('technician_portal_name') : t('name')}`"
        >
          <MInput
            v-model="formValue.name"
            auto-focus
            :placeholder="`${
              moduleName === Constants.REQUEST ? tc('technician_portal_name') : t('name')
            }`"
          />
        </FlotoFormItem>
        <FlotoFormItem
          v-if="moduleName === Constants.REQUEST"
          id="support-portal-name-input"
          v-model="formValue.supportPortalStatusName"
          rules="required|short_text"
          :label="t('support_portal_name')"
        >
          <MInput
            v-model="formValue.supportPortalStatusName"
            :placeholder="t('support_portal_name')"
          />
        </FlotoFormItem>
        <FlotoFormItem :label="t('color')" :placeholder="t('color')">
          <ColorPicker
            id="color-picker"
            v-model="formValue.color"
            tabindex="0"
            @update:modelValue="$emit('update', { ...status, color: $event })"
          />
        </FlotoFormItem>
        <template #submit>
          <MButton id="save-btn" type="submit" variant="primary">
            {{ formValue.id ? t('update') : t('save') }}
          </MButton>
          <MButton id="cancel-btn" type="button" variant="default" @click="hide">
            {{ t('cancel') }}
          </MButton>
        </template>
      </FlotoForm>
    </template>
  </MPopover>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useAuthComputed } from '@/state/auth/helpers'
import ColorPicker from '@/components/color-picker.vue'

defineOptions({
  name: 'StatusForm',
})

const props = defineProps({
  moduleName: {
    type: String,
    required: true,
  },
  defaultValue: {
    type: Object,
    default() {
      return {}
    },
  },
})

const emit = defineEmits(['submit', 'update'])

const { t, tc } = useI18n()
const { isRtl } = useAuthComputed()

const formRef = ref(null)
const isOpen = ref(false)

const status = ref({
  color: '#a5bad0',
  ...props.defaultValue,
})

const formValue = computed({
  get() {
    return status.value
  },
  set(value) {
    status.value = value
  },
})

const popoverPlacement = computed(() => {
  return isRtl.value ? 'bottomRight' : 'bottomLeft'
})

watch(
  () => props.defaultValue,
  (newValue) => {
    status.value = {
      color: '#a5bad0',
      ...newValue,
    }
  }
)

watch(
  () => formValue.value.name,
  (newValue) => {
    if (!formValue.value.id && newValue && props.moduleName === Constants.REQUEST) {
      formValue.value = {
        ...formValue.value,
        supportPortalStatusName: newValue,
      }
    }
  }
)

function handleOpenChange(visible) {
  isOpen.value = visible
  if (visible) {
    formValue.value = { color: '#a5bad0', ...props.defaultValue }
  }
}

function hide() {
  // Only close — do NOT clear formValue here. Emptying the required-bound name fields while
  // the form is still visible makes them fail `required` and flashes validation errors before
  // the popover closes. handleOpenChange already resets the form on the next open.
  isOpen.value = false
}

function onSubmit() {
  emit('submit', formValue.value)
  hide()
}
</script>
