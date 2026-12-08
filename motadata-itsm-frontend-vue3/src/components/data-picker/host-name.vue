<template>
  <InlineEdit
    :field="field"
    :model-value="modelValue"
    :input-size="inputSize"
    :disabled="disabled"
    :can-delete="canDelete"
    v-bind="attrs"
    @update:model-value="emit('update:modelValue', $event)"
    @change="emit('change', $event)"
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
import InlineEdit from '@/components/inline-edit/inline-edit.vue'
import { useI18n } from '@/composables/useI18n'

// Define component name
defineOptions({
  name: 'Host',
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

// Composables
const attrs = useAttrs()
const { t, tc } = useI18n()

// Computed field value with fallback
const field = computed(() => props.field || tc('host_name'))
</script>
