<template>
  <FlotoContentLoader :loading="false">
    <div class="flex h-full">
      <!-- Main content -->
      <div class="flex-1 flex flex-col min-w-0">
        <FlotoPageHeader use-divider :use-padding="false">
          <template v-if="isProcessRunning" v-slot:title-append>
            <h6 class="!mt-2">
              <i> ({{ __tc('process_is_running') }}) </i>
            </h6>
          </template>
          <template v-slot:after-title>
            <div class="flex items-center gap-2 mr-2">
              <LastSyncTag
                :status="lastSyncTagStatus"
                :is-enable-schedule="formData.enableSchedule"
                :last-sync-date="formData.lastSyncDate || 0"
              />
              <MButton
                id="update-now-btn"
                :disabled="isProcessRunning"
                variant="primary"
                :loading="updateNowprocessing"
                @click="updatePatchManually"
                >{{ __tc('update_now') }}</MButton
              >
            </div>
          </template>
        </FlotoPageHeader>
        <div class="h3-div font-semibold header-section-m mb-2">
          {{ tc('set_up_the_patch_database') }}
        </div>
        <MRow>
          <MCol :size="6">
            <FlotoForm layout="vertical" @submit="handleSubmit">
              <FlotoFormItem :label="tc('enable_schedule')">
                <MSwitch
                  id="enable-switch"
                  :checked="formData.enableSchedule"
                  size="small"
                  @change="(val) => (formData.enableSchedule = val)"
                />
              </FlotoFormItem>
              <div v-if="formData.enableSchedule" class="mb-2">
                <span class="text-neutral"
                  ><i>{{ tc('schedule_type') }}: {{ tc('daily') }}</i></span
                >
              </div>
              <FlotoFormItem
                v-if="formData.enableSchedule"
                id="hour-input"
                :model-value="formData.recurringStartHour"
                rules="required"
                :label="tc('time', { type: '' })"
                style="width: 100%"
              >
                <HourInput v-model="formData.recurringStartHour" />
              </FlotoFormItem>

              <FlotoFormItem id="notify-to-picker" :label="__t('notify_to')" style="width: 80%">
                <FlotoTechnicianPicker v-model="formData.technicianIds" as-input multiple />
              </FlotoFormItem>
              <FlotoFormItem id="proxy-server-picker" :label="tc('proxy_server')">
                <ProxyServerPicker
                  v-model="formData.proxyConfigId"
                  as-input
                  searchable
                  :placeholder="tc('proxy_server')"
                  :types="['configure_manually', 'dmz']"
                />
              </FlotoFormItem>
              <FlotoFormItem
                id="patch-category-picker"
                :model-value="formData.patchUpdateCategories"
                :label="tc('module_category', 2, { module: tc('patch') })"
                rules="required"
              >
                <PatchCategoryPicker
                  v-model="formData.patchUpdateCategories"
                  as-input
                  searchable
                  multiple
                  :placeholder="tc('module_category', 2, { module: tc('patch') })"
                />
              </FlotoFormItem>
              <FlotoFormItem
                id="platform-picker"
                :model-value="formData.patchSyncOs"
                :label="__t('patch_sync_os')"
                rules="required"
              >
                <OsPlatformPicker
                  v-model="formData.patchSyncOs"
                  as-input
                  searchable
                  multiple
                  :disabled="formData.id"
                />
              </FlotoFormItem>

              <template v-slot:submit>
                <div class="flex justify-end pb-4">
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
        <MRow>
          <MCol :size="6">
            <div class="h3-div font-semibold text-primary mb-4">
              {{ tc('recommended_action') }}
            </div>
            <div
              class="bg-gradient rounded p-4 items-center border border-solid border-neutral-lighter"
            >
              <div class="flex items-center justify-between">
                <div class="flex items-center">
                  <div class="medium-icon-button mr-2">
                    <MIcon name="hyper-v-server" class="text-primary" size="lg" />
                  </div>
                  <div>
                    <div class="font-medium text-primary mb-1">
                      {{ tc('file_server') }}
                    </div>
                    <div class="text-neutral-darker">
                      {{ tc('configure_file_server_description') }}
                    </div>
                  </div>
                </div>
                <MButton variant="transparent" :shadow="false" @click="navigateToFileServer">
                  <span class="text-primary">{{ tc('configure') }}</span>
                  <MIcon name="arrow-right" class="ml-1 text-primary" />
                </MButton>
              </div>
            </div>
          </MCol>
        </MRow>
      </div>

      <!-- Right: Patch Repository Guide -->
      <PatchRepositoryGuide />
    </div>
  </FlotoContentLoader>
</template>
<script setup>
import { ref, reactive, computed, onBeforeUnmount } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import HourInput from '@components/schedule/hour-input.vue'
import PatchCategoryPicker from '@components/data-picker/patch-category-picker.vue'
import OsPlatformPicker from '@components/data-picker/osplatform-picker.vue'
import ProxyServerPicker from '@components/data-picker/proxy-server-picker.vue'
import LastSyncTag from './last-sync-tag.vue'
import PatchRepositoryGuide from './patch-repository-guide.vue'
import {
  getPatchDetailsApi,
  updatePatchApi,
  updatePatchManuallApi,
  getProcessStatusApi,
} from '../../patch-management-api'
import datetimeFilter from '@/filters/datetime.js'

defineOptions({ name: 'UpdatePatch' })

const emit = defineEmits(['navigate'])
const { t, tc, __t, __tc } = useI18n()
const { getModuleRoute } = useModules()
const formatDateTime = (value) => datetimeFilter(value)

const SYNC_POLL_INTERVAL = 5000

const loading = ref(true)
const processing = ref(false)
const updateNowprocessing = ref(false)
const formData = reactive({})
const isProcessRunning = ref(false)
let syncPollTimer = null

// While a sync is running the tag MUST show 'in_process' — that state is
// driven by isProcessRunning (the /isrunning poll), not by lastSyncStatus
// (which only carries the result of the previous sync).
const lastSyncTagStatus = computed(() =>
  isProcessRunning.value ? 'in_process' : formData.lastSyncStatus
)

function stopSyncPolling() {
  if (syncPollTimer) {
    clearInterval(syncPollTimer)
    syncPollTimer = null
  }
}

function refreshPatchDetails() {
  return getPatchDetailsApi().then((data) => {
    Object.assign(formData, {
      ...data,
      thirdPartyApplications: data.thirdPartyApplications || [],
    })
  })
}

function startSyncPolling() {
  stopSyncPolling()
  syncPollTimer = setInterval(() => {
    getProcessStatusApi().then((running) => {
      const wasRunning = isProcessRunning.value
      isProcessRunning.value = running
      // Process just finished — pull the fresh last-sync result so the tag flips.
      if (wasRunning && !running) {
        stopSyncPolling()
        refreshPatchDetails()
      }
    })
  }, SYNC_POLL_INTERVAL)
}

function getProcessStatus() {
  return getProcessStatusApi().then((data) => {
    isProcessRunning.value = data
    if (data) {
      startSyncPolling()
    }
  })
}

function navigateToFileServer() {
  emit('navigate', 'file_server')
}

function updatePatchManually() {
  updateNowprocessing.value = true
  updatePatchManuallApi()
    .then(() => {
      updateNowprocessing.value = false
      isProcessRunning.value = true
      startSyncPolling()
    })
    .catch(() => {
      updateNowprocessing.value = false
    })
}

function handleSubmit() {
  processing.value = true
  updatePatchApi(formData)
    .then((data) => {
      Object.assign(formData, data)
    })
    .finally(() => (processing.value = false))
}

function handleThirdPartyApplicationsChange(applicationIds) {
  Object.assign(formData, {
    thirdPartyApplications: applicationIds || [],
  })
}

function handleCollapseChange(activeKeys) {
  const isCollapsed = activeKeys && activeKeys.includes('thirdPartyPatch')
  Object.assign(formData, {
    thirdPartyPatchEnabled: isCollapsed || false,
  })
}

onBeforeUnmount(() => {
  stopSyncPolling()
})

// created
getPatchDetailsApi().then((data) => {
  Object.assign(formData, {
    ...data,
    thirdPartyApplications: data.thirdPartyApplications || [],
  })
  loading.value = false
  getProcessStatus()
})
</script>
