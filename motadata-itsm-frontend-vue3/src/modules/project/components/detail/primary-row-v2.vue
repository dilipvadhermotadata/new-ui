<template>
  <DetailMetaRow :entries="metaEntries">
    <template #entry-icon="{ entry }">
      <!-- FlotoUserDrawer renders the owner's name itself when one is set. -->
      <FlotoUserDrawer
        v-if="entry.key === 'owner' && resource.technicianId"
        show-avatar
        :size="16"
        :user-id="resource.technicianId"
        :disabled="true"
      />
      <!-- The prototype's 56×4 bar before the percentage; string width for the
           same Ant numeric-width bug the sidebar field works around. -->
      <ProgressViewer
        v-else-if="entry.key === 'completion'"
        :model-value="resource.completedProject || 0"
        type="line"
        :size="['56px', 4]"
        :show-info="false"
        stroke-color="var(--primary)"
        trail-color="var(--detail-tag-neutral-bg)"
        class="!m-0 flex"
      />
      <FlotoDot v-else-if="entry.color" :size="8" :bg="entry.color" />
    </template>
  </DetailMetaRow>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { usePriorityComputed } from '@/state/priority/helpers'
import { useProjectTypeComputed } from '@/state/project-type/helpers'
import datetime from '@/filters/datetime'
import projectStatus from '@/modules/project/helpers/status'
import DetailMetaRow from '@/components/detail-card/detail-meta-row.vue'
import ProgressViewer from '@/components/numeric-slider/progress-viewver.vue'

defineOptions({ name: 'ProjectPrimaryRowV2' })

const { t, tc } = useI18n()
const { priorities } = usePriorityComputed()
const { projectTypeOptions } = useProjectTypeComputed()

const props = defineProps({
  resource: { type: Object, required: true },
  /** Form fields present on the project form (portal: those the requester may see). */
  availableFields: { type: Array, default: () => [] },
})

// Same colour source the sidebar's status dot reads, so the two can't drift.
const STATUS = Object.fromEntries(projectStatus().map((s) => [s.key, s]))

const isAvailable = (key) => props.availableFields.indexOf(key) >= 0

const currentPriority = computed(
  () => (priorities.value || []).find((p) => p.id === props.resource.priorityId) || {}
)
const projectTypeName = computed(
  () =>
    ((projectTypeOptions.value || []).find((o) => o.id === props.resource.projectTypeId) || {}).name
)

// Legacy primary row order: status, priority, type, owner, then the counters.
const metaEntries = computed(() => {
  const r = props.resource
  const status = STATUS[r.projectStatus] || {}
  const entries = [
    { key: 'status', label: tc('status'), value: status.text || '---', color: status.color },
  ]
  if (isAvailable('priorityId')) {
    entries.push({
      key: 'priority',
      label: tc('priority'),
      value: currentPriority.value.name || '---',
      color: currentPriority.value.color,
    })
  }
  if (isAvailable('projectTypeId')) {
    entries.push({
      key: 'projectType',
      label: tc('project_type'),
      value: projectTypeName.value || tc('none'),
    })
  }
  if (isAvailable('technicianId')) {
    entries.push({
      key: 'owner',
      label: tc('project_owner'),
      value: r.technicianId ? '' : t('unassigned'),
    })
  }
  entries.push(
    { key: 'milestones', label: tc('milestone', 2), value: String(r.completedMilestone || 0) },
    { key: 'tasks', label: tc('task', 2), value: String(r.completedTask || 0) },
    { key: 'completion', label: tc('completion', 2), value: `${r.completedProject || 0}%` }
  )
  // End date is a form field, so the requester-access list applies to it too.
  if (isAvailable('endDate')) {
    entries.push({
      key: 'endDate',
      label: t('project_end_date'),
      value: r.endDate ? datetime(r.endDate, undefined, false) : '---',
    })
  }
  return entries
})
</script>
