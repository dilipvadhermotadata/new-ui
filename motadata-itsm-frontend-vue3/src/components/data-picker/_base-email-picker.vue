<template>
  <FlotoForm ref="form" :show-notification="false" layout="vertical" @submit="handleAddTag">
    <MFormItem
      class="!mb-0"
      :error="errorMessage"
      :validate-status="meta.touched && !meta.valid ? 'error' : undefined"
    >
      <div class="flex flex-wrap items-center email-input-container">
        <template v-if="!ccEmail"> To : </template>
        <template v-else> Cc : </template>
        <template v-for="(tag, index) in tags" :key="index">
          <MTag
            :ref="`tagRef-${index}`"
            :variant="variant"
            class="flex items-center mx-1 my-1 email-tag"
            :aria-label="`${t('remove_tag', { tag: tag || t('tag') })}`"
            :rounded="true"
            :closable="!disabled"
            :confirmable="confirmBeforeRemove"
            :ok-text="okText"
            :cancel-text="cancelText"
            @close="handleRemoveTag(tag)"
          >
            {{ tag }}
          </MTag>
        </template>
        <slot name="prefix-text"> </slot>

        <div class="flex-grow email-input-wrapper">
          <FlotoRequesterEmail
            :key="resetKey"
            v-model="tagValue"
            is-email
            :show-hint="false"
            auto-focus
            size="small"
            :advanced-searchable="false"
            :show-full-details="true"
            :placeholder="placeholder || ''"
            v-bind="$attrs"
            @pressEnter="validateAndAddTag"
            @keydown.tab.prevent="validateAndAddTag"
            @keydown.enter.prevent="validateAndAddTag"
            @blur="validateAndAddTag"
            @select="handleSelect"
          />
        </div>
        <span v-if="!ccEmail" class="text-neutral-light cursor-pointer" @click="toggleCc">
          cc
        </span>
      </div>
    </MFormItem>
    <template #submit><span /></template>
  </FlotoForm>
</template>

<script setup>
import { ref, computed, nextTick, watch } from 'vue'
import { useField } from 'vee-validate'
import { useI18n } from '@/composables/useI18n'

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  disabled: { type: Boolean, default: false },
  placeholder: { type: String, default: undefined },
  variant: { type: String, default: 'neutral-lighter' },
  confirmBeforeRemove: { type: Boolean, default: false },
  okText: {
    type: String,
    default: () => 'yes',
  },
  cancelText: {
    type: String,
    default: () => 'cancel',
  },
  ccEmail: {
    type: Boolean,
    default: false,
  },
  size: {
    type: String,
    default: 'small',
  },
  rules: {
    type: Object,
    default: undefined,
  },
})

const emit = defineEmits(['update:modelValue', 'toggle-cc'])

const form = ref(null)
const tagValue = ref('')
const resetKey = ref(0)
const selectedRequester = ref(null)
const showCc = ref(false)

const tags = computed(() => props.modelValue || [])
const validationRules = computed(() => {
  const rules = props.rules || { email: true }
  // Convert rules object to vee-validate v4 format
  if (rules.email === true) {
    return 'email'
  }
  return rules
})

// Use vee-validate v4's useField composition API
// Make field name unique based on ccEmail prop to avoid conflicts
const fieldName = computed(() => (props.ccEmail ? 'cc_email_tag_input' : 'email_tag_input'))

const {
  value: fieldValue,
  errorMessage,
  meta,
  validate,
  resetField,
} = useField(fieldName, validationRules, {
  initialValue: '',
  validateOnValueUpdate: false,
  validateOnMount: false,
  label: 'Email',
})

const { t } = useI18n()

watch(tagValue, async (newValue) => {
  if (!errorMessage.value) return
  fieldValue.value = newValue
  await validate()
})

const toggleCc = () => {
  showCc.value = !showCc.value
  emit('toggle-cc', showCc.value)
}

const getEmailName = (email) => {
  return email.split('@')[0]
}

const resetInput = () => {
  tagValue.value = ''
  resetField()
  nextTick(() => {
    resetKey.value += 1
  })
}

const handleSelect = (value) => {
  if (!value) return

  const email = typeof value === 'string' ? value : value.value || value.label || ''

  if (!email) return
  if (!isDuplicate(email)) {
    const updatedValue = [...tags.value, email]
    emit('update:modelValue', updatedValue)
    resetInput()
  }
}

const validateAndAddTag = async () => {
  if (!tagValue.value) return

  if (isDuplicate(tagValue.value)) {
    resetInput()
    return
  }

  try {
    // Set the field value and validate
    fieldValue.value = tagValue.value
    const { valid } = await validate()

    if (valid === true) {
      const updatedValue = [...tags.value, tagValue.value]
      emit('update:modelValue', updatedValue)
      resetInput()
    }
  } catch (error) {}
}

const isDuplicate = (tag) => {
  return tags.value.includes(tag)
}

const handleRemoveTag = (tag) => {
  const updatedValue = tags.value.filter((t) => t !== tag)
  emit('update:modelValue', updatedValue)
}

const handleAddTag = () => {
  validateAndAddTag()
}
</script>

<style lang="less" scoped>
// stylelint-disable-next-line
.mb-0 {
  padding-bottom: 0 !important;
  margin-bottom: 0 !important;
}

.email-input-container {
  min-height: 32px;
  padding: 2px 8px;
  background: var(--page-background-color);
  border-bottom: 1px solid var(--border-color);
}

.email-input-wrapper {
  :deep(.ant-form-item) {
    margin-bottom: 0;
  }

  :deep(.ant-input) {
    height: 28px;
    padding: 4px;
    border: none;

    &:focus {
      box-shadow: none;
    }
  }
}

.email-tag {
  height: 24px;
  padding: 0 8px;
  margin: 2px;
  line-height: 24px;
  background-color: var(--neutral-lighter);
  border-radius: 16px;
}

:deep(.has-error) {
  .ant-form-item-explain {
    min-height: 20px;
    padding-top: 2px;
    font-size: 12px;
    color: var(--error-color, #ff4d4f) !important;
  }

  .ant-input {
    border-color: var(--error-color, #ff4d4f);

    &:focus {
      border-color: var(--error-color, #ff4d4f);
      box-shadow: 0 0 0 2px rgba(255, 77, 79, 0.2);
    }
  }
}

.removable-tag:focus-visible {
  svg[data-icon='times'] {
    border-radius: 50%;
    outline: 1px solid var(--primary);
    outline-offset: 1px;
    fill: var(--primary);

    path {
      fill: var(--primary);
    }
  }
}
</style>
