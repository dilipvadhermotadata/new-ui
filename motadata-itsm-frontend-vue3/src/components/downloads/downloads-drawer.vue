<template>
  <FlotoDrawer width="55%" :open="isOpen" @hide="isOpen = false">
    <template v-slot:trigger>
      <a @click="handleOpen">
        <MButton
          id="download-btn"
          class="text-neutral-light admin-page-link"
          variant="transparent"
          :aria-label="t('downloads')"
        >
          <template #icon>
            <MIcon name="download-history" size="lg" />
          </template>
        </MButton>
      </a>
    </template>

    <template v-slot:title>
      <span class="text-neutral">{{ t('downloads') }}</span>
    </template>

    <div class="flex flex-1 flex-col">
      <FlotoCrudContainer
        ref="crudContainer"
        :fetch-fn="getDownloads"
        :columns="columns"
        :scrollable="true"
        as-table
      >
        <template v-slot:add-controls="{ refreshList }">
          <MRow class="mb-2">
            <MCol>
              <FlotoSearchBar
                :module-name="constants.DOWNLOAD"
                :allow-keywords="false"
                :allow-save-search="false"
                :persist-criteria="false"
                prevent-supported-api
                @change="applyCriteria($event, refreshList)"
              />
            </MCol>
            <MCol class="flex justify-end items-center">
              <small
                v-if="filterCriteria.fromDate && filterCriteria.toDate"
                class="mx-1 text-light"
              >
                {{ datetime(filterCriteria.fromDate) }} -
                {{ datetime(filterCriteria.toDate) }}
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
                ref="downloadsFilter"
                class="mb-2"
                :value="filterCriteria"
                @change="handleFilterChange"
              />
            </MCol>
          </FlotoExpand>
        </template>
        <template v-slot:refModel="{ item }">
          <td class="text-ellipsis">
            {{
              item.downloadContext && item.downloadContext.parentModule
                ? `${t(item.downloadContext.parentModule)} -`
                : ''
            }}
            {{ t(item.refModel) || '---' }}
          </td>
        </template>
        <template v-slot:trackingId="{ item }">
          <td class="text-ellipsis">
            {{ item.trackingId || '---' }}
          </td>
        </template>
        <template v-slot:name="{ item }">
          <td class="text-ellipsis">
            {{ t(item.name) || '---' }}
          </td>
        </template>
        <template v-slot:downloadState="{ item }">
          <td class="text-ellipsis">
            {{ t(item.downloadState) || '---' }}
          </td>
        </template>
        <template v-slot:triggeredTime="{ item }">
          <td class="text-ellipsis">
            {{ datetime(item.triggeredTime) }}
          </td>
        </template>
        <template v-slot:endTime="{ item }">
          <td class="text-ellipsis">
            {{ datetime(item.endTime) }}
          </td>
        </template>
        <template v-slot:action="{ item }">
          <td>
            <span class="flex items-center">
              <FlotoDeleteBtn
                v-if="item.downloadState === 'in_progress' || item.downloadState === 'in_queue'"
                only-icon
                :message="t('confirm_cancel_download')"
                @confirm="handleCancleDownlod(item)"
              >
                <template v-slot:trigger>
                  <MTooltip>
                    <template v-slot:trigger>
                      <MButton shape="circle" variant="transparent" class="small-icon-button">
                        <MIcon name="times" size="lg"></MIcon>
                      </MButton>
                    </template>
                    {{ t('cancel_download') }}
                  </MTooltip>
                </template>
              </FlotoDeleteBtn>
              <MTooltip v-if="item.downloadState === 'completed'" placement="bottomRight">
                <template v-slot:trigger>
                  <MButton variant="transparent" @click="handleDownload(item)">
                    <MIcon name="download" size="lg"></MIcon>
                  </MButton>
                </template>
                {{ t('download') }}
              </MTooltip>
            </span>
          </td>
        </template>
      </FlotoCrudContainer>
    </div>

    <template v-slot:actions="{ hide }">
      <MButton variant="default" @click="hide">
        {{ t('close') }}
      </MButton>
    </template>
  </FlotoDrawer>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import moment from 'moment'
// Import Pinia stores
import { useAuthStore } from '@state/auth/authStore'

// Import data and API
import { downloadListColumns } from '@data/download'
import {
  getDownloadHistoryAPi,
  reDownloadApi,
  cancelDownloadApi,
} from '@modules/downloads/downloads-api'
import datetime from '@/filters/datetime'

// Import components
import DownloadsFilter from './downloads-filter.vue'

defineOptions({
  name: 'DownloadsDrawer',
})

// i18n
const { t } = useI18n()

// Stores
const authStore = useAuthStore()

// Reactive data
const isOpen = ref(false)
const searchCriterias = ref({
  quals: [],
})
const showTimeFilter = ref(false)
const filterCriteria = ref({
  fromDate: 0,
  toDate: 0,
  createdById: 0,
})

// Template refs
const crudContainer = ref(null)
const downloadsFilter = ref(null)

// Computed properties from stores
const user = computed(() => authStore.user)

// Computed properties
const columns = computed(() => {
  return downloadListColumns().filter((column) => {
    return column.key !== 'createdById'
  })
})

// Methods
const refresh = () => {
  if (crudContainer.value) {
    crudContainer.value.refresh()
  }
}

const handleCancleDownlod = (item) => {
  return cancelDownloadApi(item.id, item.downloadSource).then(() => {
    refresh()
  })
}

const handleDownload = (item) => {
  return reDownloadApi(item.id, item.downloadSource)
}

const applyCriteria = (searchCriteria, refreshList) => {
  searchCriterias.value = searchCriteria
  refreshList()
}

const handleOpen = () => {
  isOpen.value = true
}

const handleFilterChange = (filterData) => {
  const { fromDate, toDate, createdById } = filterData
  filterCriteria.value = {
    fromDate,
    toDate,
    createdById,
  }
  showTimeFilter.value = false
  refresh()
}

const getDownloads = (limit, offset) => {
  return getDownloadHistoryAPi(
    {
      createdById: user.value.id,
      ...(filterCriteria.value && filterCriteria.value.fromDate && filterCriteria.value.toDate
        ? {
            fromDate: filterCriteria.value.fromDate,
            toDate: filterCriteria.value.toDate,
          }
        : {}),
    },
    searchCriterias.value,
    limit,
    offset
  )
}

// Watchers
watch(
  isOpen,
  (val) => {
    if (val) {
      filterCriteria.value.fromDate = moment().subtract(1, 'days').unix() * 1000
      filterCriteria.value.toDate = moment().unix() * 1000
      searchCriterias.value = {
        quals: [],
      }
    }
  },
  { immediate: true }
)
</script>
