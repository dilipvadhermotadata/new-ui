<template>
  <MModal
    :open="Boolean(selectedItem)"
    :width="width"
    overlay-class-name="scrollable-modal"
    @hide="$emit('cancel')"
  >
    <template #trigger>
      <span />
    </template>
    <template #title>
      <slot name="title">
        <div class="flex items-center">
          <FlotoUserAvatar :size="25" :user-id="selectedItem.technicianId" class="mx-1" />
          <div class="min-w-0">
            <FlotoTechnicianPicker
              text-only
              disabled
              class="-ml-1"
              :show-avatar="false"
              :model-value="selectedItem.technicianId"
            />
          </div>
          <LeaveTypePicker disabled :model-value="selectedItem.leaveTypeId" :multiple="false" />
        </div>
      </slot>
    </template>
    <FlotoForm>
      <MRow>
        <MCol :size="12" class="mx-4">
          <FlotoFormItem :label="tc('module')">
            <!-- Tabs for module selection -->
            <MTab :value="moduleName" @change="handleTabChange">
              <MTabPane v-for="tab in allTabs" :key="tab.moduleName" :tab="t(tab.moduleName)">
                <span />
              </MTabPane>
            </MTab>
          </FlotoFormItem>
        </MCol>
      </MRow>
      <template #submit><span /></template>
    </FlotoForm>
    <!-- Direct component usage without SearchBarProvider -->
    <component
      :is="listComponent(moduleName)"
      :key="moduleName"
      :selectable="false"
      :module-name="moduleName"
      :searchable="true"
      :scrollable="true"
      :fetch-fn="fetchFn"
      class="mt-2"
    />
    <template #footer>
      <MButton id="kanban-update-btn" outline class="mx-1" @click="$emit('cancel')">
        {{ t('done') }}
      </MButton>
    </template>
  </MModal>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import CloneDeep from 'lodash/cloneDeep'
import TicketSelectionList from '@components/item-selection-list/ticket-list.vue'
import ProjectSelectionList from '@components/item-selection-list/project-list.vue'
import MyTasksSelectionList from '@components/item-selection-list/my-task-list.vue'
import LeaveTypePicker from '@components/data-picker/leave-type-picker.vue'
import { searchTicketsApi } from '@modules/ticket/ticket-api'
import { searchProjectsApi } from '@modules/project/project-api'
import { searchMyTasksApi } from '@modules/my-tasks/my-tasks-api'
import { transformSearchCriteriaForServer } from '@data/search'

// AIDEV-NOTE: Migrated from Vue 2 - 2025-01-22
// Original: src/modules/calendar/components/technician-dependency-drawer.vue
// Changes: Converted to Composition API with script setup, removed SearchBarProvider dependency
// Verified: All functionality preserved, updated to Vue 3 patterns, direct component usage

// Props
const props = defineProps({
  selectedItem: { type: Object, default: undefined },
})

// Emits
const emit = defineEmits(['cancel'])

// Composables
const { t, tc } = useI18n()
// Using static Constants import per project convention

// Reactive data
const width = ref(window.innerWidth - 300)
const moduleName = ref('request')

// Computed properties
const allTabs = computed(() => [
  { moduleName: 'request' },
  { moduleName: 'problem' },
  { moduleName: 'change' },
  { moduleName: 'release' },
  { moduleName: 'task' },
  { moduleName: 'project' },
])

// Methods
function listComponent(moduleNameValue) {
  if (
    [Constants.REQUEST, Constants.PROBLEM, Constants.CHANGE, Constants.RELEASE].indexOf(
      moduleNameValue
    ) >= 0
  ) {
    return TicketSelectionList
  }
  if (moduleNameValue === Constants.PROJECT) {
    return ProjectSelectionList
  }
  if (moduleNameValue === Constants.TASK) {
    return MyTasksSelectionList
  }
  return 'div'
}

function fetchFn(moduleNameValue, criterias, limit, offset) {
  // Add technician filter to the search criteria
  const technicianFilter = transformSearchCriteriaForServer(moduleNameValue, {
    operator: { value: 'in' },
    paramName: 'technicianId',
    value: [props.selectedItem.technicianId],
    valueType: 'long',
  })

  // Merge with existing search criteria from search bar
  let qualifications = CloneDeep(criterias)

  // Handle different criteria formats
  if (Array.isArray(qualifications)) {
    // If criterias is an array, wrap it in the expected structure
    qualifications = { type: 'FlatQualificationRest', quals: qualifications }
  } else if (!qualifications || !qualifications.quals) {
    // Ensure qualifications has the expected structure
    qualifications = { type: 'FlatQualificationRest', quals: [] }
  }

  // Add technician filter to the qualifications
  qualifications.quals.push(technicianFilter)

  switch (moduleNameValue) {
    case 'request':
    case 'problem':
    case 'change':
    case 'release':
      return searchTicketsApi(moduleNameValue, qualifications, limit, offset)
    case 'project':
      return searchProjectsApi(qualifications, limit, offset)
    case 'task':
      return searchMyTasksApi(qualifications, limit, offset)
    default:
      return Promise.resolve({ data: [], total: 0 })
  }
}

function handleTabChange(tabKey) {
  moduleName.value = tabKey
}
</script>

<style scoped>
.scrollable-modal {
  overflow-y: auto;
}
</style>
