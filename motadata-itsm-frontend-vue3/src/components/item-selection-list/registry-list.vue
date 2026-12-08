<template>
  <FlotoCrudContainer
    ref="list"
    as-table
    :scrollable="scrollable"
    :fetch-fn="getRegistryTemplate"
    :delete-fn="deleteRegistryTemplate"
    :columns="tableColumns"
    :selectable="selectable"
    v-bind="attrs"
    @selection-change="emit('selection-change', $event)"
  >
    <template v-if="searchable" #add-controls="{ create, refreshList }">
      <MRow class="mb-4" :gutter="0">
        <MCol :size="6">
          <MInput
            v-model="searchTerm"
            class="search-box"
            :placeholder="tc('search')"
            @input="refreshList"
          >
            <template #prefix>
              <MIcon name="search" />
            </template>
          </MInput>
        </MCol>
      </MRow>
    </template>
    <template v-if="allowBulkAction" #bulk-actions="slotData">
      <BulkActions v-bind="{ ...attrs, ...slotData }" :module-name="moduleName" :mode="mode" />
    </template>
    <template #form>
      <span />
    </template>
    <template #no-data>
      <slot name="no-data">
        <DetailEmptyState
          icon="registry"
          :title="t('no_registries_found')"
          :subtitle="
            searchTerm ? t('no_search_results_subtitle') : t('no_registries_found_subtitle')
          "
        />
      </slot>
    </template>
    <template #name="{ item }">
      <td class="text-ellipsis">
        <!-- TODO: Link to registry template edit page -->
        <!-- <FlotoLink
          :to="
            modulesStore.getModuleRoute('registry-template', 'edit', {
              params: { id: item?.id },
              query: {
                disabled: true,
              },
            })
          "
          target="_blank"
        > -->
        {{ item.name || '---' }}
        <!-- </FlotoLink> -->
      </td>
    </template>
    <template #description="{ item }">
      <td class="text-ellipsis">
        {{ item.description || '---' }}
      </td>
    </template>
    <template #actions="{ item, remove }">
      <td
        :class="{
          'sticky-action': actionSticked.indexOf(item.id) >= 0,
          'hover-action-container': hoverableActions,
        }"
      >
        <slot
          name="action"
          :item="item"
          :stick-action="() => stickActionFor(item)"
          :unstick-action="() => unStickActionFor(item)"
        >
          <FlotoDeleteBtn
            only-icon
            size="lg"
            :message="
              t('confirm_delete_item', {
                item: `${tc('registry')}`,
              })
            "
            @confirm="remove"
          />
        </slot>
      </td>
    </template>
    <template #default="slotData">
      <slot v-bind="slotData"></slot>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed, useAttrs } from 'vue'
import { useI18n } from '@/composables/useI18n'
import DetailEmptyState from '@/components/detail-empty-state/detail-empty-state.vue'
import { useModulesStore } from '@/state/modulesStore'
import {
  registryTemplateSearchByApi,
  deleteRegistryTemplateApi,
} from '@/modules/registry-template/registry-template-api'
import Uniq from 'lodash/uniq'
import BulkActions from '@/modules/patch/components/bulk-actions.vue'
import Constants from '@constants'

defineOptions({ name: 'RegistrySelectionList' })

// Props
const props = defineProps({
  deleteFn: { type: Function, default: undefined },
  fetchFn: { type: Function, default: undefined },
  hoverableActions: { type: Boolean, default: false },
  hasActions: { type: Boolean, default: false },
  searchable: { type: Boolean, default: false },
  scrollable: { type: Boolean, default: false },
  selectable: { type: Boolean, default: false },
  excludedIds: {
    type: Array,
    default: undefined,
  },
  ids: {
    type: Array,
    default: undefined,
  },
  allowBulkAction: { type: Boolean, default: false },
  mode: { type: String, default: undefined },
})

// Emits
const emit = defineEmits(['selection-change'])

// Composables
const { t, tc } = useI18n()
const modulesStore = useModulesStore()
const attrs = useAttrs()

// Refs
const list = ref(null)
const searchTerm = ref('')
const actionSticked = ref([])

// Constants
const moduleName = Constants.REGISTRY

// Computed
const tableColumns = computed(() => [
  {
    name: `${t('name')}`,
    key: 'name',
  },
  {
    name: `${t('description')}`,
    key: 'description',
  },
  ...(props.hasActions
    ? [
        {
          name: `${tc('action', 2)}`,
          key: 'actions',
          width: '120px',
        },
      ]
    : []),
])

// Methods
const refresh = () => {
  list.value && list.value.refresh()
}

const getRegistryTemplate = (limit, offset) => {
  let filters = {}
  if (props.excludedIds) {
    filters.excludedIds = props.excludedIds
  }
  if (props.ids) {
    filters.ids = props.ids
  }
  return registryTemplateSearchByApi({ ...filters, name: searchTerm.value }, limit, offset)
}

const deleteRegistryTemplate = (item) => {
  if (props.deleteFn) {
    return props.deleteFn(item)
  }
  return deleteRegistryTemplateApi(item.id)
}

const stickActionFor = (item) => {
  actionSticked.value = Uniq([...actionSticked.value, item.id])
}

const unStickActionFor = (item) => {
  actionSticked.value = actionSticked.value.filter((id) => id !== item.id)
}

// Expose methods for parent components
defineExpose({ refresh })
</script>
