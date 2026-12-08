<template>
  <InlineEdit
    :field="field"
    :model-value="modelValue"
    :input-size="inputSize"
    :disabled="disabled"
    :can-delete="canDelete"
    v-bind="attrs"
    @update:model-value="
      (value) => {
        emit('update:modelValue', value)
        emit('change', value)
      }
    "
  >
    <template v-slot:item-renderer="{ item, edit }">
      <div class="flex my-1 py-1 pr-2" @mouseenter="handleMouseEnter" @mouseleave="handleMouseExit">
        <div class="flex-1">{{ item || '---' }}</div>
        <div v-if="showEditIcon && !disabled" class="action">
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
import { ref, computed, useAttrs } from 'vue'
import InlineEdit from '@/components/inline-edit/inline-edit.vue'
import { useI18n } from '@/composables/useI18n'

// Define component name
defineOptions({
  name: 'Subdomain',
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

// State
const showEditIcon = ref(false)

// Computed field value with fallback
const field = computed(() => props.field || tc('subdomain'))

// Methods
const handleMouseExit = () => {
  if (props.disabled) {
    return
  }
  showEditIcon.value = false
}

const handleMouseEnter = () => {
  showEditIcon.value = true
}
</script>
