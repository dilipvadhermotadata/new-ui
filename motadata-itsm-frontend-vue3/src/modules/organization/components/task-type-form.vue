<template>
  <MPopover
    trigger="click"
    placement="bottomLeft"
    overlay-class-name="form-overlay"
    :overlay-style="{ minWidth: '450px' }"
    :open="isOpen"
    @openChange="handleOpenChange"
  >
    <template v-slot:trigger>
      <a class="flex items-center mb-4">
        <MIcon id="add-task-type-icon" name="plus-circle" size="lg" class="mx-1" />
        {{ t('add_task_type') }}
      </a>
    </template>
    <template v-slot:content>
      <FlotoForm ref="form" layout="vertical" @submit="onSubmit">
        <FlotoFormItem
          id="name-input"
          v-model="taskType.name"
          auto-focus
          rules="required|short_text"
          :label="t('name')"
          :placeholder="t('name')"
        />

        <template v-slot:submit>
          <MButton id="save-btn" type="submit" variant="primary">
            {{ t('save') }}
          </MButton>
          <MButton id="cancel-btn" type="button" variant="default" @click="hide">
            {{ t('cancel') }}
          </MButton>
        </template>
      </FlotoForm>
    </template>
  </MPopover>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'TaskTypeForm' })

const { t } = useI18n()
const emit = defineEmits(['submit'])

const isOpen = ref(false)
const taskType = ref({})

// Reset on open (openChange fires when the trigger is clicked, BEFORE the popover content
// mounts) so the fresh form starts empty. Doing it here — rather than after the popover is
// shown — avoids the required-field validation flash that appeared when the stale value was
// cleared on an already-visible form. `hide()` only closes.
function handleOpenChange(visible) {
  isOpen.value = visible
  if (visible) {
    taskType.value = {}
  }
}

function hide() {
  isOpen.value = false
}

function onSubmit() {
  emit('submit', taskType.value)
  hide()
}
</script>
