<template>
  <div class="p-1">
    <div class="single-task-item">
      <div class="flex mb-2 mt-1">
        <h6 class="text-ellipsis flex-1">
          {{ task.subject }}
        </h6>
        <div class="action-buttons inline-flex flex items-center">
          <MButton
            variant="transparent"
            class="text-neutral drag-handle cursor-move small-icon-button"
          >
            <MIcon name="arrows" class="text-light" />
          </MButton>
          <MDropdown :options="taskOptions" @change="handleAction">
            <template #trigger>
              <MButton variant="transparent" class="text-neutral small-icon-button">
                <MIcon name="ellipsis-v" class="text-light" />
              </MButton>
            </template>
          </MDropdown>
        </div>
      </div>
      <FlotoForm>
        <MRow>
          <MCol :size="6" class="flex items-center">
            <FlotoFormItem :label="t('priority')">
              <FlotoPriorityPicker :model-value="task.priorityId" disabled />
            </FlotoFormItem>
          </MCol>
          <MCol :size="6" class="flex items-center">
            <FlotoFormItem :label="tc('task_type')">
              <FlotoTaskTypePicker :model-value="task.taskTypeId" disabled />
            </FlotoFormItem>
          </MCol>
          <MCol :size="6" class="flex items-center">
            <FlotoFormItem :label="t('estimated_time')">
              <div class="flex flex-col ml-2">
                {{ task.estimatedTime }} {{ task.estimatedTimeUnit }}
              </div>
            </FlotoFormItem>
          </MCol>
          <MCol :size="6" class="flex items-center">
            <FlotoFormItem :label="t('assignee')">
              <FlotoTechnicianPicker :model-value="task.technicianId" disabled class="w-full">
                <template #selected-technician="{ technician }">
                  <FlotoUserAvatar
                    size="small"
                    class="mr-1"
                    style="min-width: 24px"
                    :avatar="technician.avatar"
                  />
                  <div class="flex flex-col min-w-0">
                    <div class="text-ellipsis">
                      {{ technician.name || technician.email }}
                    </div>
                  </div>
                </template>
              </FlotoTechnicianPicker>
            </FlotoFormItem>
          </MCol>
        </MRow>
        <template #submit>
          <span />
        </template>
      </FlotoForm>
    </div>
  </div>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'TaskItem' })

const props = defineProps({
  task: { type: Object, required: true },
})

const emit = defineEmits(['edit', 'delete'])

const { t, tc } = useI18n()

const taskOptions = [
  { text: t('edit'), key: 'edit' },
  { text: t('delete'), key: 'delete' },
]

function handleAction(action) {
  emit(action.key)
}
</script>

<style lang="less" scoped>
.single-task-item {
  background-color: var(--page-background-color);
  border: 1px solid var(--border-color);
  transition: box-shadow 0.2s linear;

  .action-buttons {
    visibility: hidden;
  }
  display: flex;
  flex-direction: column;
  width: 100%;
  padding: 1rem;
  padding-bottom: 0;
  padding-right: 1rem;
  border-radius: 0.5rem;

  &:hover,
  &:focus,
  &:active {
    .action-buttons {
      visibility: visible;
    }

    box-shadow: 0 2px 4px 0 var(--neutral-lighter, rgba(0, 0, 0, 0.1));
  }
}
</style>
