<template>
  <ResizableTable
    style="line-height: undet"
    sticky-headers
    :use-scroll="false"
    :min-height="0"
    @resize-done="columnWidths = $event"
  >
    <table class="w-full item-list-table">
      <thead>
        <tr>
          <td
            v-for="(column, index) in columns"
            :key="column.key"
            class="sticky"
            :class="column.class"
            :style="columnStyle(column, index)"
            :data-initial-width="column.width"
            :align="column.align"
          >
            <div class="flex items-center">
              <span class="min-w-0 flex-1 text-ellipsis">
                {{ column.name }}
              </span>
            </div>
          </td>
        </tr>
      </thead>
      <tbody v-if="items.length">
        <tr v-for="item in items" :key="item.id">
          <td class="text-ellipsis">
            {{ getItemValue('name', item) || '--' }}
          </td>
          <td class="text-ellipsis">
            <template
              v-if="
                ((item.inclusionQualifications || {}).groups || []).length ||
                ((item.exlusionQualifications || {}).groups || []).length
              "
              >{{ tc('yes') }}</template
            >
            <template v-else>{{ tc('no') }}</template>
          </td>
          <td>
            <FlotoDeleteBtn
              only-icon
              class="mr-3"
              size="lg"
              :message="
                t('confirm_delete_item', {
                  item: `${tc('remote_office')}`,
                })
              "
              @confirm="() => emit('remove', item)"
            />
            <RemoteOfficeQaulificationDrawer
              :qualification-options="supportData"
              :model-value="item"
              @update:model-value="($event) => emit('change', { ...item, ...$event })"
            />
          </td>
        </tr>
      </tbody>
    </table>
  </ResizableTable>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Pick from 'lodash/pick'
import { getSupportDataApi } from '@modules/remote-deployment/remote-deployment-api'
import ResizableTable from '@components/table/resizable-table.vue'
import RemoteOfficeQaulificationDrawer from './remote-office-qualification-drawer.vue'

defineOptions({ name: 'SelectedDeploymentTargets' })

const props = defineProps({
  items: { type: Array, default: () => [] },
  remoteOffices: { type: Array, default: () => [] },
})

const emit = defineEmits(['change', 'remove', 'update:model-value'])
const { t, tc } = useI18n()

const supportData = ref([])
const columnWidths = ref([])

const columns = [
  {
    name: `${tc('remote_office')}`,
    key: 'remoteOfficeName',
  },
  {
    name: `${tc('filter_applied', 2)}`,
    key: 'filter',
    width: '200px',
  },
  {
    name: `${tc('action')}`,
    key: 'action',
    width: '200px',
  },
]

onMounted(() => {
  getSupportData()
})

function getSupportData() {
  getSupportDataApi().then((data) => {
    supportData.value = Object.freeze(data.qualifications)
  })
}

function getItemValue(key, item) {
  return (props.remoteOffices.find((r) => r.id === item.remoteOfficeId) || {})[key]
}

function columnStyle(column, index) {
  return {
    width: `${columnWidths.value[index]}px`,
    ...Pick(column, ['minWidth']),
  }
}
</script>
