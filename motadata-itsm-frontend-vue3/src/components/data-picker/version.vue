<template>
  <InlineEdit
    :field="tc('version')"
    :model-value="modelValue"
    :input-size="inputSize"
    :rules="{
      required: false,
      short_text: true,
    }"
    v-bind="$attrs"
    @update:model-value="handleChange"
  >
    <template #item-renderer="{ item, edit }">
      <div class="flex pr-2 input-hover">
        <div class="flex-1 ml-1-5">{{ item || '---' }}</div>
        <div v-if="!disabled" class="action">
          <MTooltip>
            <template #trigger>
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
import InlineEdit from '@/components/inline-edit/inline-edit.vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'Version',
  inheritAttrs: false,
})

const props = defineProps({
  modelValue: { type: String, default: undefined },
  disabled: { type: Boolean, default: false },
  canDelete: { type: Boolean, default: false },
  inputSize: {
    type: String,
    default: undefined,
  },
})

const emit = defineEmits(['update:modelValue', 'change'])

const { t, tc } = useI18n()

const handleChange = (value) => {
  emit('update:modelValue', value)
  emit('change', value)
}
</script>
