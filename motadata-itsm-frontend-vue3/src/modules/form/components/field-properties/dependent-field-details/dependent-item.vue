<template>
  <div class="flex flex-1 items-center min-w-0">
    <InlineEdit
      :field="t('option')"
      :model-value="option.name"
      :rules="{
        required: true,
        // eslint-disable-next-line
        short_text: false,
        max: 255,
      }"
      :item-style="{ display: 'flex', flex: '1', minWidth: 0 }"
      :update-fn="handleUpdate"
      @update:model-value="$emit('update', { ...option, name: $event })"
      @current-editing="$emit('current-editing', $event)"
    >
      <template v-slot:item-renderer="{ edit }">
        <div class="item-title flex-1 min-w-0">
          <div class="text-ellipsis">{{ option.name }}</div>
        </div>
        <template v-if="!disabled">
          <MTooltip>
            <template v-slot:trigger>
              <MIcon
                name="pencil"
                size="lg"
                class="mx-1 cursor-pointer text-neutral-light"
                @click="edit"
              />
            </template>
            {{ t('edit') }}
          </MTooltip>
          <MTooltip>
            <template v-slot:trigger>
              <MIcon
                name="times"
                size="lg"
                class="mx-1 cursor-pointer text-secondary-red"
                @click="$emit('remove', option)"
              />
            </template>
            {{ t('delete') }}
          </MTooltip>
          <slot name="additional-actions"> </slot>
        </template>
      </template>
    </InlineEdit>
  </div>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import InlineEdit from '@components/inline-edit/inline-edit.vue'

defineOptions({
  name: 'DependentItem',
})

// Props
const props = defineProps({
  option: { type: Object, required: true },
  canAdd: { type: Boolean, required: true },
  toggleExpand: { type: Function, default: undefined },
  disabled: { type: Boolean, default: false },
  deleteConfirmationMessage: { type: String, default: undefined },
  updateFn: { type: Function, required: true },
})

// Emits
const emit = defineEmits(['update', 'current-editing', 'remove'])

// Composables
const { t } = useI18n()

// Methods
const handleUpdate = (name) => {
  return props.updateFn({ ...props.option, name })
}
</script>
