<template>
  <FlotoCrudContainer
    ref="list"
    as-table
    :scrollable="false"
    :module-name="constants.KNOWLEDGE"
    :fetch-fn="kbFetchFn"
    :columns="tableColumns"
    :selectable="selectable"
    :max-allowed-selection="maxAllowedSelection"
    v-bind="$attrs"
    :use-padding="false"
    :no-height="false"
    @selection-change="$emit('selection-change', $event)"
  >
    <template v-if="searchable" v-slot:add-controls="{ refreshList }">
      <MRow class="items-center">
        <MCol class="flex items-center">
          <h5 class="font-normal inline-block mb-0">
            {{ tc('knowledge', 2) }}
          </h5>
          <div class="ml-2">
            <slot name="after-title"> </slot>
          </div>
        </MCol>
      </MRow>
      <MRow class="my-4">
        <MCol>
          <FlotoSearchBar
            v-model="searchCriteria"
            :allow-save-search="false"
            :persist-criteria="false"
            :module-name="constants.KNOWLEDGE"
            :allow-keywords="allowKeywords"
            @change="handleSearchChange"
          />
        </MCol>
      </MRow>
    </template>
    <template v-slot:form>
      <span />
    </template>
    <template v-slot:name="{ item }">
      <td>
        <ResourceListTitle
          :name="item.name"
          :subject="item.subject"
          :created-at="item.createdAt"
          open-in-new-tab
          :link="
            getModuleRoute(isPortalLogin ? 'support-portal' : constants.KNOWLEDGE, 'read', {
              params: { id: item.id },
            })
          "
          v-bind="$attrs"
        />
      </td>
    </template>
    <template v-slot:created_by="{ item }">
      <td>
        <FlotoTechnicianPicker :model-value="item.owner" disabled />
      </td>
    </template>
    <template v-slot:status="{ item }">
      <td>
        <FlotoDropdownPicker :model-value="item.status" disabled :options="statusOptions" />
      </td>
    </template>
    <template v-if="hiddenColumns.indexOf('thumbs') < 0" v-slot:thumbs="{ item }">
      <td>
        <FeedbackCount
          :positive-feedback="item.positiveFeedback"
          :negative-feedback="item.negativeFeedback"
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
import { ref, computed } from 'vue'
import cloneDeep from 'lodash/cloneDeep'
import uniq from 'lodash/uniq'
import { transformSearchCriteriasForServer, transformSearchCriteriaForServer } from '@data/search'
import { KnowledgeStatusOptions } from '@/utils/status'
import ResourceListTitle from '@/components/resource/resource-list-title.vue'
import FeedbackCount from '@/modules/knowledge/components/feedback-count.vue'
import { searchKnowledgeApi } from '@/modules/knowledge/knowledge-api'
import { buildRelationalQualificationStructure } from '../../data/qualification'
import { useAuthComputed } from '@/state/auth/helpers'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { useModulesStore } from '@/state/modulesStore'

defineOptions({
  name: 'KBSelectionList',
  inheritAttrs: false,
})

const { getModuleRoute } = useModulesStore()

// Props
const props = defineProps({
  fetchFn: { type: Function, default: undefined },
  hasActions: { type: Boolean, default: false },
  searchable: { type: Boolean, default: false },
  selectable: { type: Boolean, default: false },
  hiddenColumns: {
    type: Array,
    default: () => ['thumbs'],
  },
  excludeItemsById: {
    type: Array,
    default: () => [],
  },
  maxAllowedSelection: { type: Number, default: undefined },
  allowKeywords: { type: Boolean, default: true },
  hoverableActions: { type: Boolean, default: false },
})

// Emits
defineEmits(['selection-change'])

// Data
const list = ref(null)
const statusOptions = KnowledgeStatusOptions()
const searchCriteria = ref(transformSearchCriteriasForServer(constants.KNOWLEDGE, []))
const actionSticked = ref([])

// Computed
const { isPortalLogin } = useAuthComputed()
const { t, tc } = useI18n()

const tableColumns = computed(() => [
  {
    name: t('name'),
    key: 'name',
    minWidth: '200px',
  },
  {
    name: t('author'),
    key: 'created_by',
  },
  {
    name: t('status'),
    key: 'status',
    width: '100px',
  },
  ...(props.hiddenColumns.indexOf('thumbs') < 0
    ? [
        {
          name: '',
          key: 'thumbs',
          width: '150px',
          resizable: false,
        },
      ]
    : []),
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

// Methods
const kbFetchFn = (limit, offset) => {
  const criterias = cloneDeep(searchCriteria.value)
  if (props.excludeItemsById.length) {
    const q = transformSearchCriteriaForServer(constants.KNOWLEDGE, {
      operator: { value: 'not_in' },
      paramName: 'id',
      value: props.excludeItemsById,
      valueType: 'long',
    })
    criterias.quals.push(q)
  }
  criterias.quals.push(
    buildRelationalQualificationStructure('knowledge.kbStatus', 'equal', 'published', 'enum')
  )
  return props.fetchFn
    ? props.fetchFn(constants.KNOWLEDGE, criterias, limit, offset)
    : searchKnowledgeApi(undefined, criterias.quals || [], limit, offset)
}

const handleSearchChange = (newSearchCriteria) => {
  searchCriteria.value = newSearchCriteria
  list.value.refresh()
}

const refresh = () => {
  list.value.refresh()
}

defineExpose({ refresh })

const stickActionFor = (item) => {
  actionSticked.value = uniq([...actionSticked.value, item.id])
}

const unStickActionFor = (item) => {
  actionSticked.value = actionSticked.value.filter((id) => id !== item.id)
}
</script>
