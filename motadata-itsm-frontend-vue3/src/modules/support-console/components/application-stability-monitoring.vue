<template>
  <FlotoContentLoader :loading="loading">
    <MRow :gutter="0">
      <MCol :size="6" auto-size>
        <MCollapse
          :default-active-key="configurations.enableMonitoring ? [] : ['configuration']"
          class="flex-1"
          :accordion="false"
        >
          <MCollapsePanel key="configuration">
            <template #header>
              <h6 class="mb-0 text-primary">
                {{ tc('configuration', 2) }}
              </h6>
            </template>
            <MRow :gutter="0" class="px-4">
              <MCol :size="12" auto-size>
                <FlotoForm layout="vertical" @submit="handleSubmit">
                  <FlotoFormItem :label="tc('enable_monitoring')">
                    <MSwitch
                      id="enableMonitoring"
                      :checked="formData.enableMonitoring"
                      size="small"
                      @change="(val) => (formData.enableMonitoring = val)"
                    />
                  </FlotoFormItem>
                  <template v-if="formData.enableMonitoring">
                    <FlotoFormItem :label="tc('type')">
                      <FlotoDropdownPicker
                        id="type"
                        v-model="formData.systemMonitoringTypes"
                        as-input
                        multiple
                        searchable
                        :options="systemMonitoringTypesOpts"
                      />
                    </FlotoFormItem>
                    <FlotoFormItem :label="tc('enable_alert')">
                      <MSwitch
                        id="enableAlert"
                        :checked="formData.enableAlert"
                        size="small"
                        @change="(val) => (formData.enableAlert = val)"
                      />
                    </FlotoFormItem>
                    <template v-if="formData.enableAlert">
                      <FlotoFormItem :label="tc('enable_alert_file_replication')">
                        <MSwitch
                          id="enableAlertForFileReplication"
                          :checked="formData.enableAlertForFileReplication"
                          size="small"
                          @change="(val) => (formData.enableAlertForFileReplication = val)"
                        />
                      </FlotoFormItem>
                      <FlotoFormItem
                        :label="tc('notify_to')"
                        v-model="formData.notifiedUserIds"
                        rules="required|nonzero"
                      >
                        <FlotoTechnicianPicker
                          v-model="formData.notifiedUserIds"
                          multiple
                          searchable
                          as-input
                          mandatory-selection
                        />
                      </FlotoFormItem>
                    </template>
                    <template v-if="formData.enableMonitoring">
                      <FlotoFormItem
                        id="monitoring-interval"
                        v-model="formData.monitoringInterval"
                        vid="monitoring-interval"
                        :label="t('monitoring_interval')"
                        :rules="monitoringIntervalValidations"
                      >
                        <FlotoEstimatedTimePicker
                          v-model="formData.monitoringInterval"
                          :allowed-units="['hours', 'minutes', 'days', 'months']"
                          v-model:time-unit="formData.monitoringTimeUnit"
                          as-input
                        />
                      </FlotoFormItem>
                    </template>
                  </template>
                  <MDivider />
                  <template #submit>
                    <div class="flex justify-end">
                      <MButton id="update-btn" type="submit" :loading="processing">
                        {{ t('update') }}
                      </MButton>
                      <FlotoLink
                        id="cancel-btn"
                        :to="getModuleRoute('admin')"
                        as-button
                        variant="default"
                      >
                        {{ t('cancel') }}
                      </FlotoLink>
                    </div>
                  </template>
                </FlotoForm>
              </MCol>
            </MRow>
          </MCollapsePanel>
        </MCollapse>
      </MCol>
    </MRow>

    <div v-if="configurations.enableMonitoring && configurations.systemMonitoringTypes">
      <MDivider />
      <MAffix>
        <MTab v-model:activeKey="activeTabKey" size="small" class="affixed-tab">
          <MTabPane v-for="tab in configurations.systemMonitoringTypes" :key="tab" :tab="tc(tab)" />
        </MTab>
      </MAffix>
      <DCDRTab v-if="activeTabKey === 'dc_dr'" :type="activeTabKey" />
      <ServiceopsTab
        v-if="activeTabKey === 'serviceops'"
        :type="activeTabKey"
        @view-chart="chartDetails = $event"
      />
      <NginxTab v-if="activeTabKey === 'nginx'" :type="activeTabKey" />
      <PostgresqlTab v-if="activeTabKey === 'postgresql'" :type="activeTabKey" />
      <ElasticTab v-if="activeTabKey === 'elastic'" :type="activeTabKey" />
      <NsqTab v-if="activeTabKey === 'nsq'" :type="activeTabKey" />
      <CacheInfoTab v-if="activeTabKey === 'cache_info'" :type="activeTabKey" />
    </div>
    <ChartDetailsDrawer :chart-details="chartDetails" />
  </FlotoContentLoader>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import DCDRTab from './application-stability-type-tabs/dc_dr-tab.vue'
import ServiceopsTab from './application-stability-type-tabs/serviceops-tab.vue'
import NginxTab from './application-stability-type-tabs/nginx-tab.vue'
import PostgresqlTab from './application-stability-type-tabs/postgresql-tab.vue'
import ElasticTab from './application-stability-type-tabs/elastic-tab.vue'
import NsqTab from './application-stability-type-tabs/nsq-tab.vue'
import ChartDetailsDrawer from './application-stability-type-tabs/chart-details-drawer.vue'
import CacheInfoTab from './application-stability-type-tabs/cache-info-tab.vue'
import {
  getApplicationStabilityMonitoringConfigurationApi,
  updateApplicationStabilityMonitoringConfigurationApi,
} from '../api/application-stability-monitoring'
import { getValidationRulesForEstimatedTime } from '@src/components/task/utils.js'
import { systemMonitoringTypesOptions } from '../helpers/option-map'

defineOptions({ name: 'ApplicationStabilityMonitoring' })

const { t, tc } = useI18n()
const { getModuleRoute } = useModules()

const systemMonitoringTypesOpts = systemMonitoringTypesOptions()

const chartDetails = ref(undefined)
const formData = reactive({
  enableMonitoring: false,
})
const loading = ref(true)
const processing = ref(false)
const activeTabKey = ref('')
const configurations = reactive({})

const monitoringIntervalValidations = computed(() => {
  return {
    ...getValidationRulesForEstimatedTime(formData.monitoringTimeUnit),
  }
})

const dataRetentionTimeUnitValidations = computed(() => {
  return {
    ...getValidationRulesForEstimatedTime(formData.dataRetentionTimeUnit),
  }
})

watch(
  () => configurations.systemMonitoringTypes,
  (newValue) => {
    activeTabKey.value = (newValue || [])[0]
  },
  { immediate: true }
)

function getApplicationStabilityMonitoringConfiguration() {
  return getApplicationStabilityMonitoringConfigurationApi().then((data) => {
    Object.assign(formData, data)
    Object.assign(configurations, {
      ...data,
      systemMonitoringTypes: [...data.systemMonitoringTypes, 'cache_info'],
    })
    loading.value = false
  })
}

function handleSubmit() {
  processing.value = true
  updateApplicationStabilityMonitoringConfigurationApi(formData)
    .then((data) => {
      Object.assign(formData, data)
      Object.assign(configurations, {
        ...data,
        systemMonitoringTypes: [...data.systemMonitoringTypes, 'cache_info'],
      })
      return data
    })
    .finally(() => (processing.value = false))
}

getApplicationStabilityMonitoringConfiguration()
</script>
