<template>
  <div>
    <div class="w-full justify-end flex">
      <div class="inline-flex items-center">
        <small v-if="logFilter.startDate && logFilter.endDate">
          {{ datetime(logFilter.startDate) }} -
          {{ datetime(logFilter.endDate) }}
        </small>
        <MButton
          shape="circle"
          variant="neutral-lighter"
          :shadow="false"
          class="!ml-1"
          @click="showLogFilter = !showLogFilter"
        >
          <MIcon name="filter" size="md" />
        </MButton>
      </div>
    </div>
    <FlotoExpand>
      <MCol v-if="showLogFilter" :size="12" class="m-2">
        <LogDownloadFilter
          v-model="logFilter"
          @change="filterChanged"
          @close="showLogFilter = false"
        />
      </MCol>
    </FlotoExpand>
    <h6 class="text-neutral">{{ __t('download_log_file') }}</h6>
    <AllLogFile :date-filter="logFilter" module-name="main-server" />
    <MDivider class="mb-1" />
    <h6 class="text-neutral mb-2">{{ __t('download_report_log_file') }}</h6>
    <FlotoDownloadLink
      :file-name="`report_server_logs_${Moment().format('D-M-YYYY_H-m-s_a')}.zip`"
      :url="reportLogDownloadUrl"
    >
      <template #trigger="{ downloading }">
        <MButton
          id="download-btn"
          variant="primary"
          :loading="downloading"
          class="flex items-center"
        >
          <MIcon v-if="!downloading" name="download"></MIcon>
          {{ tc('download') }}
        </MButton>
      </template>
    </FlotoDownloadLink>
    <MDivider class="mb-1" />
    <h6 class="text-neutral mb-2">{{ __t('download_discovery_log_file') }}</h6>
    <FlotoDownloadLink
      :file-name="`discovery_service_logs_${Moment().format('D-M-YYYY_H-m-s_a')}.zip`"
      :url="discoveryLogDownloadUrl"
    >
      <template #trigger="{ downloading }">
        <MButton
          id="download-btn"
          variant="primary"
          :loading="downloading"
          class="flex items-center"
        >
          <MIcon v-if="!downloading" name="download"></MIcon>
          {{ tc('download') }}
        </MButton>
      </template>
    </FlotoDownloadLink>
    <MDivider class="mb-1" />
    <h6 class="text-neutral mb-2">{{ __t('download_pluginserver_log_file') }}</h6>
    <FlotoDownloadLink
      :file-name="`plugin_service_logs_${Moment().format('D-M-YYYY_H-m-s_a')}.zip`"
      :url="pluginServerLogDownloadUrl"
    >
      <template #trigger="{ downloading }">
        <MButton
          id="download-btn"
          variant="primary"
          :loading="downloading"
          class="flex items-center"
        >
          <MIcon v-if="!downloading" name="download"></MIcon>
          {{ tc('download') }}
        </MButton>
      </template>
    </FlotoDownloadLink>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import Moment from 'moment'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'
import datetime from '@/filters/datetime'
import AllLogFile from './all-log-file.vue'
import LogDownloadFilter from './log-download-filter.vue'

defineOptions({ name: 'LogDownloadFile' })

// Composables
const { tc, __t } = useI18n()
const { accessToken } = useAuthComputed()

// Reactive data
const showLogFilter = ref(false)
const logFilter = ref({
  startDate: 0,
  endDate: 0,
})

// Computed
const reportLogDownloadUrl = computed(() => {
  if (accessToken.value) {
    return `/download/report/logfiles?${
      logFilter.value.startDate && logFilter.value.endDate
        ? `startDate=${logFilter.value.startDate}&endDate=${logFilter.value.endDate}`
        : ''
    }`
  }
  return undefined
})

const discoveryLogDownloadUrl = computed(() => {
  if (accessToken.value) {
    return `/download/discovery/logfiles?${
      logFilter.value.startDate && logFilter.value.endDate
        ? `?startDate=${logFilter.value.startDate}&endDate=${logFilter.value.endDate}`
        : ''
    }`
  }
  return undefined
})

const pluginServerLogDownloadUrl = computed(() => {
  if (accessToken.value) {
    return `/download/plugin/logfiles${
      logFilter.value.startDate && logFilter.value.endDate
        ? `?startDate=${logFilter.value.startDate}&endDate=${logFilter.value.endDate}`
        : ''
    }`
  }
  return undefined
})

// Methods
const filterChanged = (data) => {
  logFilter.value = data
}
</script>
