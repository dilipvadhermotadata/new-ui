<template>
  <MRow :gutter="8" type="flex" align="middle">
    <MCol class="flex-1 min-w-0">
      <!-- No Save yet: it would write to the shared task saved searches (shown on My Tasks),
           and planning has no selector to load them back. -->
      <FlotoSearchBar
        ref="searchBarRef"
        :module-name="Constants.TASK"
        :persist-criteria="true"
        :persist-key="searchKey"
        :allow-save-search="false"
        :default-value="quickFilterCriteria"
        :exclude-search-params="excludeSearchParams"
        :addition-search-params="additionSearchParams"
        @change="handleQualificationChange"
      />
    </MCol>
    <MCol class="flex-none!">
      <FieldFilterDropdown
        id="planning-task-filter"
        :options="filterOptions"
        :model-value="selectedFilterKey"
        placement="bottomRight"
        @change="handleFilterChange"
      />
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue'
import IsEqual from 'lodash/isEqual'
import { useI18n } from '@/composables/useI18n'
import { useLicenseComputed } from '@/state/license/helpers'
import { useFormMethods } from '@/state/form/helpers'
import { useTaskComputed, useTaskMethods } from '@/state/task/helpers'
import Constants from '@/constants'
import { generateId } from '@utils/id'
import { getOperatorMaps } from '@data/form'
import { dropdownTypeMap } from '@/data/qualification'
import { transformSearchCriteria } from '@/data/search'
import FieldFilterDropdown from '@/components/sidebar-v2/field-filter-dropdown.vue'
import {
  normalizeTaskFilterQualification,
  buildQuickFilterQualification,
  useKeptPlanningSearch,
} from './task-filter-qualification'

defineOptions({ name: 'PlanningTaskSearch' })

// Emits the request-ready qualification (undefined when cleared).
const emit = defineEmits(['change'])

const { t, tc } = useI18n()
const { hasProjectRequesterLicense } = useLicenseComputed()
const { fetchTaskForm } = useFormMethods()
const { taskTypeOptions } = useTaskComputed()
const { fetchTaskType } = useTaskMethods()

// The page already starts its task list from the kept search, so it is not re-emitted here.
const { searchKey, search: keptSearch } = useKeptPlanningSearch()

// Raw quals as last emitted (before notifyBeforeHours scaling); the quick filter label reads them.
const appliedQuals = ref(keptSearch?.quals ?? [])

// FlotoSearchBar emits an already-built qualification, not raw criteria — do not transform again.
const handleQualificationChange = (qual) => {
  appliedQuals.value = (qual || {}).quals || []
  emit('change', normalizeTaskFilterQualification(qual))
}

const milestoneId = computed(
  () => (taskTypeOptions.value.find((type) => type.systemName === 'Milestone') || {}).id
)

const filterOptions = [
  { text: tc('all'), key: 'all' },
  { text: t('task_only'), key: 'task' },
  { text: t('milestone_only'), key: 'milestone' },
  { text: tc('unassigned'), key: 'unassigned' },
  { text: tc('overdue'), key: 'overdue' },
]

// Derived from the bar, so removing the chip (or adding the same criterion by hand) keeps the
// active state truthful. `all` is the shared dropdown's unfiltered key.
const comparableQual = (q) => [q.leftOperand, q.operator, q.rightOperand]
const selectedFilterKey = computed(() => {
  const applied = filterOptions.find((option) => {
    const quickQual = buildQuickFilterQualification(option.key, milestoneId.value)
    return (
      quickQual &&
      appliedQuals.value.some((q) => IsEqual(comparableQual(q), comparableQual(quickQual)))
    )
  })
  return (applied || filterOptions[0]).key
})

// Mirrors FlotoSearchSelector: the option's qualification becomes search-bar criteria, replacing
// what is there. resetSearch reads defaultValue, so wait for the prop to reach the bar.
const searchBarRef = ref(null)
const quickFilterCriteria = ref([])
const handleFilterChange = (option) => {
  const quickQual = buildQuickFilterQualification(option?.key, milestoneId.value)
  quickFilterCriteria.value = quickQual ? transformSearchCriteria(Constants.TASK, quickQual) : []
  nextTick(() => searchBarRef.value?.resetSearch())
}

const excludeSearchParams = computed(() =>
  hasProjectRequesterLicense.value ? ['technicianId', 'groupId', 'createdById'] : []
)

// TFE_001's filters beyond the My Tasks set. Defined here rather than in the shared `task`
// catalogue so no other task search (My Tasks list/Kanban, Calendar drawer) offers them.
const planningParams = () => [
  {
    key: generateId(),
    name: tc('completion'),
    paramName: 'completion',
    inputType: 'number',
    valueType: 'double',
    allowDecimal: true,
    exclusive: true,
    operators: [...getOperatorMaps().number],
    allowedModules: [Constants.TASK],
  },
  {
    key: generateId(),
    name: tc('duration_days'),
    paramName: 'duration',
    inputType: 'number',
    valueType: 'double',
    allowDecimal: true,
    exclusive: true,
    operators: [...getOperatorMaps().number],
    allowedModules: [Constants.TASK],
  },
  {
    // Labelled in hours; normalizeTaskFilterQualification scales the value to ms.
    key: generateId(),
    name: tc('notify_before_hours'),
    paramName: 'notifyBeforeHours',
    inputType: 'number',
    valueType: 'long',
    exclusive: true,
    operators: [...getOperatorMaps().number],
    allowedModules: [Constants.TASK],
  },
]

// Under the requester license, Assignee / User Group / Created By swap to requester-picker
// versions, as on My Tasks.
const licensedParams = () => [
  {
    key: generateId(),
    name: `${tc('assignee')}`,
    paramName: 'technicianId',
    inputType: 'requester',
    valueType: 'long',
    vuexOptionKey: 'requesterOptions',
    // requesterOptions only gains Unassigned after its first fetch, so the Unassigned quick
    // filter's chip would render unlabelled; carry the option from the start.
    options: [...dropdownTypeMap.assignee().options, { key: 0, id: 0, text: tc('unassigned') }],
    exclusive: true,
    operators: [...getOperatorMaps().listWithEqual],
    allowedModules: [Constants.TASK],
  },
  {
    key: generateId(),
    name: `${t('user_group')}`,
    paramName: 'groupId',
    inputType: 'dropdown',
    valueType: 'long',
    vuexOptionKey: 'userGroupsOptions',
    exclusive: true,
    searchableDropdown: true,
    operators: [...getOperatorMaps().list],
    allowedModules: [Constants.TASK],
  },
  {
    key: generateId(),
    name: `${tc('created_by')}`,
    paramName: 'createdById',
    inputType: 'requester',
    valueType: 'long',
    vuexOptionKey: 'requesterOptions',
    exclusive: true,
    operators: [...getOperatorMaps().list],
    allowedModules: [Constants.TASK],
  },
]

const additionSearchParams = computed(() => [
  ...planningParams(),
  ...(hasProjectRequesterLicense.value ? licensedParams() : []),
])

// The project module never loads the task form, so without this the search bar would offer
// no task custom-field params.
fetchTaskForm()
// Task Only / Milestone Only need the milestone task-type id.
fetchTaskType()
</script>
