<template>
  <AdminPage remove-scroll>
    <MRow class="px-4 flex-1 mb-4">
      <MCol :size="12">
        <MAffix>
          <MTab
            v-model:activeKey="currentTabKey"
            size="small"
            class="affixed-tab"
            @change="handleTabChange"
          >
            <MTabPane key="rdp_configuration" :tab="tc('rdp_configuration')" />
            <MTabPane
              v-if="defaultData.enableRdp && defaultData.rdpConfigType === 'rdp'"
              key="stun_turn_configuration"
              :tab="tc('stun_turn_configuration')"
            />
            <MTabPane
              v-if="defaultData.enableRdp"
              key="rdp_permission"
              :tab="tc('rdp_permission')"
            />
            <MTabPane
              v-if="defaultData.enableRdp"
              key="user_confirmation_settings"
              :tab="tc('user_confirmation_settings')"
            />
            <MTabPane
              v-if="defaultData.rdpConfigType !== 'remotely'"
              key="recorded_rdp_sessions"
              :tab="tc('recorded_rdp_sessions')"
            />
          </MTab>
        </MAffix>
        <FlotoContentLoader v-if="currentTabKey === 'rdp_configuration'" :loading="loading">
          <MRow class="px-4 my-4">
            <MCol :size="5">
              <FlotoForm layout="vertical" @submit="handleSubmit">
                <FlotoFormItem id="enable-rdp-switch" :label="__t('enable_rdp')">
                  <MSwitch v-model="formData.enableRdp" :size="switchSize" />
                </FlotoFormItem>
                <FlotoFormItem
                  v-if="formData.enableRdp"
                  id="enable-video-recording-switch"
                  :label="__t('enable_video_recording')"
                >
                  <ConfirmSwitch
                    v-model="formData.enableVideoRecording"
                    :size="switchSize"
                    :confirm="formData.rdpConfigType === 'mesh_rdp'"
                    :message="tc('enable_video_recording_confirm_message_for_mesh_rdp')"
                  />
                </FlotoFormItem>
                <FlotoFormItem
                  v-if="formData.enableRdp"
                  id="session-indication-switch"
                  :label="__t('show_remote_session_indicator')"
                >
                  <MSwitch v-model="formData.sessionIndication" :size="switchSize" />
                </FlotoFormItem>
                <FlotoFormItem
                  v-if="formData.enableRdp && !isSaasApplication"
                  id="mesh-conenction-type-radio"
                  :label="__t('mesh_connection_type')"
                >
                  <MRadioGroup
                    v-model="formData.meshRdpConnectionType"
                    as-button
                    :options="[
                      { text: tc('local'), value: 'local' },
                      {
                        text: tc('remote'),
                        value: 'remote',
                      },
                    ]"
                  />
                </FlotoFormItem>
                <template v-if="formData.enableRdp">
                  <template v-if="formData.meshRdpConnectionType === 'local' && !isSaasApplication">
                    <FlotoFormItem
                      id="username-input"
                      v-model="formData.userName"
                      rules="required"
                      :label="tc('username')"
                      :placeholder="tc('username')"
                    />
                    <PasswordInput
                      v-if="formData.rdpAuthType === 'password'"
                      id="password-input"
                      v-model="formData.password"
                      :label="t('password')"
                      :placeholder="t('password')"
                      rules="required"
                    />
                  </template>
                  <template v-if="formData.meshRdpConnectionType === 'remote'">
                    <FlotoFormItem
                      id="meshServerFqdn--input"
                      v-model="formData.meshServerFqdn"
                      rules="required"
                      :label="__t('mesh_server_fqdn')"
                      :placeholder="__t('mesh_server_fqdn')"
                    />
                    <FlotoFormItem
                      id="ipaddress-input"
                      v-model="formData.meshServerIp"
                      rules="required|ip"
                      :label="__t('mesh_server_ip_address')"
                      :placeholder="__t('mesh_server_ip_address')"
                    />
                    <FlotoFormItem
                      id="sshPort-input"
                      v-model="formData.sshPort"
                      rules="required"
                      type="number"
                      :precision="0"
                      :label="tc('ssh_port')"
                      :placeholder="tc('ssh_port')"
                    />
                    <FlotoFormItem
                      id="username-input"
                      v-model="formData.userName"
                      rules="required"
                      :label="tc('username')"
                      :placeholder="tc('username')"
                    />
                    <FlotoFormItem id="authentication-type" :label="tc('authentication_type')">
                      <MRadioGroup
                        v-model="formData.rdpAuthType"
                        as-button
                        :options="[
                          { text: tc('password'), value: 'password' },
                          {
                            text: tc('ssh_key'),
                            value: 'ssh_key',
                          },
                        ]"
                      />
                    </FlotoFormItem>
                    <PasswordInput
                      v-if="formData.rdpAuthType === 'password'"
                      id="password-input"
                      v-model="formData.password"
                      :label="t('password')"
                      :placeholder="t('password')"
                      rules="required"
                    />
                    <template v-if="formData.rdpAuthType === 'ssh_key'">
                      <FlotoFormItem
                        id="sshKey-input"
                        v-model="formData.sshKey"
                        :label="tc('ssh_key')"
                        type="textarea"
                        :placeholder="tc('ssh_key')"
                        rules="required"
                      />
                      <PasswordInput
                        id="sshPassphrase-input"
                        v-model="formData.sshPassphrase"
                        :label="t('ssh_passphrase')"
                        :placeholder="t('ssh_passphrase')"
                      />
                    </template>
                  </template>
                </template>
                <template #submit>
                  <MDivider />
                  <div class="flex justify-end">
                    <MButton
                      v-if="formData.enableRdp"
                      id="reload-certificate"
                      class="mx-1"
                      :loading="reloadCertificateProcessing"
                      @click="handleOpenModal"
                    >
                      {{ tc('reload_certificate') }}
                    </MButton>
                    <MButton
                      v-if="formData.enableRdp"
                      id="reload-session"
                      class="mx-1"
                      :loading="reloadSessionProcessing"
                      @click="handleOpenModalReloadSession"
                    >
                      {{ tc('reload_session') }}
                    </MButton>
                    <MButton id="update-btn" type="submit" :loading="processing">
                      {{ tc('update') }}
                    </MButton>
                    <FlotoLink
                      id="cancel-btn"
                      :to="modules.getModuleRoute('admin')"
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
        </FlotoContentLoader>
        <FlotoContentLoader v-if="currentTabKey === 'stun_turn_configuration'" :loading="loading">
          <MRow class="px-4 my-4">
            <MCol :size="5">
              <FlotoForm layout="vertical" @submit="handleSubmit">
                <FlotoFormItem
                  id="enable-stun"
                  v-model="formData.enableStun"
                  rules="required"
                  :label="tc('enable_stun')"
                >
                  <MSwitch v-model="formData.enableStun" :size="switchSize" />
                </FlotoFormItem>
                <template v-if="formData.enableStun">
                  <FlotoFormItem
                    id="internal-host"
                    v-model="formData.stunServerHost"
                    rules="required"
                    :label="tc('stun_server_host')"
                    placeholder="stun.serviceops.com"
                  />
                  <FlotoFormItem
                    id="external-host"
                    v-model="formData.turnServerHost"
                    rules="required"
                    :label="tc('turn_server_host')"
                    placeholder="turn.serviceops.com"
                  />
                  <FlotoFormItem
                    id="username-input"
                    v-model="formData.userName"
                    rules="required"
                    :label="tc('username')"
                    :placeholder="tc('username')"
                  />
                  <PasswordInput
                    id="password-input"
                    v-model="formData.password"
                    :label="t('password')"
                    rules="required"
                    :placeholder="t('password')"
                  />
                </template>
                <template #submit>
                  <MDivider />
                  <div class="flex justify-end">
                    <MButton id="update-btn" type="submit" :loading="processing">
                      {{ tc('update') }}
                    </MButton>
                    <FlotoLink
                      id="cancel-btn"
                      :to="modules.getModuleRoute('admin')"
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
        </FlotoContentLoader>
        <MRow v-if="currentTabKey === 'rdp_permission'" class="px-4 my-4">
          <MCol :size="5">
            <FlotoForm layout="vertical" @submit="handleSubmit">
              <FlotoFormItem
                id="onlyAllowDepartmentManagerToTakeRDP-switch"
                :label="
                  __t(
                    'department_head_can_take_remote_of_machines_belonging_to_their_departments_only'
                  )
                "
              >
                <MSwitch v-model="formData.onlyAllowDepartmentManagerToTakeRDP" size="small" />
              </FlotoFormItem>

              <template #submit>
                <MDivider />
                <div class="flex justify-end">
                  <MButton id="update-btn" type="submit" :loading="processing">
                    {{ tc('update') }}
                  </MButton>
                  <FlotoLink
                    id="cancel-btn"
                    :to="modules.getModuleRoute('admin')"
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

        <!-- USER CONFIRMATION SETTINGS START -->

        <MRow v-if="currentTabKey === 'user_confirmation_settings'" class="my-4">
          <MCol :size="9">
            <FlotoForm layout="vertical" @submit="handleSubmit">
              <div>
                <label>
                  {{ __t('ask_user_before_taking_rdp_session') }}
                </label>
                <ConfirmButton
                  v-model="formData.userConformationRequired"
                  class="mt-2"
                  confirm
                  :options="[
                    {
                      text: tc('yes'),
                      value: true,
                      key: true,
                    },
                    {
                      text: tc('no'),
                      value: false,
                      key: false,
                    },
                  ]"
                >
                  <template #message>
                    <div style="row-gap: 8px" class="flex flex-col">
                      {{ __t('ask_change_setting') }}
                      <MCheckbox
                        v-model:checked="formData.cleanUserConfirmationExcludedAssets"
                        size="sm"
                      >
                        {{ __t('clear_excluded_asset') }}
                      </MCheckbox>
                    </div>
                  </template>
                </ConfirmButton>
              </div>

              <FlotoFormItem
                id="ask_technician_for_reason"
                class="mt-2"
                :label="__t('ask_technician_for_reason')"
              >
                <MRadioGroup
                  v-model="formData.reasonRequired"
                  as-button
                  :options="[
                    { text: tc('yes'), value: true, key: true },
                    { text: tc('no'), value: false, key: false },
                  ]"
                  :default-value="false"
                />
              </FlotoFormItem>

              <div class="mt-2">
                <label>
                  {{ __t('excluded_assets') }}
                </label>
                <div class="mt-2 text-xs text-neutral-darker">
                  <b> {{ tc('note') }} </b>:
                  {{
                    !formData.userConformationRequired
                      ? __t('exclusion_confirmation_required')
                      : __t('exclusion_confirmation_not_required')
                  }}
                </div>
                <AssetSelectionComponent
                  v-model="formData.userConfirmationExcludedAssetIds"
                  class="mt-2"
                  scrollable
                  :fetch-fn="searchAssetFn"
                  :module-name="constants.ASSET_HARDWARE"
                  :search-bar-props="{
                    excludeSearchParams: [
                      'agent_id',
                      'agent_last_sync_date',
                      'agent_activation_status',
                    ],
                  }"
                  multiple
                />
              </div>

              <template #submit>
                <MDivider />
                <div class="flex justify-end">
                  <MButton id="update-btn" type="submit" :loading="processing">
                    {{ tc('update') }}
                  </MButton>
                  <FlotoLink
                    id="cancel-btn"
                    :to="modules.getModuleRoute('admin')"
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

        <!-- USER CONFIRMATION SETTINGS END -->

        <RecordedRdpSessionTab v-if="currentTabKey === 'recorded_rdp_sessions'" />
      </MCol>
    </MRow>
    <FlotoConfirmModal
      :open="showConfirmModal"
      @cancel="showConfirmModal = false"
      @confirm="handleReloadCertificate"
    >
      <template #icon>
        <MIcon name="exclamation-triangle" class="w-full text-primary" size="2x" />
      </template>
      <template #message>
        {{ t('confirm_reload_certificate') }}
      </template>
    </FlotoConfirmModal>
    <FlotoConfirmModal
      :open="showReloadSessionConfirmModal"
      @cancel="showReloadSessionConfirmModal = false"
      @confirm="handleReloadSession"
    >
      <template #icon>
        <MIcon name="exclamation-triangle" class="w-full text-primary" size="2x" />
      </template>
      <template #message>
        {{ t('confirm_reload_session') }}
      </template>
    </FlotoConfirmModal>
  </AdminPage>
</template>

<script setup>
import { ref, reactive, watch } from 'vue'
import CloneDeep from 'lodash/cloneDeep'

import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import constants from '@/constants'
import { useLicenseComputed } from '@/state/license/helpers'
import PasswordInput from '@/components/password-input.vue'
import ConfirmButton from '@/components/confirm-button.vue'
import ConfirmSwitch from '@/components/comfirm-switch.vue'
import AssetSelectionComponent from '@/modules/software-license/components/asset-selection-component.vue'
import RecordedRdpSessionTab from '../components/recorded-rdp-sessions/recorded-rdp-sessions.vue'
import { searchAssetsApi } from '@/modules/asset/asset-api'
import {
  buildFlatQualificationStructure,
  buildSubQueryQualificationStructure,
} from '@/data/qualification'
import { transformSearchCriteriaForServer } from '@/data/search'
import {
  getRdpConfigurationApi,
  updateRdpConfigurationApi,
  rdpConfigurationApi,
  deleteRdpAgentsApi,
  getReloadCertificateApi,
  getReloadSessionApi,
} from '../api/rdp-configuration-api'

defineOptions({ name: 'RDPConfigurationForm' })

const { t, tc, __t } = useI18n()
const modules = useModules()
const { isSaasApplication } = useLicenseComputed()

const switchSize = 'small'

const currentTabKey = ref('rdp_configuration')
const loading = ref(true)
const processing = ref(false)
const configProcessing = ref(false)
const reloadCertificateProcessing = ref(false)
const reloadSessionProcessing = ref(false)
const formData = reactive({})
const defaultData = reactive({})
const showConfirmModal = ref(false)
const showReloadSessionConfirmModal = ref(false)

watch(
  () => formData.rdpConfigType,
  (newValue) => {
    if (newValue === 'mesh_rdp') {
      formData.meshRdpConnectionType = !isSaasApplication.value
        ? formData.meshRdpConnectionType || 'local'
        : 'local'
    }
  }
)

watch(
  () => formData.connectionType,
  () => {
    if (formData.connectionType === 'repeater') {
      formData.userConformationRequired = false
    }
  }
)

function searchAssetFn(moduleName, criterias, limit, offset) {
  const searchCriterias = CloneDeep(criterias)
  if (
    formData.userConfirmationExcludedAssetIds &&
    formData.userConfirmationExcludedAssetIds.length > 0
  ) {
    const q = transformSearchCriteriaForServer(moduleName, {
      operator: { value: 'not_in' },
      paramName: 'id',
      value: formData.userConfirmationExcludedAssetIds,
      valueType: 'long',
    })
    searchCriterias.quals.push(q)
  }

  const q1 = buildFlatQualificationStructure([
    buildSubQueryQualificationStructure(undefined, 'assetId', 'agent', 'id', 'in'),
  ])

  searchCriterias.quals.push(q1)

  return searchAssetsApi(moduleName, searchCriterias, limit, offset)
}

function handleTabChange() {
  getRdpData()
}

function getRdpData() {
  getRdpConfigurationApi().then((data) => {
    Object.assign(formData, { ...data, rdpConfigType: 'mesh_rdp' })
    Object.assign(defaultData, { ...data })
    loading.value = false
  })
}

function handleBulkDelete(selectedItemIds) {
  return deleteRdpAgentsApi(selectedItemIds).then(() => {
    getRdpData()
  })
}

function handleSubmit() {
  processing.value = true
  const dataToSubmit = { ...formData }

  if (
    Boolean(formData.userConformationRequired) === Boolean(defaultData.userConformationRequired)
  ) {
    dataToSubmit.cleanUserConfirmationExcludedAssets = false
  }

  updateRdpConfigurationApi(dataToSubmit)
    .then((data) => {
      Object.assign(formData, { ...data })
      Object.assign(defaultData, { ...data })
    })
    .finally(() => (processing.value = false))
}

function handleConfigureRdp() {
  configProcessing.value = true
  rdpConfigurationApi(formData)
    .then(() => {
      configProcessing.value = false
    })
    .finally(() => (configProcessing.value = false))
}

function handleReloadCertificate() {
  reloadCertificateProcessing.value = true
  getReloadCertificateApi().finally(() => {
    reloadCertificateProcessing.value = false
    showConfirmModal.value = false
  })
}

function handleReloadSession() {
  reloadSessionProcessing.value = true
  getReloadSessionApi().finally(() => {
    reloadSessionProcessing.value = false
    showReloadSessionConfirmModal.value = false
  })
}

function handleOpenModal() {
  showConfirmModal.value = true
}

function handleOpenModalReloadSession() {
  showReloadSessionConfirmModal.value = true
}

getRdpData()
</script>
