<template>
  <!-- Task uses FlotoTaskDrawer for parity with list row behavior -->
  <!-- <FlotoTaskDrawer
    v-if="moduleName === Constants.TASK && editingItem && isTaskCanView(editingItem)"
    :default-task="editingItem"
    :open="Boolean(editingItem)"
    :details-disabled="!canUpdateTask(editingItem.moduleName)"
    :is-resource-archived="editingItem.referenceArchived || !editingItem.reference"
    @update="handleChange"
    @remove="handleDelete"
    @close="emit('cancel')"
  /> -->
  <MModal
    :open="Boolean(editingItem)"
    :width="width"
    overlay-class-name="scrollable-modal hide-header flush-body"
    :destroy-on-close="true"
    :mask-closable="false"
    @cancel="emit('cancel')"
  >
    <!-- <template #title>
      <slot name="title"> {{ t('edit') }} {{ editingItem.name }} </slot>
    </template> -->
    <component
      :is="detailComponent"
      v-if="editingItem"
      :use-transition="false"
      :module-name="moduleName"
      :resource-id="editingItem.id"
      :on-change="handleChange"
      :sidebar-width="{ size: 2 }"
      :detail-width="{ size: 10 }"
      :popup-width="width"
      default-sidebar-visible
      @delete="handleDelete"
    />
    <template #footer>
      <MButton
        id="kanban-update-btn"
        outline
        class="mx-1"
        :loading="processing"
        @click="handleSubmit"
      >
        {{ t('done') }}
      </MButton>
    </template>
  </MModal>
</template>

<script setup>
import { ref, computed } from 'vue'
import DetailView from '@/modules/ticket/components/detail.vue'
// The V2 shell, like ticket and project: the legacy task detail affixes its tab
// bar to the window, which inside this modal overlapped the meta row.
import TaskDetailView from '@/modules/my-tasks/components/detail-v2.vue'
import ProjectDetailView from '@/modules/project/components/detail.vue'
import Constants from '@constants'
import { useI18n } from '@/composables/useI18n'
import { useTaskPermissions } from '@/composables/useTaskPermission'

const props = defineProps({
  editingItem: { type: Object, default: undefined },
  moduleName: { type: String, required: true },
  processing: { type: Boolean, default: false },
})

const emit = defineEmits(['change', 'delete', 'submit', 'cancel'])

const { t } = useI18n()
const { canViewTask, canUpdateTask } = useTaskPermissions()

const width = ref(window.innerWidth - 300)

const detailComponent = computed(() => {
  if (
    [Constants.REQUEST, Constants.PROBLEM, Constants.CHANGE, Constants.RELEASE].indexOf(
      props.moduleName
    ) >= 0
  ) {
    return DetailView
  }
  // Add other components when available
  if (props.moduleName === Constants.PROJECT) {
    return ProjectDetailView
  }
  if (props.moduleName === Constants.TASK) {
    return TaskDetailView
  }
  return 'div'
})

const handleChange = (data) => {
  emit('change', {
    ...props.editingItem,
    ...data,
  })
}

const handleDelete = () => {
  emit('delete')
}

const handleSubmit = () => {
  emit('submit')
}

const isTaskCanView = (item) => {
  return item && canViewTask(item.moduleName)
}
</script>
