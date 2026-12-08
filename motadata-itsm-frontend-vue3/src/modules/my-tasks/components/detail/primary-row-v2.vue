<template>
  <DetailMetaRow :entries="metaEntries">
    <template #entry-icon="{ entry }">
      <FlotoUserDrawer
        v-if="entry.key === 'assignee' && resource.technicianId"
        :user-id="resource.technicianId"
        :disabled="true"
      />
      <FlotoLink
        v-else-if="entry.key === 'reference' && referenceLink"
        :to="referenceLink"
        class="max-w-35 truncate text-sm font-500 !text-page-link hover:underline"
      >
        {{ resource.reference }}
      </FlotoLink>
      <FlotoDot v-else-if="entry.color" :size="8" :bg="entry.color" />
    </template>
  </DetailMetaRow>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useStatusComputed } from '@/state/status/helpers'
import { usePriorityComputed } from '@/state/priority/helpers'
import { useTaskComputed } from '@/state/task/helpers'
import DetailMetaRow from '@/components/detail-card/detail-meta-row.vue'
import datetime from '@/filters/datetime'
import { useTaskReferenceLink } from '@/modules/my-tasks/composables/useTaskReferenceLink'

defineOptions({ name: 'MyTaskPrimaryRowV2' })

const props = defineProps({
  resource: { type: Object, required: true },
  /** System fields the viewer may see, as the sidebar reads them; unset = everything. */
  allowedSystemFields: { type: Array, default: undefined },
})

const allowed = (paramName) =>
  !props.allowedSystemFields || props.allowedSystemFields.includes(paramName)

const { t, tc } = useI18n()
const referenceLink = useTaskReferenceLink(() => props.resource)

const { taskStatus } = useStatusComputed()
const { priorities } = usePriorityComputed()
const { taskTypeOptions } = useTaskComputed()

const currentStatus = computed(
  () => (taskStatus.value || []).find((s) => s.id === props.resource.statusId) || {}
)
const currentPriority = computed(
  () => (priorities.value || []).find((p) => p.id === props.resource.priorityId) || {}
)
const currentTaskType = computed(
  () => (taskTypeOptions.value || []).find((tt) => tt.id === props.resource.taskTypeId) || {}
)

const metaEntries = computed(() => {
  const entries = []
  if (currentStatus.value.name && allowed('statusId')) {
    entries.push({
      key: 'status',
      label: t('status'),
      color: currentStatus.value.color,
      value: currentStatus.value.name,
    })
  }
  if (currentPriority.value.name && allowed('priorityId')) {
    entries.push({
      key: 'priority',
      label: t('priority'),
      color: currentPriority.value.color,
      value: currentPriority.value.name,
    })
  }
  if (allowed('technicianId')) {
    entries.push({
      key: 'assignee',
      label: tc('assignee'),
      // FlotoUserDrawer renders the name itself when a technician is set.
      value: props.resource.technicianId ? '' : t('unassigned'),
    })
  }
  if (currentTaskType.value.name && allowed('taskTypeId')) {
    entries.push({
      key: 'task_type',
      label: t('type'),
      value: currentTaskType.value.name,
    })
  }
  if (allowed('endTime')) {
    const endTime = (props.resource.timeRange || {}).endTime
    entries.push({
      key: 'due',
      label: t('due_by'),
      value: endTime ? datetime(endTime, undefined, false) : '---',
    })
  }
  if (props.resource.reference) {
    entries.push({
      key: 'reference',
      label: t('reference'),
      // The link renders through #entry-icon when there is somewhere to go.
      value: referenceLink.value ? '' : props.resource.reference,
    })
  }
  return entries
})
</script>
