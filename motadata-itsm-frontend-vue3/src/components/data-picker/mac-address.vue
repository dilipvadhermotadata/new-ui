<template>
  <InlineEdit
    :field="fieldLabel"
    :model-value="modelValue"
    :input-size="inputSize"
    :disabled="disabled"
    :can-delete="canDelete"
    :rules="macValidationRules"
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
  name: 'MacAddress',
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
})

// Emits
const emit = defineEmits(['update:modelValue', 'change'])

const attrs = useAttrs()
const { t, tc } = useI18n()

const fieldLabel = computed(() => props.field || tc('mac_address'))

const macValidationRules = computed(() => {
  return {
    required: !props.canDelete,
    mac_address: true,
    ...(attrs.rules || {}),
  }
})

const filteredAttrs = computed(() => {
  const { rules, ...rest } = attrs
  return rest
})
</script>
