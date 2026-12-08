<template>
  <div class="flex flex-1 items-center">
    <InlineEdit
      :model-value="taskType.name"
      :item-style="{ display: 'flex', flex: 1, alignItems: 'center' }"
      @update:model-value="emit('update', { ...taskType, name: $event })"
      @current-editing="emit('current-editing', $event)"
    >
      <template v-slot:item-renderer="{ edit }">
        <div class="item-title flex-1">{{ taskType.name }}</div>
        <HoverableAction v-if="!disabled" class="flex items-center">
          <template v-slot="{ stickAction, unstickAction }">
            <MTooltip v-if="taskType.canEdit">
              <template v-slot:trigger>
                <MIcon
                  name="pencil"
                  size="lg"
                  class="mr-2 cursor-pointer text-neutral-light"
                  @click="edit"
                />
              </template>
              {{ t('edit') }}
            </MTooltip>
            <FlotoDeleteBtn
              v-if="taskType.canDelete"
              :message="
                t('confirm_delete_item', {
                  item: tc('task_type'),
                })
              "
              @trigger="stickAction"
              @cancel="unstickAction"
              @confirm="emit('remove', taskType)"
            >
              <MIcon name="times-circle" class="text-secondary-red" size="lg" />
            </FlotoDeleteBtn>
          </template>
        </HoverableAction>
      </template>
    </InlineEdit>
  </div>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import HoverableAction from '@components/hoverable-action.vue'
import InlineEdit from '@components/inline-edit/inline-edit.vue'

defineOptions({ name: 'TaskTypeItem' })

const { t, tc } = useI18n()

const emit = defineEmits(['update', 'remove', 'current-editing'])

defineProps({
  taskType: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
})
</script>
