<template>
  <FlotoContentLoader :loading="loading">
    <MRow>
      <MCol :size="4">
        <FlotoForm layout="vertical" @submit="handleSubmit">
          <FlotoFormItem :label="__tc('allow_relay_server_to_download_patch_from_internet')">
            <MSwitch
              id="allowDownloadFromInternetInRemoteOffice-input"
              :checked="relayServerSettingsData.allowDownloadFromInternetInRemoteOffice"
              size="small"
              @change="
                (val) => (relayServerSettingsData.allowDownloadFromInternetInRemoteOffice = val)
              "
            />
          </FlotoFormItem>
          <FlotoFormItem
            v-if="relayServerSettingsData.allowDownloadFromInternetInRemoteOffice"
            :label="tc('remote_office')"
          >
            <RemoteOfficePicker v-model="relayServerSettingsData.remoteOfficeIds" multiple />
          </FlotoFormItem>
          <template v-slot:submit>
            <div class="flex justify-end">
              <MButton id="update-btn" type="submit" :loading="processing">
                {{ t('submit') }}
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
  getRelayServerConfigurationApi,
  updateRelayServerConfigurationApi,
} from '../../patch-management-api'
import RemoteOfficePicker from '@components/data-picker/remote-office-picker.vue'

defineOptions({ name: 'RelayServerConfig' })

const { t, tc, __tc } = useI18n()
const { getModuleRoute } = useModules()

const loading = ref(true)
const processing = ref(false)
const relayServerSettingsData = reactive({})

function getRelayServerConfiguration() {
  return getRelayServerConfigurationApi().then((data) => {
    Object.assign(relayServerSettingsData, data)
    loading.value = false
  })
}

function handleSubmit() {
  processing.value = true
  updateRelayServerConfigurationApi(relayServerSettingsData)
    .then((data) => {
      Object.assign(relayServerSettingsData, data)
      getRelayServerConfiguration()
    })
    .finally(() => (processing.value = false))
}

// created
getRelayServerConfiguration()
</script>
