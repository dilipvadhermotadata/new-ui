<template>
  <FlotoCrudContainer
    ref="list"
    as-table
    :scrollable="scrollable"
    :fetch-fn="fetchTicketFn"
    :delete-fn="deleteComputerFn"
    :columns="tableColumns"
    :selectable="selectable"
    v-bind="attrs"
    @selection-change="emit('selection-change', $event)"
  >
    <template #form>
      <span />
    </template>
    <template #computerIds="{ item }">
      <td class="text-ellipsis">
        {{ (item.computerIds || []).length }}
      </td>
    </template>
    <template #communicationType="{ item }">
      <td class="text-ellipsis">
        {{ item.communicationType ? tc(item.communicationType) : '---' }}
      </td>
    </template>
    <template #host="{ item }">
      <td class="text-ellipsis">
        {{ item.host || '---' }}
      </td>
    </template>
    <template #port="{ item }">
      <td class="text-ellipsis">
        {{ item.port || '---' }}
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
                item: `${tc('remote_office')}`,
              })
            "
            @confirm="remove"
          />
        </slot>
      </td>
    </template>
    <template v-slot="slotData">
      <slot v-bind="slotData"></slot>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed, useAttrs } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Uniq from 'lodash/uniq'
import { getRemoteOfficesApi } from '@modules/patch-management/api/remote-office-api'
import Constants from '@constants'

defineOptions({ name: 'RemoteOfficeSelectionList' })

const props = defineProps({
  fetchFn: { type: Function, default: undefined },
  hasActions: { type: Boolean, default: false },
  scrollable: { type: Boolean, default: false },
  selectable: { type: Boolean, default: false },
  hiddenColumns: { type: Array, default: () => ['testStatus', 'downloadStatus'] },
  hoverableActions: { type: Boolean, default: false },
  excludedIds: { type: Array, default: undefined },
  ids: { type: Array, default: undefined },
  bulkDeleteFn: { type: Function, default: undefined },
  deleteFn: { type: Function, default: undefined },
  type: { type: String, default: undefined },
})

const emit = defineEmits(['selection-change'])
const attrs = useAttrs()
const { t, tc } = useI18n()

const moduleName = Constants.PATCH
const actionSticked = ref([])
const currentSelectedSearch = ref(null)
const list = ref(null)

const tableColumns = computed(() => [
  { name: `${t('name')}`, key: 'name' },
  { name: `${tc('communication_type')}`, key: 'communicationType' },
  { name: `${tc('distribution_server_ip')}`, key: 'host' },
  { name: `${t('port')}`, key: 'port' },
  { name: `${tc('managed_endpoint')}`, key: 'computerIds' },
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

function deleteComputerFn(item) {
  if (props.deleteFn) {
    return props.deleteFn(item)
  } else {
    return Promise.resolve({})
  }
}

function fetchTicketFn(limit, offset) {
  let filters = {}
  if (props.excludedIds) {
    filters.excludedIds = props.excludedIds
  }
  if (props.ids) {
    filters.ids = props.ids
  }
  if (props.fetchFn) {
    return props.fetchFn(filters, limit, offset)
  } else {
    return getRemoteOfficesApi(filters, limit, offset)
  }
}

function refresh() {
  list.value && list.value.refresh && list.value.refresh()
}

function stickActionFor(item) {
  actionSticked.value = Uniq([...actionSticked.value, item.id])
}

function unStickActionFor(item) {
  actionSticked.value = actionSticked.value.filter((id) => id !== item.id)
}

defineExpose({ refresh })
</script>
