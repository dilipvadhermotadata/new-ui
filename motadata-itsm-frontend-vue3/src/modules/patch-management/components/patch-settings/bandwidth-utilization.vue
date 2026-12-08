<template>
  <FlotoContentLoader :loading="loading">
    <MRow>
      <MCol :size="6">
        <FlotoForm @submit="handleSubmit">
          <div class="flex flex-1 items-center">
            <FlotoFormItem>
              <MSwitch
                id="enableBandwidthSaver-input"
                class="mb-4"
                :checked="bandwidthLimitData.enableBandwidthSaver"
                size="small"
                @change="(val) => (bandwidthLimitData.enableBandwidthSaver = val)"
              />
            </FlotoFormItem>
            <div class="flex-1 ml-2 mb-4 pb-2 mx-2">
              {{ __tc('enable_bandwidth_utilization_limit') }}
            </div>
          </div>
          <div v-if="bandwidthLimitData.enableBandwidthSaver">
            <div class="flex flex-1 items-center">
              <FlotoFormItem
                id="maxDownloadSpeedFromInternet-input"
                v-model="bandwidthLimitData.maxDownloadSpeedFromInternet"
                :validation-label="tc('value')"
                type="number"
                vid="maxDownloadSpeedFromInternet"
                :precision="0"
                style="width: 100px"
                rules="min_value:0|max_value:104857600"
              />
              <div class="flex-1 ml-2 mb-2 pb-2">
                {{
                  `${__tc(
                    'kb_second_download_speed_while_downloading_file_from'
                  )} ${__tc('the_internet')}`
                }}
              </div>
            </div>
            <div class="flex flex-1 items-center">
              <FlotoFormItem
                id="maxDownloadSpeedFromFileServer-input"
                v-model="bandwidthLimitData.maxDownloadSpeedFromFileServer"
                :validation-label="tc('value')"
                type="number"
                vid="maxDownloadSpeedFromFileServer"
                :precision="0"
                style="width: 100px"
                rules="min_value:0|max_value:104857600"
              />
              <div class="flex-1 ml-2 mb-2 pb-2">
                {{
                  `${__tc(
                    'kb_second_download_speed_while_downloading_file_from'
                  )} ${__tc('file_server_to_distribution_server')}`
                }}
              </div>
            </div>
            <div class="flex flex-1 items-center">
              <FlotoFormItem
                id="maxDownloadSpeedInAgent-input"
                v-model="bandwidthLimitData.maxDownloadSpeedInAgent"
                :validation-label="tc('value')"
                type="number"
                vid="maxDownloadSpeedInAgent"
                :precision="0"
                style="width: 100px"
                rules="min_value:0|max_value:104857600"
              />
              <div class="flex-1 ml-2 mb-2 pb-2">
                {{
                  `${__tc(
                    'kb_second_download_speed_while_downloading_file_from'
                  )} ${__tc('file_server_distribution_server_to_agent')}`
                }}
              </div>
            </div>
          </div>
          <MRow>
            <MCol>
              <div
                :style="{
                  textAlign: 'right',
                }"
              >
                <span class="ml-1 action-menu-text">
                  {{ __tc('enter_zero_for_unlimited_download_speed') }}</span
                >
              </div>
            </MCol>
          </MRow>
          <MDivider />
          <template v-slot:submit>
            <div class="flex justify-end">
              <MButton id="update-btn" type="submit" :loading="processing">
                {{ t('update') }}
              </MButton>
              <FlotoLink id="cancel-btn" :to="getModuleRoute('admin')" as-button variant="default">
                {{ t('cancel') }}
              </FlotoLink>
            </div>
          </template>
        </FlotoForm>
      </MCol>
    </MRow>
  </FlotoContentLoader>
</template>
<script setup>
import { ref, reactive } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import {
  getBandwidthUtilizationApi,
  updateBandwidthUtilizationApi,
} from '../../patch-management-api'

defineOptions({ name: 'BandwidthUtilization' })

const { t, tc, __tc } = useI18n()
const { getModuleRoute } = useModules()

const loading = ref(true)
const processing = ref(false)
const bandwidthLimitData = reactive({})

function getBandwidthLimit() {
  return getBandwidthUtilizationApi().then((data) => {
    Object.assign(bandwidthLimitData, data)
    loading.value = false
  })
}

function handleSubmit() {
  processing.value = true
  updateBandwidthUtilizationApi(bandwidthLimitData)
    .then((data) => {
      Object.assign(bandwidthLimitData, data)
      getBandwidthLimit()
    })
    .finally(() => (processing.value = false))
}

// created
getBandwidthLimit()
</script>
