<template>
  <FlotoCrudContainer
    ref="listRef"
    as-table
    :scrollable="searchable || scrollable"
    :module-name="moduleName"
    :immediate="!searchable"
    :fetch-fn="fetchTicketFn"
    :columns="tableColumns"
    :selectable="selectable"
    v-bind="$attrs"
    :use-padding="false"
    @selection-change="$emit('selection-change', $event)"
  >
    <template v-if="searchable" v-slot:add-controls="{ refreshList }">
      <MRow class="items-center">
        <MCol>
          <h5 class="font-normal inline-block mb-0">
            {{ tc(moduleName, 2) }}
          </h5>
          <FlotoSearchSelector
            :value="currentSelectedSearch"
            exclude-archived-spam-qual
            :allow-pin="false"
            :persist-search="false"
            :module-name="moduleName"
            @change="currentSelectedSearch = $event"
          />
        </MCol>
      </MRow>
      <MRow class="my-4">
        <MCol
          :class="{
            invisible: ((currentSelectedSearch || {}).systemName || '').indexOf('archive') >= 0,
          }"
        >
          <FlotoSearchBar
            :value="searchCriteria"
            :default-value="currentSelectedSearch ? currentSelectedSearch.qualifications : []"
            :should-notify-on-default-change="true"
            :allow-save-search="false"
            :persist-criteria="false"
            :module-name="moduleName"
            @change="applyCriteria($event, refreshList)"
          />
        </MCol>
      </MRow>
    </template>
    <template v-slot:form>
      <span />
    </template>
    <template v-slot:subject="{ item }">
      <td>
        <ResourceListTitle
          :name="item.name"
          :subject="item.displayName"
          :user-id="item.createdBy"
          :created-at="item.createdAt"
          open-in-new-tab
          :link="
            !item.archived
              ? getModuleRoute('project', 'view', {
                  params: { id: item.id },
                })
              : undefined
          "
          :mark-resource-archived="item.archived"
          v-bind="$attrs"
        />
      </td>
    </template>
    <template v-slot:projectStatus="{ item }">
      <td>
        <ProjectStatusPicker disabled :model-value="item.projectStatus" :placeholder="'---'" />
      </td>
    </template>
    <template v-slot:startDate="{ item }">
      <td class="text-ellipsis">
        <span v-if="item.startDate">
          {{ datetime(item.startDate) }}
        </span>
        <span v-else>
          {{ '---' }}
        </span>
      </td>
    </template>
    <template v-slot:endDate="{ item }">
      <td class="text-ellipsis">
        <span v-if="item.endDate">
          {{ datetime(item.endDate) }}
        </span>
        <span v-else>
          {{ '---' }}
        </span>
      </td>
    </template>
    <template v-slot:priorityId="{ item }">
      <td class="text-ellipsis">
        <FlotoPriorityPicker :model-value="item.priorityId" placeholder="---" disabled />
      </td>
    </template>
    <template v-slot:projectTypeId="{ item }">
      <td>
        <FlotoProjectTypePicker
          disabled
          :placeholder="'---'"
          :model-value="item.projectTypeId"
          :additional-options="additionalOptions"
        />
      </td>
    </template>
    <template v-slot:actions="{ item }">
      <td
        :class="{
          'sticky-action': actionSticked.includes(item.id),
          'hover-action-container': hoverableActions,
        }"
      >
        <slot
          name="action"
          :item="item"
          :stick-action="() => stickActionFor(item)"
          :unstick-action="() => unStickActionFor(item)"
        />
      </td>
    </template>
    <template v-slot="slotData">
      <slot v-bind="slotData"></slot>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import cloneDeep from 'lodash/cloneDeep'
import uniq from 'lodash/uniq'
import { transformSearchCriteriasForServer, transformSearchCriteriaForServer } from '@/data/search'
import { searchProjectsApi } from '@/modules/project/project-api'
import ResourceListTitle from '@/components/resource/resource-list-title.vue'
import ProjectStatusPicker from '@/components/data-picker/project-status-picker.vue'
import { useModulesStore } from '@/state/modulesStore'
import datetime from '@/filters/datetime'
import { useItemSelectionList } from '@/composables/useItemSelectionList'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'ProjectSelectionList', inheritAttrs: false })

const props = defineProps({
  moduleName: {
    type: String,
    default: 'project',
  },
  fetchFn: {
    type: Function,
    default: undefined,
  },
  hasActions: {
    type: Boolean,
    default: false,
  },
  searchable: {
    type: Boolean,
    default: false,
  },
  scrollable: {
    type: Boolean,
    default: false,
  },
  selectable: {
    type: Boolean,
    default: false,
  },
  hiddenColumns: {
    type: Array,
    default: () => [],
  },
  excludeItemsById: {
    type: Array,
    default: () => [],
  },
  hoverableActions: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['selection-change'])

const listRef = ref(null)
const searchCriteria = ref(transformSearchCriteriasForServer(props.moduleName, []))
const actionSticked = ref([])
const currentSelectedSearch = ref(null)

const { t, tc } = useI18n()
const { getModuleRoute } = useModulesStore()
const { initModule } = useItemSelectionList()

const tableColumns = computed(() => [
  {
    name: `${tc('name')}`,
    key: 'subject',
    widthClass: 'xl:w-6/12 lg:w-5/12 md:w-4/12',
  },
  {
    name: `${t('project_status')}`,
    key: 'projectStatus',
    width: '160px',
  },
  {
    name: `${tc('start_date')}`,
    key: 'startDate',
  },
  { name: `${tc('end_date')}`, key: 'endDate' },
  { name: `${tc('priority')}`, key: 'priorityId' },
  { name: `${tc('project_type')}`, key: 'projectTypeId' },
  ...(props.hasActions
    ? [
        {
          name: tc('action', 2),
          key: 'actions',
          width: '80px',
        },
      ]
    : []),
])

const additionalOptions = computed(() => [
  {
    key: 0,
    id: 0,
    value: 0,
    label: tc('none'),
    text: tc('none'),
    archived: false,
  },
])

const applyCriteria = (criteria, refreshList) => {
  searchCriteria.value = criteria
  refreshList()
}

const fetchTicketFn = async (limit, offset) => {
  const criterias = cloneDeep(searchCriteria.value)
  if (props.excludeItemsById.length) {
    const q = transformSearchCriteriaForServer(props.moduleName, {
      operator: { value: 'not_in' },
      paramName: 'id',
      value: props.excludeItemsById,
      valueType: 'long',
    })
    criterias.quals.push(q)
  }
  if (props.fetchFn) {
    return props.fetchFn(props.moduleName, criterias, limit, offset)
  }
  return searchProjectsApi(criterias, limit, offset)
}

const refresh = () => {
  listRef.value?.refresh()
}

defineExpose({ refresh })

const stickActionFor = (item) => {
  actionSticked.value = uniq([...actionSticked.value, item.id])
}

const unStickActionFor = (item) => {
  actionSticked.value = actionSticked.value.filter((id) => id !== item.id)
}

onMounted(() => {
  initModule(props.moduleName)
})
</script>
