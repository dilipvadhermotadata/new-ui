<template>
  <MRow>
    <MCol>
      <FlotoFormItem :label="__t('multi_approval_decision_type')">
        <MRadioGroup v-model="settings.approvalType" as-button :options="approvalTypeOptions" />
      </FlotoFormItem>
      <div class="my-4">
        <MSwitch
          :checked="settings.allowToCreateManualApproval"
          size="small"
          class="mx-2"
          @change="settings.allowToCreateManualApproval = $event"
        />
        {{ __t('allow_to_create') }}
      </div>
      <div class="my-4">
        <MSwitch
          :checked="settings.noteRequiredToReject"
          size="small"
          class="mx-2"
          @change="settings.noteRequiredToReject = $event"
        />
        {{ __t('note_required') }}
      </div>
      <div class="my-4">
        <MSwitch
          :checked="settings.allowAddNoteOnApprovingRejectingApproval"
          size="small"
          class="mx-2"
          @change="settings.allowAddNoteOnApprovingRejectingApproval = $event"
        />
        {{ __t('allow_user_to_add_quick_note_while_approving_rejecting_approval') }}
      </div>
      <div class="my-4">
        <MSwitch
          :checked="settings.skipRequesterAsApprover"
          size="small"
          class="mx-2"
          @change="settings.skipRequesterAsApprover = $event"
        />
        {{ __t('skip_approval_in_case_requester_is_also_the_approver') }}
      </div>
      <div v-if="isServiceRequestAvailable" class="my-4">
        <MSwitch
          :checked="settings.allowToUpdateSRFieldAfterApproval"
          size="small"
          class="mx-2"
          @change="settings.allowToUpdateSRFieldAfterApproval = $event"
        />
        {{ __t('allow_user_to_update_service_request_fields_after_approval') }}
      </div>
      <div class="my-4">
        <MSwitch
          :checked="settings.responseRequiredFromAllApprovers"
          size="small"
          class="mx-2"
          @change="handleResponseRequiredChange"
        />
        {{ __t('response_required_from_all_approvers') }}
      </div>
      <MRow v-if="settings.responseRequiredFromAllApprovers">
        <MCol :size="6">
          <FlotoFormItem
            id="decision-type-picker"
            v-model="settings.decisionTypesForResponseRequiredFromAllApprovers"
            :label="__t('decision_type')"
            rules="required|nonzero"
          >
            <FlotoDropdownPicker
              v-model="settings.decisionTypesForResponseRequiredFromAllApprovers"
              :options="options"
              multiple
              as-input
              searchable
            />
          </FlotoFormItem>
        </MCol>
      </MRow>

      <MDivider />
      <MRow v-if="isRequestAvailable">
        <MCol :size="12">
          <h5 class="text-neutral">
            {{ __t('change_status', { resource: tc('request') }) }}
          </h5>
        </MCol>
        <MCol :size="3">
          <FlotoFormItem :label="__t('when_ask')">
            <FlotoStatusPicker
              v-model="settings.requestStatus"
              :excluded-status="['resolved', 'closed']"
              :module-name="Constants.REQUEST"
              as-input
            />
          </FlotoFormItem>
        </MCol>
        <MCol :size="3">
          <FlotoFormItem :label="__t('when_approved')">
            <FlotoStatusPicker
              v-model="settings.requestApprovedStatus"
              :excluded-status="['resolved', 'closed']"
              :module-name="Constants.REQUEST"
              as-input
            />
          </FlotoFormItem>
        </MCol>
        <MCol :size="3">
          <FlotoFormItem :label="__t('when_rejected')">
            <FlotoStatusPicker
              v-model="settings.requestRejectedStatus"
              :excluded-status="['resolved', 'closed']"
              :module-name="Constants.REQUEST"
              as-input
            />
          </FlotoFormItem>
        </MCol>
        <MCol :size="3">
          <FlotoFormItem :label="__t('when_referred_back')">
            <FlotoStatusPicker
              v-model="settings.requestReferredBackStatus"
              :excluded-status="['resolved', 'closed']"
              :module-name="Constants.REQUEST"
              as-input
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MRow v-if="isProblemAvailable">
        <MCol :size="12">
          <h5 class="text-neutral">
            {{ __t('change_status', { resource: tc('problem') }) }}
          </h5>
        </MCol>
        <MCol :size="3">
          <FlotoFormItem :label="__t('when_ask')">
            <FlotoStatusPicker
              v-model="settings.problemStatus"
              :excluded-status="['resolved', 'closed']"
              :module-name="Constants.PROBLEM"
              as-input
            />
          </FlotoFormItem>
        </MCol>
        <MCol :size="3">
          <FlotoFormItem :label="__t('when_approved')">
            <FlotoStatusPicker
              v-model="settings.problemApprovedStatus"
              :excluded-status="['resolved', 'closed']"
              :module-name="Constants.PROBLEM"
              as-input
            />
          </FlotoFormItem>
        </MCol>
        <MCol :size="3">
          <FlotoFormItem :label="__t('when_rejected')">
            <FlotoStatusPicker
              v-model="settings.problemRejectedStatus"
              :excluded-status="['resolved', 'closed']"
              :module-name="Constants.PROBLEM"
              as-input
            />
          </FlotoFormItem>
        </MCol>
        <MCol :size="3">
          <FlotoFormItem :label="__t('when_referred_back')">
            <FlotoStatusPicker
              v-model="settings.problemReferredBackStatus"
              :excluded-status="['resolved', 'closed']"
              :module-name="Constants.PROBLEM"
              as-input
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MRow v-if="isAssetAvailable">
        <MCol :size="12">
          <h5 class="text-neutral">
            {{ __t('change_status', { resource: tc('asset') }) }}
          </h5>
        </MCol>
        <MCol :size="3">
          <FlotoFormItem :label="__t('when_ask')">
            <FlotoStatusPicker
              v-model="settings.assetStatus"
              :excluded-status="['resolved', 'closed']"
              :module-name="Constants.ASSET"
              as-input
            />
          </FlotoFormItem>
        </MCol>
        <MCol :size="3">
          <FlotoFormItem :label="__t('when_approved')">
            <FlotoStatusPicker
              v-model="settings.assetApprovedStatus"
              :excluded-status="['resolved', 'closed']"
              :module-name="Constants.ASSET"
              as-input
            />
          </FlotoFormItem>
        </MCol>
        <MCol :size="3">
          <FlotoFormItem :label="__t('when_rejected')">
            <FlotoStatusPicker
              v-model="settings.assetRejectedStatus"
              :excluded-status="['resolved', 'closed']"
              :module-name="Constants.ASSET"
              as-input
            />
          </FlotoFormItem>
        </MCol>
        <MCol :size="3">
          <FlotoFormItem :label="__t('when_referred_back')">
            <FlotoStatusPicker
              v-model="settings.assetReferredBackStatus"
              :excluded-status="['resolved', 'closed']"
              :module-name="Constants.ASSET"
              as-input
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MRow v-if="isCiAvailable">
        <MCol :size="12">
          <h5 class="text-neutral">
            {{ __t('change_status', { resource: tc('ci') }) }}
          </h5>
        </MCol>
        <MCol :size="3">
          <FlotoFormItem :label="__t('when_ask')">
            <FlotoStatusPicker
              v-model="settings.ciStatus"
              :excluded-status="['resolved', 'closed']"
              :module-name="Constants.CMDB"
              as-input
            />
          </FlotoFormItem>
        </MCol>
        <MCol :size="3">
          <FlotoFormItem :label="__t('when_approved')">
            <FlotoStatusPicker
              v-model="settings.ciApprovedStatus"
              :excluded-status="['resolved', 'closed']"
              :module-name="Constants.CMDB"
              as-input
            />
          </FlotoFormItem>
        </MCol>
        <MCol :size="3">
          <FlotoFormItem :label="__t('when_rejected')">
            <FlotoStatusPicker
              v-model="settings.ciRejectedStatus"
              :excluded-status="['resolved', 'closed']"
              :module-name="Constants.CMDB"
              as-input
            />
          </FlotoFormItem>
        </MCol>
        <MCol :size="3">
          <FlotoFormItem :label="__t('when_referred_back')">
            <FlotoStatusPicker
              v-model="settings.ciReferredBackStatus"
              :excluded-status="['resolved', 'closed']"
              :module-name="Constants.CMDB"
              as-input
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
    </MCol>
  </MRow>
</template>

<script setup>
import { computed, nextTick, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useLicenseComputed } from '@/state/license/helpers'
import { useStatusMethods } from '@/state/status/helpers'
import { ApprovalTypeOptions } from '@/data/approval'

defineOptions({ name: 'ApprovalSettingsForm' })

const { t, tc, __t } = useI18n()
const { availableModules } = useLicenseComputed()
const statusMethods = useStatusMethods()

// Fetch statuses for all modules used in this form
// In Vue 2, statuses were loaded globally at startup. In Vue 3, they are lazy-loaded per-module.
onMounted(() => {
  const modulesToFetch = [
    Constants.REQUEST,
    Constants.PROBLEM,
    Constants.ASSET,
    Constants.CMDB,
  ].filter((m) => availableModules.value.indexOf(m) >= 0)
  modulesToFetch.forEach((m) => statusMethods.fetch(m))
})

const props = defineProps({
  settings: { type: Object, required: true },
  resetForm: { type: Function, required: true },
})

const options = ApprovalTypeOptions().concat([{ text: __t('lastapproval'), value: 'last' }])
const approvalTypeOptions = ApprovalTypeOptions()
  .filter((o) => o.value !== 'first_approval')
  .concat([{ text: __t('lastapproval'), value: 'last' }])

const isRequestAvailable = computed(() => {
  return availableModules.value.indexOf(Constants.REQUEST) >= 0
})

const isServiceRequestAvailable = computed(() => {
  return availableModules.value.indexOf(Constants.SERVICE_CATALOG) >= 0
})

const isProblemAvailable = computed(() => {
  return availableModules.value.indexOf(Constants.PROBLEM) >= 0
})

const isAssetAvailable = computed(() => {
  return availableModules.value.indexOf(Constants.ASSET) >= 0
})

const isCiAvailable = computed(() => {
  return availableModules.value.indexOf(Constants.CMDB) >= 0
})

function handleResponseRequiredChange(value) {
  props.settings.responseRequiredFromAllApprovers = value
  nextTick(() => {
    props.resetForm({
      ...props.settings,
      decisionTypesForResponseRequiredFromAllApprovers: [],
    })
  })
}
</script>
