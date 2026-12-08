<template>
  <FlotoContentLoader :loading="loading" skeleton="form">
    <div class="my-4 agent-form-title">
      <MRow>
        <MCol :size="12">
          <FlotoForm layout="vertical" @submit="handleSubmit">
            <MRow>
              <MCol :size="12" class="mb-2">
                <FlotoFormItem
                  :model-value="formData.refreshCycle"
                  rules="nonzero|max_value:1440|min_value:5"
                  :label="__t('refresh_cycle')"
                >
                  <small class="text-helper block mb-1">{{
                    __t('refresh_cycle_description')
                  }}</small>
                  <div class="w-1/3">
                    <MInputGroup compact class="input-group-container">
                      <div class="flex-1">
                        <MInputNumber
                          id="refresh-cycle-input"
                          v-model="formData.refreshCycle"
                          type="number"
                          :precision="0"
                          :min="5"
                          :max="1440"
                        />
                      </div>
                      <div
                        class="px-2 py-1 bg-neutral-lightest flex items-center justify-center text-neutral border-solid border-neutral-lighter border-l-0 border-t border-b border-r rounded rounded-tl-none rounded-bl-none"
                        style="display: inline-flex"
                      >
                        {{ tc('minutes') }}
                      </div>
                    </MInputGroup>
                  </div>
                </FlotoFormItem>
              </MCol>
            </MRow>
            <MRow v-if="hasAssetModule">
              <MCol :size="12" class="mb-2">
                <FlotoFormItem
                  :model-value="formData.discoveryCycle"
                  rules="nonzero|max_value:2880|min_value:60"
                  :label="__t('discovery_cycle')"
                >
                  <small class="text-helper block mb-1">{{
                    __t('discovery_cycle_description')
                  }}</small>
                  <div class="w-1/3">
                    <MInputGroup compact class="input-group-container">
                      <div class="flex-1">
                        <MInputNumber
                          id="discovery-cycle-input"
                          v-model="formData.discoveryCycle"
                          type="number"
                          :precision="0"
                          :min="60"
                          :max="2880"
                        />
                      </div>
                      <div
                        class="px-2 py-1 bg-neutral-lightest flex items-center justify-center text-neutral border-solid border-neutral-lighter border-l-0 border-t border-b border-r rounded rounded-tl-none rounded-bl-none"
                        style="display: inline-flex"
                      >
                        {{ tc('minutes') }}
                      </div>
                    </MInputGroup>
                  </div>
                </FlotoFormItem>
              </MCol>
            </MRow>
            <MRow v-if="hasAssetModule">
              <MCol :size="12" class="mb-2">
                <FlotoFormItem
                  :model-value="formData.meterDataCycle"
                  rules="nonzero|max_value:1440|min_value:120"
                  :label="__t('meter_data_cycle')"
                >
                  <small class="text-helper block mb-1">{{
                    __t('meter_data_cycle_description')
                  }}</small>
                  <div class="w-1/3">
                    <MInputGroup compact class="input-group-container">
                      <div class="flex-1">
                        <MInputNumber
                          id="meter-data-cycle-input"
                          v-model="formData.meterDataCycle"
                          type="number"
                          :precision="0"
                          :min="120"
                          :max="1440"
                        />
                      </div>
                      <div
                        class="px-2 py-1 bg-neutral-lightest flex items-center justify-center text-neutral border-solid border-neutral-lighter border-l-0 border-t border-b border-r rounded rounded-tl-none rounded-bl-none"
                        style="display: inline-flex"
                      >
                        {{ tc('minutes') }}
                      </div>
                    </MInputGroup>
                  </div>
                </FlotoFormItem>
              </MCol>
            </MRow>
            <MRow v-if="hasAssetModule">
              <MCol :size="12" class="mb-2">
                <FlotoFormItem
                  :model-value="formData.meterCycle"
                  rules="nonzero|max_value:1440|min_value:5"
                  :label="__t('meter_monitor_cycle')"
                >
                  <small class="text-helper block mb-1">{{
                    __t('meter_monitor_cycle_description')
                  }}</small>
                  <div class="w-1/3">
                    <MInputGroup compact class="input-group-container">
                      <div class="flex-1">
                        <MInputNumber
                          id="meter-cycle-input"
                          v-model="formData.meterCycle"
                          type="number"
                          :precision="0"
                          :min="5"
                          :max="30"
                        />
                      </div>
                      <div
                        class="px-2 py-1 bg-neutral-lightest flex items-center justify-center text-neutral border-solid border-neutral-lighter border-l-0 border-t border-b border-r rounded rounded-tl-none rounded-bl-none"
                        style="display: inline-flex"
                      >
                        {{ tc('minutes') }}
                      </div>
                    </MInputGroup>
                  </div>
                </FlotoFormItem>
              </MCol>
            </MRow>
            <MRow v-if="hasPatchModule">
              <MCol :size="12" class="mb-2">
                <FlotoFormItem
                  :model-value="formData.patchCycle"
                  rules="nonzero|max_value:2880|min_value:120"
                  :label="__t('patch_cycle')"
                >
                  <small class="text-helper block mb-1">{{ __t('patch_cycle_description') }}</small>
                  <div class="w-1/3">
                    <MInputGroup compact class="input-group-container">
                      <div class="flex-1">
                        <MInputNumber
                          id="patch-cycle-input"
                          v-model="formData.patchCycle"
                          type="number"
                          :precision="0"
                          :min="120"
                          :max="2880"
                        />
                      </div>
                      <div
                        class="px-2 py-1 bg-neutral-lightest flex items-center justify-center text-neutral border-solid border-neutral-lighter border-l-0 border-t border-b border-r rounded rounded-tl-none rounded-bl-none"
                        style="display: inline-flex"
                      >
                        {{ tc('minutes') }}
                      </div>
                    </MInputGroup>
                  </div>
                </FlotoFormItem>
              </MCol>
            </MRow>
            <MRow v-if="hasPatchModule">
              <MCol :size="12" class="mb-2">
                <FlotoFormItem
                  :model-value="formData.redhatRepoSyncCycle"
                  rules="nonzero|max_value:2880|min_value:60"
                  :label="tc('redhat_repo_sync_cycle')"
                >
                  <small class="text-helper block mb-1">{{
                    __t('redhat_repo_sync_cycle_description')
                  }}</small>
                  <div class="w-1/3">
                    <MInputGroup compact class="input-group-container">
                      <div class="flex-1">
                        <MInputNumber
                          v-model="formData.redhatRepoSyncCycle"
                          type="number"
                          :precision="0"
                          :min="60"
                          :max="2880"
                        />
                      </div>
                      <div
                        class="px-2 py-1 bg-neutral-lightest flex items-center justify-center text-neutral border-solid border-neutral-lighter border-l-0 border-t border-b border-r rounded rounded-tl-none rounded-bl-none"
                        style="display: inline-flex"
                      >
                        {{ tc('minutes') }}
                      </div>
                    </MInputGroup>
                  </div>
                </FlotoFormItem>
              </MCol>
            </MRow>
            <MRow>
              <MCol class="mb-2">
                <FlotoFormItem
                  :label="`${__tc('allow_agent_to_download_patch_directly_from_internet')}`"
                >
                  <small class="text-helper block mb-1">{{
                    __t('allow_agent_to_download_patch_directly_from_internet_description')
                  }}</small>
                  <MSwitch
                    id="allow-agent-to-download-patch-directly-from-internet"
                    :checked="formData.allowAgentToDownloadFileFromInternet"
                    size="small"
                    @change="formData.allowAgentToDownloadFileFromInternet = $event"
                  />
                </FlotoFormItem>
              </MCol>
            </MRow>
            <MRow v-if="formData.allowAgentToDownloadFileFromInternet">
              <MCol class="mb-2">
                <FlotoFormItem
                  :label="`${__tc('enable_downloaded_patch_replicating_in_file_server')}`"
                >
                  <small class="text-helper block mb-1">{{
                    __t('enable_downloaded_patch_replicating_in_file_server_description')
                  }}</small>
                  <MSwitch
                    id="enable-downloaded-patch-replicating-in-file-server"
                    :checked="formData.enableDownloadedPatchReplicationOnFileServer"
                    size="small"
                    @change="formData.enableDownloadedPatchReplicationOnFileServer = $event"
                  />
                </FlotoFormItem>
              </MCol>
            </MRow>
            <MRow v-if="hasAssetModule">
              <MCol class="mb-2">
                <FlotoFormItem :label="`${__tc('enable_usb_event_detection')}`">
                  <small class="text-helper block mb-1">{{
                    __t('enable_usb_event_detection_description')
                  }}</small>
                  <MSwitch
                    id="enable-usb-event-detection"
                    :checked="formData.enableUsbEventDetection"
                    size="small"
                    @change="formData.enableUsbEventDetection = $event"
                  />
                </FlotoFormItem>
              </MCol>
            </MRow>
            <MDivider />
            <template v-slot:submit>
              <div class="flex justify-end mb-2">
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
    </div>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useModules } from '@/composables/useModules'
import { useLicenseComputed } from '@/state/license/helpers'
import {
  getAgentSettingApi,
  updateAgentSetting,
} from '@modules/asset-management/api/discovery-agents-api'

defineOptions({ name: 'AgentPreferenceForm' })

const { t, tc, __t, __tc } = useI18n()

const { getModuleRoute } = useModules()
const { availableModules } = useLicenseComputed()

const hasPatchModule = computed(() => availableModules.value.indexOf(Constants.PATCH) >= 0)
const hasAssetModule = computed(() => availableModules.value.indexOf(Constants.ASSET) >= 0)

const formData = reactive({})
const loading = ref(true)
const processing = ref(false)

getAgentSetting()

function handleSubmit() {
  processing.value = true
  updateAgentSetting(formData)
    .then((data) => {
      Object.assign(formData, data)
      getAgentSetting()
    })
    .finally(() => (processing.value = false))
}

function getAgentSetting() {
  getAgentSettingApi().then((data) => {
    Object.assign(formData, data)
    loading.value = false
  })
}
</script>

<style lang="less" scoped>
// FlotoFormItem renders the label inside the child component, so :deep is
// required to reach it from this scoped block.
.agent-form-title :deep(.@{ant-prefix}-form-item-label label) {
  color: var(--page-text-color);
}
</style>
