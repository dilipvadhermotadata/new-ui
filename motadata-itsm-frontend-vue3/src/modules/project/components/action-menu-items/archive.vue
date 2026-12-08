<template>
  <div @click="triggerAction" class="cursor-pointer">
    <MIcon name="file-archive" class="action-menu-icon" />
    <span class="ml-1 action-menu-text">
      {{ t('archive') }}
    </span>
  </div>

  <FlotoConfirmModal
    :open="showModal"
    prevent-auto-close-on-confirm
    :processing="processing"
    @cancel="showModal = false"
    @confirm="handleConfirmAction"
  >
    <template v-slot:icon>
      <MIcon name="file-archive" class="w-full text-primary" size="2x" />
    </template>
    <template v-slot:message>
      <span>
        {{
          t('confirm_archive', {
            resource: tc(moduleName, count),
          })
        }}
      </span>
      <br />
      <br />
      <span>
        <FlotoFormItem id="archive-associated-agents" class="!mb-0 !pb-0">
          <MCheckbox
            :checked="archiveTask"
            @change="archiveTask = $event"
            :style="{ lineHeight: '20px' }"
          >
            {{ tc('remove_project_task') }}
          </MCheckbox>
        </FlotoFormItem>
      </span>
    </template>
  </FlotoConfirmModal>
</template>

<script setup>
/**
 * Project Archive Action Component
 * Handles archiving of selected project items
 */
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'ProjectArchiveAction',
})

const props = defineProps({
  moduleName: { type: String, required: true },
  handleArchiveItems: { type: Function, required: true },
  count: { type: Number, default: 1 },
})

const emit = defineEmits(['trigger'])

const { t, tc } = useI18n()

const showModal = ref(false)
const processing = ref(false)
const archiveTask = ref(true)

const triggerAction = () => {
  emit('trigger')
  setTimeout(() => {
    archiveTask.value = true
    showModal.value = true
  }, 400)
}

const handleConfirmAction = () => {
  if (props.handleArchiveItems) {
    processing.value = true
    props
      .handleArchiveItems(archiveTask.value)
      .then(() => {
        showModal.value = false
      })
      .finally(() => {
        showModal.value = false
        processing.value = false
      })
  } else {
    showModal.value = false
  }
}
</script>
