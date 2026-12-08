<template>
  <PaginatedCrud
    ref="list"
    as-table
    :scrollable="false"
    immediate
    :fetch-fn="fetcRecordingFn"
    :delete-fn="deleteRecordingFn"
    :columns="tableColumns"
    :selectable="false"
    :show-no-data="true"
  >
    <template v-slot:add-controls>
      <MRow>
        <MCol :size="12" class="!flex justify-end">
          <MButton variant="default" class="mr-2 mb-2" @click="refresh">
            <MIcon name="sync"></MIcon> {{ tc('refresh') }}
          </MButton>
        </MCol>
      </MRow>
    </template>
    <template v-slot:form>
      <span />
    </template>
    <template v-slot:createdAt="{ item }">
      <td class="text-ellipsis">
        {{ formatDateTime(item.createdAt) }}
      </td>
    </template>
    <template v-slot:actions="{ item, remove }">
      <td>
        <MTooltip>
          <template v-slot:trigger>
            <FlotoDownloadLink
              :file-name="item.m4vFileName"
              :url="`download/rdp/downloadRecording/${resource.name}/${item.m4vFileName}`"
            >
              <template v-slot="{ downloading }">
                <MIcon v-if="!downloading" name="download" class="mx-1" />
              </template>
            </FlotoDownloadLink>
          </template>
          {{ t('download') }}
        </MTooltip>
        <MTooltip>
          <template v-slot:trigger>
            <a :href="item.playUrl" target="_blank">
              <MIcon name="play" class="mx-1" />
            </a>
          </template>
          {{ tc('play_url') }}
        </MTooltip>
        <FlotoDeleteBtn
          class="mx-1"
          :message="t('recorded_rdp_sessions_deletion')"
          @confirm="remove(item)"
        />
      </td>
    </template>
    <template v-slot="slotData">
      <slot v-bind="slotData"></slot>
    </template>
  </PaginatedCrud>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useAuthComputed } from '@/state/auth/helpers'
import { useI18n } from '@/composables/useI18n'
import { formatDateTime } from '@/utils/date'
import uniq from 'lodash/uniq'
import { getRDPRecordingApi, deleteRDPRecordingApi } from '@/modules/asset/asset-api'
import PaginatedCrud from '@/components/paginated-crud.vue'

defineOptions({
  name: 'RDPRecordingTab',
})

const props = defineProps({
  resource: { type: Object, required: true },
  fetchFn: { type: Function, default: undefined },
})

const { t, tc } = useI18n()
const { accessToken } = useAuthComputed()

const list = ref(null)
const actionSticked = ref([])

const tableColumns = computed(() => [
  { name: `${t('file_name')}`, key: 'fileName' },
  { name: `${tc('created_time')}`, key: 'createdAt' },
  {
    name: `${tc('action')}`,
    key: 'actions',
    width: '220px',
    align: 'left',
  },
])

const fetcRecordingFn = () => {
  if (props.fetchFn) {
    return props.fetchFn()
  }
  return getRDPRecordingApi(props.resource.name)
}

const deleteRecordingFn = (item) => {
  return deleteRDPRecordingApi(item)
}

const refresh = () => {
  list.value.refreshCurrentPage()
}

const stickActionFor = (item) => {
  actionSticked.value = uniq([...actionSticked.value, item.id])
}

const unStickActionFor = (item) => {
  actionSticked.value = actionSticked.value.filter((id) => id !== item.id)
}

defineExpose({
  refresh,
  stickActionFor,
  unStickActionFor,
})
</script>
