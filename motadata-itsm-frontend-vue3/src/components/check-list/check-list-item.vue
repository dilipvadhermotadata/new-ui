<template>
  <div class="flex flex-1 items-center">
    <InlineEdit
      :model-value="status.name"
      :item-style="{ display: 'flex', flex: 1, alignItems: 'center' }"
      @update:model-value="emit('update', { ...status, name: $event })"
    >
      <template #item-renderer="{ edit }">
        <MCheckbox
          :disabled="disabled || !canUpdateTask(resource.moduleName)"
          :checked="status.checked || false"
          class="!mr-2.5"
          @update:model-value="emit('update', { ...status, checked: $event })"
        />
        <div
          class="item-title flex-1 text-body"
          :class="status.checked ? 'line-through text-detail-faint' : 'text-detail'"
        >
          {{ status.name }}
        </div>
        <HoverableAction v-if="!disabled">
          <template #default="{ stickAction, unstickAction }">
            <MTooltip v-if="canUpdateTask(resource.moduleName)">
              <template #trigger>
                <MButton variant="icon" :shadow="false" :aria-label="t('edit')" @click="edit">
                  <MIcon name="lucide-square-pen" size="md" />
                </MButton>
              </template>
              {{ t('edit') }}
            </MTooltip>
            <FlotoDeleteBtn
              v-if="canArchiveTask(resource.moduleName)"
              class="ml-1"
              :message="
                t('confirm_remove_item', {
                  item: tc('check_list'),
                })
              "
              @trigger="stickAction"
              @cancel="unstickAction"
              @confirm="emit('remove', status)"
            >
              <MButton variant="icon" danger :shadow="false" :aria-label="t('delete')">
                <MIcon name="lucide-trash-2" size="md" />
              </MButton>
            </FlotoDeleteBtn>
          </template>
        </HoverableAction>
      </template>
    </InlineEdit>
  </div>
</template>

<script setup>
import { useTaskPermissions } from '@/composables/useTaskPermission'
import { useI18n } from '@/composables/useI18n'
import HoverableAction from '@/components/hoverable-action.vue'
import InlineEdit from '@/components/inline-edit/inline-edit.vue'

defineOptions({
  name: 'CheckListItem',
})

const { canUpdateTask, canArchiveTask } = useTaskPermissions()
const { t, tc } = useI18n()

const props = defineProps({
  resource: {
    type: Object,
    required: true,
  },
  status: {
    type: Object,
    required: true,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  hideDefaultAction: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['update', 'remove'])
</script>
