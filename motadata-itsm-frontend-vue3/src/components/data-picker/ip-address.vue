<template>
  <InlineEdit
    :field="fieldLabel"
    :model-value="modelValue"
    :input-size="inputSize"
    :disabled="disabled"
    :can-delete="canDelete"
    :rules="ipValidationRules"
    v-bind="filteredAttrs"
    @update:model-value="
      (value) => {
        emit('update:modelValue', value)
        emit('change', value)
      }
    "
    @remove="
      () => {
        emit('update:modelValue', '')
        emit('change', '')
      }
    "
  >
    <template v-slot:item-renderer="{ item, edit }">
      <div class="flex pr-2 input-hover">
        <div class="flex-1 ml-1-5">{{ item || '---' }}</div>
        <div v-if="!disabled" class="action">
          <MTooltip>
            <template v-slot:trigger>
              <MIcon
                name="lucide-square-pen"
                class="cursor-pointer text-neutral-light"
                @click="edit"
              />
            </template>
            {{ t('edit') }}
          </MTooltip>
        </div>
      </div>
    </template>
  </InlineEdit>
</template>

<script setup>
import { computed, useAttrs } from 'vue'
import { useI18n } from '@/composables/useI18n'
import InlineEdit from '../inline-edit/inline-edit.vue'

defineOptions({
  name: 'IPAddress',
  inheritAttrs: false,
})

// Props
const props = defineProps({
  modelValue: {
    type: String,
    default: undefined,
  },
  field: {
    type: String,
    default: undefined,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  canDelete: {
    type: Boolean,
    default: false,
  },
  inputSize: {
    type: String,
    default: undefined,
  },
  rules: {
    type: Object,
    default: undefined,
  },
})

// Emits
const emit = defineEmits(['update:modelValue', 'change'])

const attrs = useAttrs()
const { t, tc } = useI18n()

const fieldLabel = computed(() => props.field || tc('ip_address'))

const ipValidationRules = computed(() => {
  // Merge internal IP validation rules with any rules passed via props/attrs
  const internalRules = {
    required: !props.canDelete,
    ip: true,
    ...(attrs.rules || {}),
  }

  // If rules are passed via props or attrs, merge them (preserve ip: true)
  const passedRules = props.rules || attrs.rules

  if (passedRules) {
    return {
      ...internalRules,
      ...passedRules,
      ip: true, // Always ensure IP validation is enabled
    }
  }

  return internalRules
})

const filteredAttrs = computed(() => {
  const { rules, ...rest } = attrs
  return rest
})
</script>
