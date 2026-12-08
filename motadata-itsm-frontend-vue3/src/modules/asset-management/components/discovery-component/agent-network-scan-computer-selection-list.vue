<template>
  <FlotoCrudContainer
    ref="list"
    as-table
    :scrollable="scrollable"
    :fetch-fn="fetchTicketFn"
    :columns="tableColumns"
    :selectable="selectable"
    :default-selected-item-ids="defaultSelectedItemIds"
    :per-page="1000"
    v-bind="$attrs"
    @selection-change="emit('selection-change', $event)"
  >
    <template v-slot:form>
      <span />
    </template>
    <template v-slot:hostName="{ item }">
      <td class="text-ellipsis">
        {{ item.hostName }}
      </td>
    </template>
    <template v-slot:dn="{ item }">
      <td class="text-ellipsis">
        {{ item.dn }}
      </td>
    </template>
    <template v-slot:actions="{ item, remove }">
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
            :message="
              t('confirm_delete_item', {
                item: `${tc('computer')}`,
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
import { ref } from 'vue'
import CloneDeep from 'lodash/cloneDeep'
import Uniq from 'lodash/uniq'
import { useI18n } from '@/composables/useI18n'
import { getAvailableComputersAgentNetworkScanApi } from '@/modules/asset-management/api/agent-network-scan-api'

defineOptions({ name: 'AgentNetworkScanComputerSelectionList' })

const { t, tc, __tc } = useI18n()

const props = defineProps({
  fetchFn: { type: Function, default: undefined },
  scrollable: { type: Boolean, default: false },
  selectable: { type: Boolean, default: false },
  formData: { type: Object, default: undefined },
  hoverableActions: { type: Boolean, default: false },
  defaultSelectedItemIds: {
    type: Array,
    default: undefined,
  },
  ids: {
    type: Array,
    default: undefined,
  },
})

const emit = defineEmits(['selection-change'])

const list = ref(null)
const actionSticked = ref([])
const currentSelectedSearch = ref(null)

const tableColumns = [
  { name: t('host_name'), key: 'hostName' },
  { name: `${__tc('ou')}`, key: 'dn' },
]

const fetchTicketFn = (limit, offset) => {
  let filters = {}
  if (props.ids) {
    filters.hostName = props.ids
  }
  if (props.fetchFn) {
    return props.fetchFn(filters, {}, limit, offset)
  } else {
    return getAvailableComputersAgentNetworkScanApi(filters, props.formData)
  }
}

const refresh = () => {
  list.value?.refresh()
}

const stickActionFor = (item) => {
  actionSticked.value = Uniq([...actionSticked.value, item.id])
}

const unStickActionFor = (item) => {
  actionSticked.value = actionSticked.value.filter((id) => id !== item.id)
}

defineExpose({ refresh })
</script>
