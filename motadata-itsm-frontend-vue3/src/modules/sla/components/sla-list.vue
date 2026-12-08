<template>
  <FlotoCrudContainer
    ref="listRef"
    as-table
    :scrollable="scrollable"
    :fetch-fn="slaFetchFn"
    :columns="tableColumns"
    :selectable="selectable"
    :max-allowed-selection="maxAllowedSelection"
    v-bind="$attrs"
    :show-no-data="true"
    @selection-change="emit('selection-change', $event)"
  >
    <template v-slot:form>
      <span />
    </template>
    <template v-if="searchable" v-slot:add-controls="{ refreshList }">
      <MRow :gutter="0" class="my-2">
        <MCol :size="6">
          <MInput
            id="search-box"
            v-model="searchTerm"
            class="search-box"
            :placeholder="t('search')"
            @enterKey="refreshList"
          >
            <template v-slot:prefix>
              <MIcon name="search" />
            </template>
          </MInput>
        </MCol>
      </MRow>
    </template>
    <template v-slot:name="{ item }">
      <td class="resource-link">
        <FlotoLink
          :to="
            getModuleRoute('sla', 'edit', {
              params: {
                id: item.id,
                moduleName: item.moduleName,
              },
            })
          "
        >
          {{ item.name }}
        </FlotoLink>
      </td>
    </template>
    <template v-slot:moduleName="{ item }">
      <td class="text-ellipsis">
        {{ item.moduleName ? tc(item.moduleName) : '---' }}
      </td>
    </template>
    <template v-slot:slaType="{ item }">
      <td class="text-ellipsis">
        {{ item.slaType ? t(`slaModule.${item.slaType}`) : '---' }}
      </td>
    </template>
    <template v-slot:actions="{ item }">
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
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import Uniq from 'lodash/uniq'
import { getSlasApi } from '@modules/sla/sla-api'

defineOptions({ name: 'SLASelectionList' })

const { t, tc } = useI18n()
const { getModuleRoute } = useModules()

const props = defineProps({
  fetchFn: { type: Function, default: undefined },
  hasActions: { type: Boolean, default: false },
  searchable: { type: Boolean, default: false },
  scrollable: { type: Boolean, default: true },
  selectable: { type: Boolean, default: false },
  excludeItemsById: {
    type: Array,
    default() {
      return []
    },
  },
  maxAllowedSelection: { type: Number, default: undefined },
  hoverableActions: { type: Boolean, default: false },
  moduleName: { type: String, default: undefined },
})

const emit = defineEmits(['selection-change'])

const listRef = ref(null)
const actionSticked = ref([])
const searchTerm = ref('')

const tableColumns = computed(() => [
  { name: `${t('name')}`, key: 'name' },
  { name: `${t('type')}`, key: 'slaType', width: '100px' },
  {
    name: `${t('module')}`,
    key: 'moduleName',
    width: '150px',
  },
  ...(props.hasActions
    ? [
        {
          name: `${tc('action', 2)}`,
          key: 'actions',
          width: '80px',
        },
      ]
    : []),
])

function slaFetchFn(limit, offset) {
  if (props.fetchFn) {
    return props.fetchFn(
      {
        moduleName: props.moduleName,
        name: searchTerm.value,
        parentId: props.parentResourceId,
        ...(props.excludeItemsById.length ? { excludeItemsById: props.excludeItemsById } : {}),
      },
      limit,
      offset
    )
  } else {
    return getSlasApi(
      {
        moduleName: props.moduleName,
        name: searchTerm.value,
        parentId: props.parentResourceId,
        ...(props.excludeItemsById.length ? { excludeItemsById: props.excludeItemsById } : {}),
      },
      limit,
      offset
    )
  }
}

function refresh() {
  listRef.value.refresh()
}

function stickActionFor(item) {
  actionSticked.value = Uniq([...actionSticked.value, item.id])
}

function unStickActionFor(item) {
  actionSticked.value = actionSticked.value.filter((id) => id !== item.id)
}

defineExpose({ refresh })
</script>
