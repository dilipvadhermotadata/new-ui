<template>
  <AdminPage remove-scroll>
    <FlotoScrollView class="ps-container" :key="currentTabKey">
      <MRow class="px-4 flex-1 mb-4" :gutter="0">
        <MCol :size="8">
          <div class="tabs flex flex-col h-100">
            <MAffix>
              <MTab v-model:activeKey="currentTabKey" size="small" class="affixed-tab bg-page">
                <MTabPane key="detail" :tab="__t('account_details')" />
                <MTabPane key="licenseInfo" :tab="__t('license_info')" />
              </MTab>
            </MAffix>
            <div class="mt-1">
              <FlotoForm
                v-if="currentTabKey === 'detail'"
                :submit-text="t('update')"
                :loading="processing"
                @submit="handleSubmit"
              >
                <MRow>
                  <MCol :size="6">
                    <FlotoFormItem
                      id="name-input"
                      v-model="data.name"
                      :label="tc('company_name')"
                      :placeholder="tc('company_name')"
                      rules="required|short_text"
                    />
                  </MCol>
                  <MCol :size="6">
                    <FlotoFormItem
                      id="email-input"
                      v-model="data.email"
                      :label="tc('email')"
                      :placeholder="tc('email')"
                      rules="required|email"
                    />
                  </MCol>
                  <MCol :size="6">
                    <FlotoFormItem
                      id="contact-number-input"
                      v-model="data.contactNumber"
                      class="ltr-field"
                      :label="tc('contact_no')"
                      :placeholder="tc('contact_no')"
                      rules="required|contact_number"
                    />
                  </MCol>

                  <MCol :size="6">
                    <FlotoFormItem
                      id="language-preference-picker"
                      :label="tc('language_preference')"
                    >
                      <FlotoLanguageSelector v-model="data.defaultLanguage" />
                    </FlotoFormItem>
                  </MCol>

                  <!-- Currency Setting Start -->

                  <MCol class="mt-2" :size="12">
                    <h6 class="text-sm font-semibold text-neutral mb-1">
                      {{ tc('currency_setting', 2) }}
                    </h6>
                    <MDivider class="mt-0 mb-0" />
                  </MCol>

                  <MCol :size="6">
                    <FlotoFormItem
                      id="currency-picker"
                      :label="tc('currency')"
                      v-model="data.currencyIds"
                      rules="required"
                    >
                      <CurrencyPicker
                        v-model="data.currencyIds"
                        multiple
                        searchable
                        show-all-currency-options
                      />
                    </FlotoFormItem>
                  </MCol>

                  <MCol :size="6">
                    <FlotoFormItem
                      id="currency-format-switch"
                      :label="tc('apply_currency_locale_format')"
                    >
                      <MSwitch
                        :checked="data.enabledCurrencyFormat"
                        size="small"
                        @change="(val) => (data.enabledCurrencyFormat = val)"
                      />
                    </FlotoFormItem>
                  </MCol>

                  <!-- Currency Setting End -->

                  <!-- Timezone Setting Start -->

                  <MCol class="mt-2" :size="12">
                    <h6 class="text-sm font-semibold text-neutral mb-1">
                      {{ t('date_time_format') }}
                    </h6>
                    <MDivider class="mt-0 mb-0" />
                  </MCol>

                  <MCol :size="6">
                    <FlotoFormItem
                      id="timezone-picker"
                      :label="tc('timezone')"
                      v-model="data.timezone"
                      rules="required"
                    >
                      <FlotoTimeZonePicker v-model="data.timezone" />
                    </FlotoFormItem>
                  </MCol>

                  <MCol :size="6">
                    <FlotoFormItem
                      rules="required"
                      v-model="data.dateTimeFormat"
                      :label="t('date_time_format')"
                    >
                      <FormatSelector v-model="data.dateTimeFormat" format="dateTime" />
                    </FlotoFormItem>
                  </MCol>

                  <MCol :size="6">
                    <FlotoFormItem
                      rules="required"
                      v-model="data.dateFormat"
                      :label="t('date_format')"
                    >
                      <FormatSelector v-model="data.dateFormat" format="date" />
                    </FlotoFormItem>
                  </MCol>
                  <MCol :size="6">
                    <FlotoFormItem
                      rules="required"
                      v-model="data.timeFormat"
                      :label="t('time_format')"
                    >
                      <FormatSelector v-model="data.timeFormat" format="time" />
                    </FlotoFormItem>
                  </MCol>

                  <!-- Timezone Setting End -->
                </MRow>
                <MDivider />
                <template #reset>
                  <FlotoLink
                    id="cancel-btn"
                    as-button
                    variant="default"
                    :to="getModuleRoute('admin')"
                  >
                    {{ t('cancel') }}
                  </FlotoLink>
                </template>
              </FlotoForm>
              <MRow v-if="currentTabKey === 'licenseInfo'">
                <MCol :size="6">
                  <div>
                    <small class="text-neutral-light">
                      {{ tc('owner') }}
                    </small>
                    <h5 class="mb-0">
                      {{ license.ownerName }}
                    </h5>
                  </div>
                </MCol>
                <MCol :size="6">
                  <div>
                    <small class="text-neutral-light">
                      {{ __t('license_type') }}
                    </small>
                    <h5 class="mb-0">
                      {{ license.plan }}
                    </h5>
                  </div>
                </MCol>
                <MCol v-if="license.issueDate" :size="6" class="my-2">
                  <div>
                    <small class="text-neutral-light">
                      {{ __t('issue_date') }}
                    </small>
                    <h5 class="mb-0">
                      {{ datetime(license.issueDate) }} <br />
                      ({{ duration(getDiff(license.issueDate)) }} {{ tc('ago') }})
                    </h5>
                  </div>
                </MCol>
                <MCol v-if="license.expiresAt" :size="6" class="my-2">
                  <div>
                    <small class="text-neutral-light">
                      {{ __t('expiry_date') }}
                    </small>
                    <h5 class="mb-0">
                      {{ datetime(license.expiresAt) }} <br />
                      ({{ tc('in') }} {{ duration(getDiff(license.expiresAt)) }})
                    </h5>
                  </div>
                </MCol>
                <MCol :size="6" class="my-2">
                  <div>
                    <small class="text-neutral-light">
                      {{ __t('user_license_type') }}
                    </small>
                    <h5 class="mb-0">
                      {{ tc(license.userLicenseType) }}
                    </h5>
                  </div>
                </MCol>
                <MCol :size="6" class="my-2">
                  <div>
                    <small class="text-neutral-light">
                      {{ __t('application_version') }}
                    </small>
                    <h5 class="mb-0">
                      {{ license.appVersion }}
                    </h5>
                  </div>
                </MCol>

                <MCol :size="6" class="my-2">
                  <div>
                    <small class="text-neutral-light">
                      {{
                        license.userLicenseType === 'named' ||
                        license.userLicenseType === 'named_and_concurrent'
                          ? license.assignedNamedTechnicianCount
                            ? __t('assigned_named_technicians')
                            : __t('allowed_named_technicians')
                          : license.assignedConcurrentTechnicianCount
                            ? __t('assigned_concurrent_technicians')
                            : __t('allowed_concurrent_technicians')
                      }}
                    </small>
                    <h5 class="mb-0">
                      <span
                        v-if="
                          license.userLicenseType === 'named' ||
                          license.userLicenseType === 'named_and_concurrent'
                        "
                        >{{ license.assignedNamedTechnicianCount || license.namedTechnician }}</span
                      >
                      <span v-else>{{
                        license.assignedConcurrentTechnicianCount || license.concurrentTechnician
                      }}</span>
                    </h5>
                  </div>
                </MCol>

                <MCol
                  v-if="license.userLicenseType === 'named_and_concurrent'"
                  :size="6"
                  class="my-2"
                >
                  <div>
                    <small class="text-neutral-light">
                      {{
                        license.assignedConcurrentTechnicianCount
                          ? __t('assigned_concurrent_technicians')
                          : __t('allowed_concurrent_technicians')
                      }}
                    </small>
                    <h5 class="mb-0">
                      <span>{{
                        license.assignedConcurrentTechnicianCount || license.concurrentTechnician
                      }}</span>
                    </h5>
                  </div>
                </MCol>

                <MCol :size="6" class="my-2">
                  <div>
                    <small class="text-neutral-light">
                      {{
                        license.userLicenseType === 'named' ||
                        license.userLicenseType === 'named_and_concurrent'
                          ? __t('used_named_technicians')
                          : __t('total_concurrent_technicians')
                      }}
                    </small>
                    <h5 class="mb-0">
                      <span
                        v-if="
                          license.userLicenseType === 'named' ||
                          license.userLicenseType === 'named_and_concurrent'
                        "
                        >{{ license.usedTechnician }}</span
                      >
                      <span v-else>{{ license.usedConcurrentTechnician }}</span>
                    </h5>
                  </div>
                </MCol>

                <MCol
                  v-if="license.userLicenseType === 'named_and_concurrent'"
                  :size="6"
                  class="my-2"
                >
                  <div>
                    <small class="text-neutral-light">
                      {{ __t('total_concurrent_technicians') }}
                    </small>
                    <h5 class="mb-0">
                      <span>{{ license.usedConcurrentTechnician }}</span>
                    </h5>
                  </div>
                </MCol>

                <MCol
                  v-if="
                    (license.userLicenseType === 'concurrent' ||
                      license.userLicenseType === 'named_and_concurrent') &&
                    Boolean(license.maxConcurrentTechnician)
                  "
                  :size="6"
                  class="my-2"
                >
                  <div>
                    <small class="text-neutral-light">
                      {{ __t('max_concurrent_technicians') }}
                    </small>
                    <h5 class="mb-0">
                      <span>{{ license.maxConcurrentTechnician }}</span>
                    </h5>
                  </div>
                </MCol>

                <template v-if="hasAssetModule">
                  <MCol v-if="license.hwAssetCount" :size="6" class="my-2">
                    <div>
                      <small class="text-neutral-light">
                        {{ __t('allowed_it_assets') }}
                      </small>
                      <h5 class="mb-0">
                        {{ license.hwAssetCount }}
                      </h5>
                    </div>
                  </MCol>
                  <MCol :size="6" class="my-2">
                    <div>
                      <small class="text-neutral-light">
                        {{ __t('used_it_assets') }}
                      </small>
                      <h5 class="mb-0">
                        {{ license.usedItAsset }}
                      </h5>
                    </div>
                  </MCol>
                  <MCol v-if="license.otherAssetCount" :size="6" class="my-2">
                    <div>
                      <small class="text-neutral-light">
                        {{ __t('allowed_non_it_assets') }}
                      </small>
                      <h5 class="mb-0">
                        {{ license.otherAssetCount }}
                      </h5>
                    </div>
                  </MCol>
                  <MCol :size="6" class="my-2">
                    <div>
                      <small class="text-neutral-light">
                        {{ __t('used_non_it_assets') }}
                      </small>
                      <h5 class="mb-0">
                        {{ license.usedNonItAsset }}
                      </h5>
                    </div>
                  </MCol>
                </template>
                <template v-if="hasCmdbModule">
                  <MCol v-if="license.ciCount" :size="6" class="my-2">
                    <div>
                      <small class="text-neutral-light">
                        {{ t('allowed_ci') }}
                      </small>
                      <h5 class="mb-0">
                        {{ license.ciCount }}
                      </h5>
                    </div>
                  </MCol>
                  <MCol :size="6" class="my-2">
                    <div>
                      <small class="text-neutral-light">
                        {{ t('used_ci') }}
                      </small>
                      <h5 class="mb-0">
                        {{ license.usedCi }}
                      </h5>
                    </div>
                  </MCol>
                </template>
                <template v-if="hasPatchModule || hasVulnModule">
                  <MCol v-if="license.endpointScopeCount" :size="6" class="my-2">
                    <div>
                      <small class="text-neutral-light">
                        {{ t('total_end_points_scope') }}
                      </small>
                      <h5 class="mb-0">
                        {{ license.endpointScopeCount }}
                      </h5>
                    </div>
                  </MCol>
                  <MCol :size="6" class="my-2">
                    <div>
                      <small class="text-neutral-light">
                        {{ t('used_end_points_scope') }}
                      </small>
                      <h5 class="mb-0">
                        {{ license.usedEndpointScope }}
                      </h5>
                    </div>
                  </MCol>
                </template>
                <template v-if="hasProjectModule && hasProjectRequesterLicense">
                  <MCol :size="6" class="my-2">
                    <div>
                      <small class="text-neutral-light">
                        {{ tc('allowed_project_requester') }}
                      </small>
                      <h5 class="mb-0">
                        {{ license.projectRequesterCount }}
                      </h5>
                    </div>
                  </MCol>
                  <MCol :size="6" class="my-2">
                    <div>
                      <small class="text-neutral-light">
                        {{ tc('used_project_requester') }}
                      </small>
                      <h5 class="mb-0">
                        {{ license.usedProjectRequesterCount }}
                      </h5>
                    </div>
                  </MCol>
                </template>
                <MCol v-if="license.noOfConcurrentRDPSessions > 0" :size="6" class="my-2">
                  <div>
                    <small class="text-neutral-light">
                      {{ tc('allowed_concurrent_rdp_sessions') }}
                    </small>
                    <h5 class="mb-0">
                      {{ license.noOfConcurrentRDPSessions }}
                    </h5>
                  </div>
                </MCol>
                <MCol v-if="license.noOfTenant >= 1" :size="6" class="my-2">
                  <div>
                    <small class="text-neutral-light">
                      {{ __t('no_of_tenant') }}
                    </small>
                    <h5 class="mb-0">
                      {{ license.noOfTenant }}
                    </h5>
                  </div>
                </MCol>
                <MCol v-if="license.noOfUsedTenant >= 1" :size="6" class="my-2">
                  <div>
                    <small class="text-neutral-light">
                      {{ __t('no_of_used_tenant') }}
                    </small>
                    <h5 class="mb-0">
                      {{ license.noOfUsedTenant }}
                    </h5>
                  </div>
                </MCol>
                <MCol v-if="license.assignedHwAssetCount" :size="6" class="my-2">
                  <div>
                    <small class="text-neutral-light">
                      {{ __t('assigned_hardware_asset_count') }}
                    </small>
                    <h5 class="mb-0">
                      {{ license.assignedHwAssetCount }}
                    </h5>
                  </div>
                </MCol>
                <MCol v-if="license.assignedOtherAssetCount" :size="6" class="my-2">
                  <div>
                    <small class="text-neutral-light">
                      {{ t('assigned_nonit_count') }}
                    </small>
                    <h5 class="mb-0">
                      {{ license.assignedOtherAssetCount }}
                    </h5>
                  </div>
                </MCol>
                <MCol v-if="license.assignedEndpointScopeCount" :size="6" class="my-2">
                  <div>
                    <small class="text-neutral-light">
                      {{ __t('assigned_endpoints_scope_count') }}
                    </small>
                    <h5 class="mb-0">
                      {{ license.assignedEndpointScopeCount }}
                    </h5>
                  </div>
                </MCol>
                <!-- <template v-if="hasVulnModule">
                <MCol v-if="license.vulnEndPointsCount" :size="6" class="my-2">
                  <div>
                    <small class="text-neutral-light">
                      {{ t('total_vuln_end_points') }}
                    </small>
                    <h5 class="mb-0">
                      {{ license.vulnEndPointsCount }}
                    </h5>
                  </div>
                </MCol>
                <MCol :size="6" class="my-2">
                  <div>
                    <small class="text-neutral-light">
                      {{ t('used_vuln_end_points') }}
                    </small>
                    <h5 class="mb-0">
                      {{ license.usedVulnEndPoints }}
                    </h5>
                  </div>
                </MCol>
              </template> -->
                <MCol v-if="license.assignedCiCount" :size="6" class="my-2">
                  <div>
                    <small class="text-neutral-light">
                      {{ __t('assigned_ci_count') }}
                    </small>
                    <h5 class="mb-0">
                      {{ license.assignedCiCount }}
                    </h5>
                  </div>
                </MCol>

                <MCol :size="12" class="mt-2">
                  <FlotoFormItem
                    read-only
                    :label="__t('activation_code')"
                    class="account-input-label mb-0"
                  >
                    <MInput id="activation-code-input" :value="activationCode">
                      <template #addonAfter>
                        <MTooltip>
                          <template #trigger>
                            <div
                              class="cursor-pointer"
                              @mouseleave="copyActivationCodeFlag = false"
                              @click="copyActivationcode"
                            >
                              <MIcon name="copy" class="action-menu-icon current-color" />
                            </div>
                          </template>
                          {{ copyActivationCodeFlag ? __t('copied') : __t('click_to_copy') }}
                        </MTooltip>
                      </template>
                    </MInput>
                  </FlotoFormItem>
                </MCol>
                <template v-if="hasAssetModule || hasPatchModule || hasCmdbModule">
                  <MCol :size="12">
                    <FlotoFormItem
                      read-only
                      :label="__t('agent_activation_code')"
                      class="account-input-label mb-0"
                    >
                      <MInput id="agent-activation-code-input" :value="agentActivationCode">
                        <template #addonAfter>
                          <MTooltip>
                            <template #trigger>
                              <div
                                class="cursor-pointer"
                                @click="copyAgentActivationcode"
                                @mouseleave="copyAgentActivationCodeFlag = false"
                              >
                                <MIcon name="copy" class="action-menu-icon current-color" />
                              </div>
                            </template>
                            {{ copyAgentActivationCodeFlag ? __t('copied') : __t('click_to_copy') }}
                          </MTooltip>
                        </template>
                      </MInput>
                    </FlotoFormItem>
                  </MCol>
                </template>
                <template v-if="hasAssetModule || hasCmdbModule">
                  <MCol :size="12" class="my-2">
                    <FlotoFormItem
                      read-only
                      :label="__t('mobile_agent_activation_code')"
                      class="account-input-label mb-0"
                    >
                      <MInput
                        id="mobile-agent-activation-code-input"
                        :value="mobileAgentActivationCode"
                      >
                        <template #addonAfter>
                          <MTooltip>
                            <template #trigger>
                              <div
                                class="cursor-pointer"
                                @click="copyMobileAgentActivationcode"
                                @mouseleave="copyMobileAgentActivationCodeFlag = false"
                              >
                                <MIcon name="copy" class="action-menu-icon current-color" />
                              </div>
                            </template>
                            {{
                              copyMobileAgentActivationCodeFlag
                                ? __t('copied')
                                : __t('click_to_copy')
                            }}
                          </MTooltip>
                        </template>
                      </MInput>
                    </FlotoFormItem>
                  </MCol>
                </template>
                <MCol :size="12">
                  <FlotoFormItem
                    read-only
                    :label="__t('ui_revision')"
                    class="account-input-label mb-0"
                  >
                    <MInput id="ui-revision-input" :value="versionInfo.shortHash">
                      <template #addonAfter>
                        <MTooltip>
                          <template #trigger>
                            <div
                              class="cursor-pointer"
                              @click="copyFrontendVersion"
                              @mouseleave="frontendVersionCopy = false"
                            >
                              <MIcon name="copy" class="action-menu-icon current-color" />
                            </div>
                          </template>
                          {{ frontendVersionCopy ? __t('copied') : __t('click_to_copy') }}
                        </MTooltip>
                      </template>
                    </MInput>
                  </FlotoFormItem>
                </MCol>
                <MCol :size="12">
                  <FlotoFormItem
                    read-only
                    :label="__t('main_server_build')"
                    class="account-input-label mb-0"
                  >
                    <MInput id="main-server-build-input" :value="mainServerBuild">
                      <template #addonAfter>
                        <MTooltip>
                          <template #trigger>
                            <div
                              class="cursor-pointer"
                              @click="copyMainServerbuild"
                              @mouseleave="copyMainServerBuildFlag = false"
                            >
                              <MIcon name="copy" class="action-menu-icon current-color" />
                            </div>
                          </template>
                          {{ copyMainServerBuildFlag ? __t('copied') : __t('click_to_copy') }}
                        </MTooltip>
                      </template>
                    </MInput>
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </div>
          </div>
        </MCol>
      </MRow>
    </FlotoScrollView>
  </AdminPage>
</template>

<script setup>
import { ref, computed, watch, reactive } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import CloneDeep from 'lodash/cloneDeep'
import { getDiff } from '@utils/due-by'
import datetime from '@/filters/datetime'
import duration from '@/filters/duration'
import api from '@api'
import { useOrganizationComputed, useOrganizationMethods } from '@/state/organization/helpers'
import { getOrganizationApi, getReleaseVersionApi } from '@/state/organization/api'
import { useLicenseComputed } from '@/state/license/helpers'
import { copyToClipboard } from '@utils/copy-to-clipboard'
import { useModules } from '@/composables/useModules'
import CurrencyPicker from '@components/data-picker/currency-picker.vue'
import FormatSelector from '@components/date-format/format-selector.vue'

defineOptions({ name: 'Account' })

const { t, tc, __t } = useI18n()
const { organization } = useOrganizationComputed()
const { updateOrganization, fetchOrganization } = useOrganizationMethods()
const { license, availableModules, hasProjectRequesterLicense } = useLicenseComputed()
const { getModuleRoute } = useModules()

const processing = ref(false)
const currentTabKey = ref('detail')
const data = reactive({})
const activationCode = ref('')
const agentActivationCode = ref('')
const mobileAgentActivationCode = ref('')
const copyActivationCodeFlag = ref(false)
const copyAgentActivationCodeFlag = ref(false)
const copyMobileAgentActivationCodeFlag = ref(false)
const mainServerBuild = ref('')
const copyMainServerBuildFlag = ref(false)
const frontendVersionCopy = ref(false)

const versionInfo = computed(() => {
  try {
    return JSON.parse(import.meta.env.VITE_APP_VERSION)
  } catch {
    return {}
  }
})

const hasAssetModule = computed(() => {
  return (availableModules.value || []).indexOf(Constants.ASSET) >= 0
})

const hasPatchModule = computed(() => {
  return (availableModules.value || []).indexOf(Constants.PATCH) >= 0
})

const hasCmdbModule = computed(() => {
  return (availableModules.value || []).indexOf(Constants.CMDB) >= 0
})

const hasProjectModule = computed(() => {
  return (availableModules.value || []).indexOf(Constants.PROJECT) >= 0
})

const hasVulnModule = computed(() => {
  return (availableModules.value || []).indexOf(Constants.VULN) >= 0
})

watch(
  organization,
  (newValue) => {
    Object.assign(data, CloneDeep(newValue))
  },
  { deep: true, immediate: true }
)

function handleSubmit() {
  processing.value = true
  updateOrganization(data).finally(() => (processing.value = false))
}

function getActivationCode() {
  return api.get('/public/activationcode').then((res) => {
    activationCode.value = res.activationKey
  })
}

function getAgentActivationCodeFn() {
  return getOrganizationApi().then((res) => {
    agentActivationCode.value = res.agentActivationCode
    mobileAgentActivationCode.value = res.mobileAgentActivationCode
  })
}

function getReleaseVersion() {
  return getReleaseVersionApi().then((res) => {
    mainServerBuild.value = res.mainServerBuild
  })
}

function copyActivationcode() {
  copyToClipboard(activationCode.value)
  copyActivationCodeFlag.value = true
}

function copyAgentActivationcode() {
  copyToClipboard(agentActivationCode.value)
  copyAgentActivationCodeFlag.value = true
}

function copyMobileAgentActivationcode() {
  copyToClipboard(mobileAgentActivationCode.value)
  copyMobileAgentActivationCodeFlag.value = true
}

function copyMainServerbuild() {
  copyToClipboard(mainServerBuild.value)
  copyMainServerBuildFlag.value = true
}

function copyFrontendVersion() {
  copyToClipboard(versionInfo.value.shortHash)
  frontendVersionCopy.value = true
}

// created() logic — top-level
fetchOrganization({ force: true })
getActivationCode()
getAgentActivationCodeFn()
getReleaseVersion()
</script>
