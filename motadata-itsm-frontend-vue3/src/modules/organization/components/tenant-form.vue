<template>
  <MRow :gutter="0">
    <MCol :size="12">
      <MRow :gutter="0" class="flex-1">
        <MCol v-if="!formData.id" :size="6">
          <MRow :gutter="0">
            <MCol class="mx-2">
              <FlotoFormItem
                id="user-full-name-input"
                v-model="formData.userFullName"
                :placeholder="tc('user_full_name')"
                :label="t('user_full_name')"
                rules="required|short_text"
              />
            </MCol>
          </MRow>
        </MCol>
        <MCol v-if="!formData.id" :size="6">
          <MRow :gutter="0">
            <MCol class="mx-2">
              <FlotoFormItem
                id="user-email-input"
                v-model="formData.userEmail"
                rules="email|required"
                :placeholder="t('user_email')"
                :label="t('user_email')"
              />
            </MCol>
          </MRow>
        </MCol>
        <MCol v-if="!formData.id" :size="6">
          <MRow :gutter="0">
            <MCol class="mx-2">
              <PasswordInput
                id="password-input"
                v-model="formData.password"
                :placeholder="tc('password')"
                :label="tc('password')"
                rules="required"
              />
            </MCol>
          </MRow>
        </MCol>
        <MCol v-if="!formData.id" :size="6">
          <MRow :gutter="0">
            <MCol class="mx-2">
              <FlotoFormItem
                id="company-name-input"
                v-model="formData.companyName"
                rules="required"
                :placeholder="tc('company_name')"
                :label="tc('company_name')"
              />
            </MCol>
          </MRow>
        </MCol>
        <MCol v-if="!formData.id" :size="6">
          <MRow :gutter="0">
            <MCol class="mx-2">
              <FlotoFormItem
                id="time-zone-picker"
                v-model="formData.timezone"
                :label="tc('timezone')"
                rules="required"
              >
                <FlotoTimeZonePicker
                  v-model="formData.timezone"
                  validate-archived-value
                  :placeholder="tc('timezone')"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
        </MCol>
        <MCol v-if="!formData.id" :size="6">
          <MRow :gutter="0">
            <MCol class="mx-2">
              <FlotoFormItem
                id="contact-no"
                v-model="formData.contantNumber"
                class="ltr-field"
                :label="tc('contact_no')"
                rules="required|contact_number"
                :placeholder="tc('contact_no')"
              />
            </MCol>
          </MRow>
        </MCol>
        <MCol v-if="!formData.id" :size="6">
          <MRow :gutter="0">
            <MCol class="mx-2">
              <FlotoFormItem
                id="subdomain-input"
                v-model="formData.subdomain"
                :placeholder="t('sub_domain')"
                :label="t('sub_domain')"
                rules="short_text|required|alphanumeric|lower_case_with_numbers"
              />
            </MCol>
          </MRow>
        </MCol>
        <MCol :size="6">
          <MRow :gutter="0">
            <MCol class="mx-2">
              <FlotoFormItem
                id="preferred-url-input"
                v-model="formData.preferredUrl"
                :placeholder="tc('preferred_url')"
                :label="tc('preferred_url')"
                rules="url"
              />
            </MCol>
          </MRow>
        </MCol>
        <MCol
          v-if="
            license.userLicenseType === 'named' ||
            license.userLicenseType === 'named_and_concurrent'
          "
          :size="6"
        >
          <MRow :gutter="0">
            <MCol class="mx-2">
              <FlotoFormItem
                id="technician-count-input"
                v-model="formData.namedTechnicianCount"
                :placeholder="t('named_technician_count')"
                :label="t('named_technician_count')"
                type="number"
                :precision="0"
                :min="0"
                rules="min_value:0|required"
              >
                <template v-slot:before-input>
                  <MTooltip
                    placement="topRight"
                    class="flex justify-end"
                    :style="{ marginTop: '-19px' }"
                  >
                    <template v-slot:trigger>
                      {{
                        `${countData.availableNamedTechnicianCount || 0}/${
                          countData.totalNamedTechnicianCount || 0
                        }`
                      }}
                    </template>
                    {{ tc('available_technician_total_technician', 2) }}
                  </MTooltip>
                </template>
              </FlotoFormItem>
            </MCol>
          </MRow>
        </MCol>
        <MCol
          v-if="
            license.userLicenseType === 'concurrent' ||
            license.userLicenseType === 'named_and_concurrent'
          "
          :size="6"
        >
          <MRow :gutter="0">
            <MCol class="mx-2">
              <FlotoFormItem
                id="technician-count-input"
                v-model="formData.concurrentTechnicianCount"
                :placeholder="t('concurrent_technician_count')"
                :label="t('concurrent_technician_count')"
                type="number"
                :precision="0"
                :min="0"
                rules="min_value:0|required"
              >
                <template v-slot:before-input>
                  <MTooltip
                    placement="topRight"
                    class="flex justify-end"
                    :style="{ marginTop: '-19px' }"
                  >
                    <template v-slot:trigger>
                      {{
                        `${countData.availableConcurrentTechnicianCount || 0}/${
                          countData.totalConcurrentTechnicianCount || 0
                        } `
                      }}
                    </template>
                    {{ tc('available_technician_total_technician', 2) }}
                  </MTooltip>
                </template>
              </FlotoFormItem>
            </MCol>
          </MRow>
        </MCol>
        <MCol v-if="hasAssetModule" :size="6">
          <MRow :gutter="0">
            <MCol class="mx-2">
              <FlotoFormItem
                id="hardware-asset-count-input"
                v-model="formData.hardwareAssetCount"
                :placeholder="t('hardware_asset_count')"
                :label="t('hardware_asset_count')"
                type="number"
                :precision="0"
                :min="0"
                rules="min_value:0|required"
              >
                <template v-slot:before-input>
                  <MTooltip
                    placement="topRight"
                    class="flex justify-end"
                    :style="{ marginTop: '-19px' }"
                  >
                    <template v-slot:trigger>
                      {{
                        `${countData.availableHwAssetCount || 0}/${
                          countData.totalHwAssetCount || 0
                        }`
                      }}
                    </template>
                    {{ tc('available_hardware_asset_total_hardware_asset', 2) }}
                  </MTooltip>
                </template>
              </FlotoFormItem>
            </MCol>
          </MRow>
        </MCol>
        <MCol v-if="hasAssetModule" :size="6">
          <MRow :gutter="0">
            <MCol class="mx-2">
              <FlotoFormItem
                id="non-it-asset-count-input"
                v-model="formData.otherAssetCount"
                :placeholder="t('nonit_asset_count')"
                :label="t('nonit_asset_count')"
                type="number"
                :precision="0"
                :min="0"
                rules="min_value:0|required"
              >
                <template v-slot:before-input>
                  <MTooltip
                    placement="topRight"
                    class="flex justify-end"
                    :style="{ marginTop: '-19px' }"
                  >
                    <template v-slot:trigger>
                      {{
                        `${countData.availableOtherAssetCount || 0}/${
                          countData.totalOtherAssetCount || 0
                        }`
                      }}
                    </template>
                    {{ tc('available_nonit_asset_total_nonit_asset', 2) }}
                  </MTooltip>
                </template>
              </FlotoFormItem>
            </MCol>
          </MRow>
        </MCol>
        <MCol v-if="hasPatchModule" :size="6">
          <MRow :gutter="0">
            <MCol class="mx-2">
              <FlotoFormItem
                id="endpoints-scope-count-input"
                v-model="formData.endPointScopeCount"
                :placeholder="t('end_points_scope_count')"
                :label="t('end_points_scope_count')"
                type="number"
                :precision="0"
                :min="0"
                rules="min_value:0|required"
              >
                <template v-slot:before-input>
                  <MTooltip
                    placement="topRight"
                    class="flex justify-end"
                    :style="{ marginTop: '-19px' }"
                  >
                    <template v-slot:trigger>
                      {{
                        `${countData.availableEndpointScopeCount || 0}/${
                          countData.totalEndpointScopeCount || 0
                        }`
                      }}
                    </template>
                    {{ t('available_end_points_scope_total_end_points_scope') }}
                  </MTooltip>
                </template>
              </FlotoFormItem>
            </MCol>
          </MRow>
        </MCol>
        <MCol v-if="hasCmdbModule" :size="6">
          <MRow :gutter="0">
            <MCol class="mx-2">
              <FlotoFormItem
                id="allowed-ci-count-input"
                v-model="formData.ciCount"
                :placeholder="t('ci_count')"
                :label="t('ci_count')"
                type="number"
                :precision="0"
                :min="0"
                rules="min_value:0|required"
              >
                <template v-slot:before-input>
                  <MTooltip
                    placement="topRight"
                    class="flex justify-end"
                    :style="{ marginTop: '-19px' }"
                  >
                    <template v-slot:trigger>
                      {{ `${countData.availableCiCount || 0}/${countData.totalCiCount || 0}` }}
                    </template>
                    {{ t('available_ci_total_ci') }}
                  </MTooltip>
                </template>
              </FlotoFormItem>
            </MCol>
          </MRow>
        </MCol>
      </MRow>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import { useLicenseComputed } from '@/state/license/helpers'
import PasswordInput from '@components/password-input.vue'
import { getCountsApi } from '@modules/organization/tenant-management-api'

defineOptions({ name: 'TenantForm' })

defineProps({
  formData: { type: Object, required: true },
  resetForm: { type: Function, required: true },
})

const { t, tc } = useI18n()
const { availableModules, license } = useLicenseComputed()

const countData = ref({})

const hasAssetModule = computed(() => availableModules.value.indexOf(Constants.ASSET) >= 0)
const hasCmdbModule = computed(() => availableModules.value.indexOf(Constants.CMDB) >= 0)
const hasPatchModule = computed(() => availableModules.value.indexOf(Constants.PATCH) >= 0)

getCountsApi().then((data) => {
  countData.value = data
})
</script>
