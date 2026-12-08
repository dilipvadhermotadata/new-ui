<template>
  <FlotoForm ref="formRef" @submit="handleFormSubmitted">
    <MRow :gutter="0">
      <MCol :size="12">
        <MRow :gutter="0" class="flex-1">
          <MCol :size="6">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItem
                  id="name-input"
                  v-model="formValue.name"
                  auto-focus
                  :label="tc('name')"
                  :placeholder="tc('name')"
                  :disabled="disable"
                  rules="required|short_text"
                />
              </MCol>
            </MRow>
          </MCol>
          <MCol :size="12">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItem
                  id="description-input"
                  v-model="formValue.description"
                  type="textarea"
                  :label="tc('description')"
                  :placeholder="tc('description')"
                  :rows="2"
                  rules="description"
                  :disabled="disable"
                />
              </MCol>
            </MRow>
          </MCol>
          <MCol :size="12">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <h5>{{ tc('registry_item', 2) }}</h5>
                <MDivider class="mt-0" />
              </MCol>
            </MRow>
          </MCol>
          <MCol :size="12">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItem
                  v-model="formValue.registryItems"
                  :validation-label="tc('registry_item', 2)"
                  rules="required"
                >
                  <RegistryItemList v-model="formValue.registryItems" :disabled="disable" />
                </FlotoFormItem>
              </MCol>
            </MRow>
          </MCol>
        </MRow>
      </MCol>
    </MRow>
    <MDivider class="mt-0" />
    <template v-slot:submit>
      <span />
    </template>
  </FlotoForm>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import RegistryItemList from './registry-item-list.vue'

defineOptions({ name: 'RegistryTemplateForm' })

const props = defineProps({
  modelValue: {
    type: Object,
    default() {
      return {}
    },
  },
  defaultValue: {
    type: Object,
    default() {
      return {}
    },
  },
  withSubmit: { type: Boolean, default: true },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'submit'])

const { tc } = useI18n()

const formRef = ref(null)
const reistryTemplate = ref(Object.assign({ ...props.defaultValue }, props.modelValue))

const formValue = computed({
  get() {
    if (props.withSubmit) {
      return reistryTemplate.value
    }
    return props.modelValue
  },
  set(value) {
    if (props.withSubmit) {
      reistryTemplate.value = value
    } else {
      emit('update:modelValue', value)
    }
  },
})

const disable = computed(() => {
  if ((formValue.value.id && formValue.value.canEdit === false) || props.disabled) {
    return true
  }
  return false
})

function handleFormSubmitted() {
  emit('submit', formValue.value)
}

function submit() {
  formRef.value.submit()
}

defineExpose({ submit })
</script>
