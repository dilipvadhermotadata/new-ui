<template>
  <div class="flex flex-col">
    <MRow>
      <MCol :size="8">
        <div
          class="p-4"
          :class="{ 'bg-gradient bordered border-neutral-light rounded': markBgColor }"
        >
          <div class="mb-2 flex items-center justify-end">
            <MButton
              id="test-connection-btn"
              class="ant-btn-primary ant-btn.button-primary-alt mr-2"
              variant="primary-alt"
              size="small"
              @click="fetchNow"
            >
              <span style="margin-top: 1px">{{ __t('fetch_now') }}</span>
            </MButton>
            <a class="text-neutral" @click="trigger">
              <MTooltip>
                <template v-slot:trigger
                  ><MButton variant="transparent" :shadow="false" class="small-icon-button"
                    ><MIcon name="pencil" size="lg" /></MButton
                ></template>
                {{ t('edit') }}
              </MTooltip>
            </a>
            <FlotoDrawerForm
              ref="drawerRef"
              :open="isDrawerOpen"
              @cancel="cancelAction"
              @submit="handleServerSettings"
            >
              <template v-slot:header>{{ t('edit_red_hat_satellite_server_settings') }}</template>
              <ServerSettingsForm :form-data="formData" />
              <template v-slot:actions="{ submit, hide }">
                <MButton id="save-btn" :loading="processing" @click="submit">{{
                  t('save')
                }}</MButton>
                <MButton id="cancel-btn" variant="default" @click="hide">{{ t('cancel') }}</MButton>
              </template>
            </FlotoDrawerForm>
          </div>
          <MRow>
            <MCol :size="4"
              ><FlotoFormItemReadOnly :label="__t('server_url')" :value="serverSettings.url">{{
                serverSettings.url || '---'
              }}</FlotoFormItemReadOnly></MCol
            >
            <MCol :size="4"
              ><FlotoFormItemReadOnly :label="tc('username')" :value="serverSettings.userName">{{
                serverSettings.userName || '---'
              }}</FlotoFormItemReadOnly></MCol
            >
            <MCol :size="4"
              ><FlotoFormItemReadOnly
                :label="__t('scheduled_enabled')"
                :value="serverSettings.scheduledUpdate"
                >{{ serverSettings.enableSchedule ? 'Yes' : 'No' }}</FlotoFormItemReadOnly
              ></MCol
            >
            <MCol :size="4">
              <FlotoFormItemReadOnly id="proxy-server-picker" :label="t('proxy_server')">
                <ProxyServerPicker
                  v-if="serverSettings.proxyConfigId"
                  :model-value="serverSettings.proxyConfigId"
                  disabled
                  text-only
                /><span v-else>---</span>
              </FlotoFormItemReadOnly>
            </MCol>
            <MCol :size="4"
              ><FlotoFormItemReadOnly
                :label="tc('endpoint_id')"
                :value="serverSettings.endpointId"
                >{{
                  (endpointIdOptions.find((agent) => agent.key === serverSettings.endpointId) || {})
                    .text || '---'
                }}</FlotoFormItemReadOnly
              ></MCol
            >
            <MCol :size="4"
              ><FlotoFormItemReadOnly
                :label="tc('last_sync_time')"
                :value="serverSettings.lastSyncTime"
                >{{
                  !serverSettings.lastSyncTime ? '---' : formatDateTime(serverSettings.lastSyncTime)
                }}</FlotoFormItemReadOnly
              ></MCol
            >
            <MCol :size="4"
              ><FlotoFormItemReadOnly
                :label="tc('repo_sync_status')"
                :value="serverSettings.repoSyncStatus"
                >{{
                  serverSettings.repoSyncStatus ? tc(serverSettings.repoSyncStatus) : '---'
                }}</FlotoFormItemReadOnly
              ></MCol
            >
          </MRow>
        </div>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useI18n } from '@/composables/useI18n'
import {
  getServerSettingsApi,
  updateServerSettingsApi,
  fetchNowApi,
} from '../../api/red-hat-patch-settings-api'
import ServerSettingsForm from './server-settings-form.vue'
import ProxyServerPicker from '@components/data-picker/proxy-server-picker.vue'
import { getAgentsApi } from '../../api/agent-nomination-api'
import datetimeFilter from '@/filters/datetime.js'

defineOptions({ name: 'ServerSettings' })

const props = defineProps({ markBgColor: { type: Boolean, default: true } })
const { t, tc, __t } = useI18n()
const formatDateTime = (value) => datetimeFilter(value)

const serverSettings = reactive({})
const formData = reactive({})
const endpointIdOptions = ref([])
const isDrawerOpen = ref(false)
const loading = ref(true)
const processing = ref(false)
const drawerRef = ref(null)

function trigger() {
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 400)
}

function fetchNow() {
  return fetchNowApi().then(() => {
    loading.value = false
  })
}

function cancelAction() {
  isDrawerOpen.value = false
  Object.assign(formData, serverSettings)
}

function handleServerSettings() {
  processing.value = true
  return updateServerSettingsApi(formData)
    .then((data) => {
      isDrawerOpen.value = false
      Object.assign(serverSettings, data)
      Object.assign(formData, data)
    })
    .finally(() => (processing.value = false))
}

function getServerSettings() {
  return getServerSettingsApi().then((data) => {
    Object.assign(serverSettings, data)
    Object.assign(formData, data)
    loading.value = false
  })
}

// created
getServerSettings()
getAgentsApi().then((data) => {
  endpointIdOptions.value = data
})
</script>

<style lang="less" scoped>
.ant-btn.button-primary-alt {
  background: var(--neutral-lightest);
}
.ant-btn-primary {
  color: var(--primary-alt);
  background: var(--primary-button-bg);
  border-color: var(--primary-button-bg);
  &:hover {
    color: var(--neutral-lightest);
    background: var(--primary-button-bg);
  }
}
</style>
