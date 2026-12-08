<template>
  <div class="h-full switch-form mt-2">
    <template v-if="hasRequestModule">
      <h6>{{ tc('request') }}</h6>
      <MDivider class="mt-0" />
      <FlotoFormItem
        v-if="hasRequestModule"
        class="switch-form-item"
        :label="__t('allow_requester_to_create_incident', 2)"
      >
        <MSwitch
          id="allow-requester-to-create-incident"
          :checked="formData.allowRequesterToCreateIncidents"
          :size="switchSize"
          @change="handleAllowRequesterToCreateIncidentsChange"
        />
      </FlotoFormItem>
      <FlotoFormItem
        v-if="hasRequestModule && formData.allowRequesterToCreateIncidents"
        class="switch-form-item"
        :label="__t('allow_guest_to_report')"
      >
        <MSwitch
          id="allow-guest-to-report"
          :checked="formData.allowGuestToReportRequest"
          :size="switchSize"
          @change="
            (v) => {
              formData.allowGuestToReportRequest = v
            }
          "
        />
      </FlotoFormItem>
      <FlotoFormItem
        v-if="hasRequestModule"
        class="switch-form-item"
        :label="__t('allow_requester_to_request_incident_behalf_of_other_requester')"
      >
        <MSwitch
          id="allow-requester-to-request-incident-behalf"
          :checked="formData.allowRequesterToCreateIncidentBehalfOfOtherRequester"
          :size="switchSize"
          @change="
            (v) => {
              formData.allowRequesterToCreateIncidentBehalfOfOtherRequester = v
            }
          "
        />
      </FlotoFormItem>
      <FlotoFormItem
        v-if="hasRequestModule"
        class="switch-form-item"
        :label="__t('allow_requester_to_view_request_due_by', 2)"
      >
        <MSwitch
          id="allow-requester-to-view-request-due-by"
          :checked="formData.allowRequestDueBy"
          :size="switchSize"
          @change="
            (v) => {
              formData.allowRequestDueBy = v
            }
          "
        />
      </FlotoFormItem>
      <FlotoFormItem
        v-if="hasRequestModule"
        class="switch-form-item"
        :label="__t('allow_requester_to_access_solution')"
      >
        <MSwitch
          id="allow-requester-to-access-solution"
          :checked="formData.allowRequesterToAccessSolution"
          :size="switchSize"
          @change="
            (v) => {
              formData.allowRequesterToAccessSolution = v
            }
          "
        />
      </FlotoFormItem>
      <FlotoFormItem
        v-if="hasRequestModule"
        class="switch-form-item"
        :label="__t('allow_requester_to_close_request')"
      >
        <MSwitch
          id="allow-requester-to-close-request"
          :checked="formData.allowToCloseReq"
          :size="switchSize"
          @change="
            (v) => {
              formData.allowToCloseReq = v
            }
          "
        />
      </FlotoFormItem>
      <FlotoFormItem
        v-if="hasRequestModule"
        class="switch-form-item"
        :label="__t('allow_requester_to_submit_feedback')"
      >
        <MSwitch
          id="allow-requester-to-submit-feedback"
          :checked="formData.allowRequesterToSubmitFeedback"
          :size="switchSize"
          @change="
            (v) => {
              formData.allowRequesterToSubmitFeedback = v
            }
          "
        />
      </FlotoFormItem>
      <FlotoFormItem
        v-if="hasRequestModule"
        class="switch-form-item"
        :label="__t('mandate_comment_to_reopen_request', 2)"
      >
        <MSwitch
          id="mandate-comment-to-reopen-request"
          :checked="formData.mandateCommentToReopenRequest"
          :size="switchSize"
          @change="
            (v) => {
              formData.mandateCommentToReopenRequest = v
            }
          "
        />
      </FlotoFormItem>
      <FlotoFormItem
        v-if="hasRequestModule"
        class="switch-form-item"
        :label="__t('allow_requester_to_reopen_resolved_request')"
      >
        <MSwitch
          id="allow-requester-to-reopen-resolved-request"
          :checked="formData.allowToReopenResolvedReq"
          :size="switchSize"
          @change="
            (v) => {
              formData.allowToReopenResolvedReq = v
            }
          "
        />
      </FlotoFormItem>
      <FlotoFormItem
        v-if="hasRequestModule && formData.allowToReopenResolvedReq"
        id="grace-period-radio"
        class="!px-8"
        :label="__t('grace_period')"
      >
        <MRadioGroup v-model="formData.resolvedGraceTimeType" :options="requestReopenTypeOptions" />
      </FlotoFormItem>
      <FlotoFormItem
        v-if="formData.allowToReopenResolvedReq && formData.resolvedGraceTimeType === 'days'"
        id="no-of-days-input-2"
        v-model="formData.resolvedGraceTime"
        class="!px-8"
        :label="__t('no_of_days')"
        :placeholder="__t('no_of_days')"
        style="width: 50%"
        type="number"
        :precision="0"
        rules="numeric|nonzero|min_value:1|max_value:365"
      />
      <FlotoFormItem
        v-if="hasRequestModule"
        class="switch-form-item"
        :label="__t('allow_requester_to_reopen_closed_request')"
      >
        <MSwitch
          id="allow-requester-to-reopen-closed-request"
          :checked="formData.allowToReopenClosedReq"
          :size="switchSize"
          @change="
            (v) => {
              formData.allowToReopenClosedReq = v
            }
          "
        />
      </FlotoFormItem>
      <FlotoFormItem
        v-if="hasRequestModule && formData.allowToReopenClosedReq"
        id="grace-period"
        class="!px-8"
        :label="__t('grace_period')"
      >
        <MRadioGroup v-model="formData.closedGraceTimeType" :options="requestReopenTypeOptions" />
      </FlotoFormItem>
      <FlotoFormItem
        v-if="formData.allowToReopenClosedReq && formData.closedGraceTimeType === 'days'"
        id="no-of-days-input"
        v-model="formData.closedGraceTime"
        class="!px-8"
        :label="__t('no_of_days')"
        :placeholder="__t('no_of_days')"
        style="width: 50%"
        type="number"
        :precision="0"
        rules="numeric|nonzero|min_value:1|max_value:365"
      />
      <FlotoFormItem
        v-if="hasRequestModule"
        class="switch-form-item"
        :label="__t('allow_requester_to_view_audit_trail')"
      >
        <MSwitch
          id="allow-requester-to-view-audit-trail"
          :checked="formData.allowRequesterToViewAuditTrail"
          :size="switchSize"
          @change="
            (v) => {
              formData.allowRequesterToViewAuditTrail = v
            }
          "
        />
      </FlotoFormItem>
      <FlotoFormItem
        v-if="hasRequestModule"
        rules="required"
        :model-value="formData.requestAccessScopes"
      >
        <template v-slot:label>
          <div class="flex items-center">
            <label>{{ tc('requester_ticket_visibility') }}</label>
            <MTooltip>
              <template v-slot:trigger>
                <MIcon class="text-primary mx-1" name="info-circle" size="lg" />
              </template>
              {{ tc('controls_whether_requester_can_view_requests_of_other_requesters') }}
            </MTooltip>
          </div>
        </template>
        <FlotoDropdownPicker
          v-model="formData.requestAccessScopes"
          :options="requesterTicketVisibilityOptions"
          as-input
          :allow-clear="false"
          multiple
          style="width: 50%"
        />
      </FlotoFormItem>
    </template>
    <template v-if="hasServiceCatalogModule">
      <h6>
        {{ tc('service_catalog') }}
      </h6>
      <MDivider class="mt-0" />
      <FlotoFormItem
        v-if="hasServiceCatalogModule"
        class="switch-form-item"
        :label="__t('allow_requester_access_service_catalog')"
      >
        <MSwitch
          id="allow-requester-access-service-catalog"
          :checked="formData.allowRequesterToAccessServiceRequest"
          :size="switchSize"
          @change="handleAllowRequesterToAccessServiceRequestChange"
        />
      </FlotoFormItem>
      <FlotoFormItem
        v-if="hasServiceCatalogModule && formData.allowRequesterToAccessServiceRequest"
        class="switch-form-item"
        :label="__t('allow_guest_to_request_for_service')"
      >
        <MSwitch
          id="allow-guest-to-request-for-service"
          :checked="formData.allowGuestRequestersToRequestForService"
          :size="switchSize"
          @change="
            (v) => {
              formData.allowGuestRequestersToRequestForService = v
            }
          "
        />
      </FlotoFormItem>
      <FlotoFormItem
        v-if="hasServiceCatalogModule"
        class="switch-form-item"
        :label="__t('allow_requester_to_request_service_behalf_of_other_requester')"
      >
        <MSwitch
          id="allow-requester-to-request-service-behalf"
          :checked="formData.allowRequesterToCreateRequestBehalfOfOtherRequester"
          :size="switchSize"
          @change="
            (v) => {
              formData.allowRequesterToCreateRequestBehalfOfOtherRequester = v
            }
          "
        />
      </FlotoFormItem>
    </template>
    <template v-if="hasChangeModule">
      <h6>{{ tc('change') }}</h6>
      <MDivider class="mt-0" />
      <FlotoFormItem
        v-if="hasChangeModule"
        class="switch-form-item"
        :label="__t('allow_requester_to_access_my_changes')"
      >
        <MSwitch
          id="allow-requester-to-access-my-changes"
          :checked="formData.allowReqToAccessMyChanges"
          :size="switchSize"
          @change="
            (v) => {
              formData.allowReqToAccessMyChanges = v
            }
          "
        />
      </FlotoFormItem>
    </template>
    <template v-if="(hasRequestModule && hasAssetModule) || hasAssetModule">
      <h6>{{ tc('asset') }}</h6>
      <MDivider class="mt-0" />
      <FlotoFormItem
        v-if="hasAssetModule"
        class="switch-form-item"
        :label="__t('allow_requester_access_my_assets')"
      >
        <MSwitch
          id="allow-requester-access-my-assets"
          :checked="formData.allowReqToAccessMyAsset"
          :size="switchSize"
          @change="
            (v) => {
              formData.allowReqToAccessMyAsset = v
            }
          "
        />
      </FlotoFormItem>
      <FlotoFormItem
        v-if="hasAssetModule && formData.allowReqToAccessMyAsset"
        class="switch-form-item"
        :label="__t('allow_requester_to_view_barcode_and_qr_code')"
      >
        <MSwitch
          id="allow-requester-to-view-barcode-and-qr-code"
          :checked="formData.allowRequesterToViewBarcodeAndQRCode"
          :size="switchSize"
          @change="
            (v) => {
              formData.allowRequesterToViewBarcodeAndQRCode = v
            }
          "
        />
      </FlotoFormItem>
      <FlotoFormItem
        v-if="hasRequestModule && hasAssetModule"
        class="switch-form-item"
        :label="__t('allow_requester_link_asset')"
      >
        <MSwitch
          id="allow-requester-link-asset"
          :checked="formData.allowToLinkAsset"
          :size="switchSize"
          @change="
            resetForm({
              ...formData,
              allowToLinkAsset: $event,
              allowToLinkOthersAsset: false,
              autoLinkRequesterAsset: false,
            })
          "
        />
      </FlotoFormItem>
      <FlotoFormItem
        v-if="hasAssetModule && hasRequestModule && formData.allowToLinkAsset"
        class="switch-form-item"
        :label="__t('allow_requester_access_other_assets')"
      >
        <MSwitch
          id="allow-requester-access-other-assets"
          :checked="formData.allowToLinkOthersAsset"
          :size="switchSize"
          @change="
            (v) => {
              formData.allowToLinkOthersAsset = v
            }
          "
        />
      </FlotoFormItem>
      <FlotoFormItem
        v-if="hasAssetModule && hasRequestModule && formData.allowToLinkAsset"
        class="switch-form-item"
        :label="__t('auto_link_requester_assets')"
      >
        <MSwitch
          id="auto-link-requester-assets"
          :checked="formData.autoLinkRequesterAsset"
          :size="switchSize"
          @change="
            (v) => {
              formData.autoLinkRequesterAsset = v
            }
          "
        />
      </FlotoFormItem>
    </template>
    <template v-if="(hasRequestModule && hasCmdbModule) || hasCmdbModule">
      <h6>{{ tc('cmdb') }}</h6>
      <MDivider class="mt-0" />
      <FlotoFormItem
        v-if="hasCmdbModule"
        class="switch-form-item"
        :label="__t('allow_requester_access_my_ci')"
      >
        <MSwitch
          id="allow-requester-access-my-ci"
          :checked="formData.allowReqToAccessMyCi"
          :size="switchSize"
          @change="
            (v) => {
              formData.allowReqToAccessMyCi = v
            }
          "
        />
      </FlotoFormItem>
      <FlotoFormItem
        v-if="hasRequestModule && hasCmdbModule"
        class="switch-form-item"
        :label="__t('allow_requester_link_ci')"
      >
        <MSwitch
          id="allow-requester-link-ci"
          :checked="formData.allowToLinkCi"
          :size="switchSize"
          @change="
            resetForm({
              ...formData,
              allowToLinkCi: $event,
              allowToLinkOthersCi: false,
              autoLinkRequesterCi: false,
            })
          "
        />
      </FlotoFormItem>
      <FlotoFormItem
        v-if="hasRequestModule && hasCmdbModule && formData.allowToLinkCi"
        class="switch-form-item"
        :label="__t('allow_requester_access_other_ci')"
      >
        <MSwitch
          id="allow-requester-access-other-ci"
          :checked="formData.allowToLinkOthersCi"
          :size="switchSize"
          @change="
            (v) => {
              formData.allowToLinkOthersCi = v
            }
          "
        />
      </FlotoFormItem>
      <FlotoFormItem
        v-if="hasRequestModule && hasCmdbModule && formData.allowToLinkCi"
        class="switch-form-item"
        :label="__t('auto_link_requester_ci')"
      >
        <MSwitch
          id="auto-link-requester-ci"
          :checked="formData.autoLinkRequesterCi"
          :size="switchSize"
          @change="
            (v) => {
              formData.autoLinkRequesterCi = v
            }
          "
        />
      </FlotoFormItem>
    </template>
    <template v-if="hasRequestModule || hasAssetModule">
      <h6>{{ tc('knowledge') }}</h6>
      <MDivider class="mt-0" />
      <FlotoFormItem
        v-if="hasRequestModule || hasAssetModule"
        class="switch-form-item"
        :label="__t('allow_requester_access_knowledge')"
      >
        <MSwitch
          id="allow-requester-access-knowledge"
          :checked="formData.allowRequesterToAccessKB"
          :size="switchSize"
          @change="
            (v) => {
              formData.allowRequesterToAccessKB = v
            }
          "
        />
      </FlotoFormItem>
      <FlotoFormItem
        v-if="hasRequestModule"
        class="switch-form-item"
        :label="__t('show_related_knowledge')"
      >
        <MSwitch
          id="show-related-knowledge"
          :checked="formData.showRelatedKnowledge"
          :size="switchSize"
          @change="
            (v) => {
              formData.showRelatedKnowledge = v
            }
          "
        />
      </FlotoFormItem>
    </template>
    <template v-if="hasRequestModule || hasAssetModule">
      <h6>{{ tc('approval') }}</h6>
      <MDivider class="mt-0" />
      <FlotoFormItem
        v-if="hasRequestModule || hasAssetModule"
        class="switch-form-item"
        :label="__t('allow_requester_access_my_approvals')"
      >
        <MSwitch
          id="allow-requester-access-my-approvals"
          :checked="formData.allowRequesterToAccessMyApprovals"
          :size="switchSize"
          @change="
            (v) => {
              formData.allowRequesterToAccessMyApprovals = v
            }
          "
        />
      </FlotoFormItem>
      <FlotoFormItem
        v-if="hasRequestModule"
        class="switch-form-item"
        :label="__t('show_approvals_tab_in_support_portal')"
      >
        <MSwitch
          id="show-approvals-tab-in-support-portal"
          :checked="formData.allowRequesterToAccestTicketApprovalTab"
          :size="switchSize"
          @change="
            (v) => {
              formData.allowRequesterToAccestTicketApprovalTab = v
            }
          "
        />
      </FlotoFormItem>
    </template>
    <template v-if="hasRequestModule">
      <h6>{{ tc('digital_signature') }}</h6>
      <MDivider class="mt-0" />
      <FlotoFormItem
        v-if="hasRequestModule"
        class="switch-form-item"
        :label="__t('show_signature_tab_in_support_portal')"
      >
        <MSwitch
          id="show-signature-tab-in-support-portal"
          :checked="formData.allowRequesterToAccestTicketSignatureTab"
          :size="switchSize"
          @change="
            (v) => {
              formData.allowRequesterToAccestTicketSignatureTab = v
            }
          "
        />
      </FlotoFormItem>
    </template>
    <h6>{{ tc('user') }}</h6>
    <MDivider class="mt-0" />
    <FlotoFormItem class="switch-form-item" :label="__t('allow_self_registration')">
      <MSwitch
        id="allow-self-registration"
        :checked="formData.allowSelfRegistration"
        :size="switchSize"
        @change="
          (v) => {
            formData.allowSelfRegistration = v
          }
        "
      />
    </FlotoFormItem>
    <FlotoFormItem
      v-if="formData.allowSelfRegistration"
      id="registration-type"
      class="!px-8"
      :label="__t('registration_type')"
    >
      <MRadioGroup v-model="formData.selfRegistrationType" :options="selfRegistrationTypeOptions" />
    </FlotoFormItem>
    <FlotoFormItem
      v-if="formData.allowSelfRegistration && formData.selfRegistrationType === 'set_of_domain'"
      id="domain"
      class="!px-8"
      :label="tc('domain', 2)"
      :model-value="formData.domains"
      rules="required"
    >
      <FlotoTagsPicker v-model="formData.domains" type="domain" variant="neutral-lighter" />
    </FlotoFormItem>
  </div>
</template>

<script setup>
import { computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useLicenseComputed } from '@/state/license/helpers'
import Constants from '@/constants'

defineOptions({ name: 'SupportPortalConfigFormFields' })

const props = defineProps({
  formData: {
    type: Object,
    default() {
      return {}
    },
  },
  resetForm: {
    type: Function,
    default() {
      return {}
    },
  },
})

const { tc, __t } = useI18n()
const { availableModules: availableModulesInLicense } = useLicenseComputed()

const switchSize = 'small'

// Server returns a null grace time type for "unlimited", which would leave the radio
// group with nothing selected once the reopen toggle is turned back on.
watch(
  () => [props.formData.allowToReopenResolvedReq, props.formData.allowToReopenClosedReq],
  () => {
    if (
      props.formData.allowToReopenResolvedReq &&
      props.formData.resolvedGraceTimeType !== 'days'
    ) {
      props.formData.resolvedGraceTimeType = 'unlimited'
    }
    if (props.formData.allowToReopenClosedReq && props.formData.closedGraceTimeType !== 'days') {
      props.formData.closedGraceTimeType = 'unlimited'
    }
  },
  { immediate: true }
)

const hasRequestModule = computed(
  () => (availableModulesInLicense.value || []).indexOf(Constants.REQUEST) >= 0
)
const hasServiceCatalogModule = computed(
  () => (availableModulesInLicense.value || []).indexOf(Constants.SERVICE_CATALOG) >= 0
)
const hasAssetModule = computed(
  () => (availableModulesInLicense.value || []).indexOf(Constants.ASSET) >= 0
)
const hasCmdbModule = computed(
  () => (availableModulesInLicense.value || []).indexOf(Constants.CMDB) >= 0
)
const hasChangeModule = computed(
  () => (availableModulesInLicense.value || []).indexOf(Constants.CHANGE) >= 0
)

const selfRegistrationTypeOptions = computed(() => [
  { text: __t('allow_everyone'), value: 'allow_everyone' },
  { text: __t('set_of_domain'), value: 'set_of_domain' },
])

const requestReopenTypeOptions = computed(() => [
  { text: __t('unlimited'), value: 'unlimited' },
  { text: __t('days'), value: 'days' },
])

const requesterTicketVisibilityOptions = computed(() => [
  { text: __t('my_requests'), value: 'my_requests' },
  { text: __t('group_requests'), value: 'group_requests' },
])

function handleAllowRequesterToCreateIncidentsChange(change) {
  if (change === false) {
    props.resetForm({
      ...props.formData,
      allowRequesterToCreateIncidents: change,
      allowGuestToReportRequest: change,
    })
  } else {
    props.formData.allowRequesterToCreateIncidents = change
  }
}

function handleAllowRequesterToAccessServiceRequestChange(change) {
  if (change === false) {
    props.resetForm({
      ...props.formData,
      allowRequesterToAccessServiceRequest: change,
      allowGuestRequestersToRequestForService: change,
    })
  } else {
    props.formData.allowRequesterToAccessServiceRequest = change
  }
}
</script>
