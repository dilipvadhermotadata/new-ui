<template>
  <div class="flex flex-col h-100">
    <FlotoCrudContainer ref="crudContainerRef" :fetch-fn="getDownloads" :columns="columns" as-table>
      <template #add-controls="{ refreshList }">
        <MRow class="mb-2">
          <MCol>
            <FlotoSearchBar
              :module-name="Constants.DOWNLOAD"
              :allow-save-search="false"
              :persist-criteria="false"
              prevent-supported-api
              @change="applyCriteria($event, refreshList)"
            />
          </MCol>
          <MCol class="flex justify-end items-center">
            <small v-if="filterCriteria.fromDate && filterCriteria.toDate" class="mx-1 text-light">
              {{ formatDate(filterCriteria.fromDate) }} -
              {{ formatDate(filterCriteria.toDate) }}
            </small>
            <MButton
              shape="circle"
              variant="neutral-lighter"
              :shadow="false"
              class="mx-1"
              @click="showTimeFilter = !showTimeFilter"
            >
              <MIcon name="filter" size="md" />
            </MButton>
            <MButton
              shape="circle"
              variant="neutral-lighter"
              :shadow="false"
              class="mx-1"
              @click="refresh"
            >
              <MIcon name="sync" size="md" />
            </MButton>
          </MCol>
        </MRow>
        <FlotoExpand>
          <MCol v-if="showTimeFilter" :size="12" class="mt-1">
            <DownloadsFilter
              ref="downloadsFilterRef"
              class="mb-2"
              :model-value="filterCriteria"
              allow-user-filter
              @change="handleFilterChange"
            />
          </MCol>
        </FlotoExpand>
      </template>
      <template #refModel="{ item }">
        <td class="text-ellipsis">
          {{
            item.downloadContext && item.downloadContext.parentModule
              ? `${tc(item.downloadContext.parentModule)} - `
              : ''
          }}
          {{ tc(item.refModel) || '---' }}
        </td>
      </template>
      <template #createdById="{ item }">
        <td class="text-ellipsis">
          <FlotoUserDrawer v-if="item.createdById" :user-id="item.createdById" />
          <span v-else>---</span>
        </td>
      </template>
      <template #downloadState="{ item }">
        <td class="text-ellipsis">
          {{ tc(item.downloadState) || '---' }}
        </td>
      </template>
      <template #trackingId="{ item }">
        <td class="text-ellipsis">
          {{ item.trackingId || '---' }}
        </td>
      </template>
      <template #triggeredTime="{ item }">
        <td class="text-ellipsis">
          {{ formatDate(item.triggeredTime) }}
        </td>
      </template>
      <template #name="{ item }">
        <td class="text-ellipsis">
          {{ item.name }}
        </td>
      </template>
      <template #endTime="{ item }">
        <td class="text-ellipsis">
          {{ formatDate(item.endTime) }}
        </td>
      </template>
      <template #action="{ item }">
        <td>
          <span class="flex items-center">
            <FlotoDeleteBtn
              v-if="item.downloadState === 'in_progress' || item.downloadState === 'in_queue'"
              only-icon
              :message="t('confirm_cancel_download')"
              @confirm="handleCancleDownlod(item)"
            >
              <template #trigger>
                <MTooltip>
                  <template #trigger>
                    <MButton shape="circle" variant="transparent" class="small-icon-button">
                      <MIcon name="times" size="lg" />
                    </MButton>
                  </template>
                  {{ t('cancel') }} {{ tc('download') }}
                </MTooltip>
              </template>
            </FlotoDeleteBtn>
            <MTooltip v-if="item.downloadState === 'completed'" placement="bottomRight">
              <template #trigger>
                <MButton variant="transparent" @click="handleDownload(item)">
                  <MIcon name="download" size="lg" />
                </MButton>
              </template>
              {{ tc('download') }}
            </MTooltip>
          </span>
        </td>
      </template>
    </FlotoCrudContainer>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { downloadListColumns } from '@data/download'
import {
  getDownloadHistoryAPi,
  reDownloadApi,
  cancelDownloadApi,
} from '@modules/downloads/downloads-api'
import DownloadsFilter from '@components/downloads/downloads-filter.vue'
import datetime from '@/filters/datetime'
import moment from 'moment'

defineOptions({ name: 'DownloadHistory' })

const { t, tc } = useI18n()

const columns = downloadListColumns()

const crudContainerRef = ref(null)
const downloadsFilterRef = ref(null)
const showTimeFilter = ref(false)
const searchCriterias = ref({ quals: [] })
const filterCriteria = reactive({
  fromDate: moment().subtract(1, 'days').unix() * 1000,
  toDate: moment().unix() * 1000,
  createdById: null,
})

function formatDate(timestamp) {
  return datetime(timestamp)
}

function handleCancleDownlod(item) {
  return cancelDownloadApi(item.id, item.downloadSource).then(() => {
    refresh()
  })
}

function refresh() {
  crudContainerRef.value?.refresh()
}

function handleDownload(item) {
  return reDownloadApi(item.id, item.downloadSource)
}

function handleFilterChange(filterData) {
  const { fromDate, toDate, createdById } = filterData
  filterCriteria.fromDate = fromDate
  filterCriteria.toDate = toDate
  filterCriteria.createdById = createdById
  showTimeFilter.value = false
  refresh()
}

function applyCriteria(searchCriteria, refreshList) {
  searchCriterias.value = searchCriteria
  refreshList()
}

function getDownloads(limit, offset) {
  return getDownloadHistoryAPi(
    {
      createdById: filterCriteria.createdById,
      ...(filterCriteria && filterCriteria.fromDate && filterCriteria.toDate
        ? {
            fromDate: filterCriteria.fromDate,
            toDate: filterCriteria.toDate,
          }
        : {}),
    },
    searchCriterias.value,
    limit,
    offset
  )
}
</script>
