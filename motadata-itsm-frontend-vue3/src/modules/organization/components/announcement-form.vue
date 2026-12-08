<template>
  <MRow class="pr-4" :gutter="0">
    <MCol :size="12">
      <FlotoFormItem
        id="name-input"
        v-model="announcement.name"
        :placeholder="t('subject')"
        :label="t('subject')"
        rules="required|short_text"
      />
    </MCol>
    <MCol v-if="allowDuration" :size="12">
      <FlotoFormItem
        :model-value="announcement.duration"
        :label="t('duration')"
        :rules="responseTimeValidations"
      >
        <FlotoEstimatedTimePicker
          v-model="announcement.duration"
          :allowed-units="['hours', 'minutes', 'days']"
          v-model:time-unit="announcement.durationUnit"
          style="max-width: 250px"
          as-input
        />
      </FlotoFormItem>
    </MCol>
    <template v-else>
      <MCol :size="6" class="pr-2">
        <FlotoFormItem
          id="start-date-picker"
          :placeholder="t('start_date')"
          :label="t('start_date')"
          v-model="announcement.startTime"
          :rules="{
            required: true,
            nonzero: true,
            // eslint-disable-next-line
            max_date: announcement.endTime,
          }"
        >
          <FlotoDatePicker
            :disabled="disabled"
            v-model="announcement.startTime"
            :max-date="announcement.endTime"
            :disabled-time="disabledStartTime"
            :placeholder="t('select')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="6" class="pl-2">
        <FlotoFormItem
          id="end-date-picker"
          :placeholder="t('end_date')"
          :label="t('end_date')"
          v-model="announcement.endTime"
          :rules="{
            required: true,
            nonzero: true,
            // eslint-disable-next-line
            min_date: announcement.startTime,
          }"
        >
          <FlotoDatePicker
            :disabled="disabled"
            v-model="announcement.endTime"
            :min-date="announcement.startTime"
            :disabled-time="disabledEndTime"
            :placeholder="t('select')"
          />
        </FlotoFormItem>
      </MCol>
    </template>
    <MCol v-if="enableMsp" :size="12">
      <FlotoFormItem id="company-picker" :label="tc('company')">
        <CompanyPicker v-model="announcement.sPortalCompanyIds" :disabled="disabled" multiple />
      </FlotoFormItem>
    </MCol>
    <MCol :size="6">
      <FlotoFormItem
        id="show-on-support-portal"
        :label="tc('show_on_support_portal')"
        :model-value="portalSelected"
        rules="required"
      >
        <MSwitch
          :disabled="disabled"
          :checked="announcement.showOnSupportPortal"
          size="small"
          @change="announcement.showOnSupportPortal = $event"
        />
      </FlotoFormItem>
    </MCol>
    <template v-if="announcement.showOnSupportPortal">
      <MCol :size="6">
        <FlotoFormItem
          id="support-portal-permissio-picker"
          rules="required"
          v-model="announcement.supportPortalPermission"
          :label="tc('support_portal_permission', 2)"
        >
          <FlotoDropdownPicker
            :disabled="disabled"
            :model-value="announcement.supportPortalPermission"
            :options="supportPortalOptions"
            as-input
            @update:model-value="announcement.supportPortalPermission = $event"
          />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="announcement.supportPortalPermission === 'requester_group'" :size="12">
        <FlotoFormItem
          id="requester-group-picker"
          rules="required"
          v-model="announcement.requesterGroups"
          :label="tc('requester_group', 2)"
        >
          <FlotoRequesterGroupPicker
            :disabled="disabled"
            v-model="announcement.requesterGroups"
            multiple
            as-input
            mandatory-selection
          />
        </FlotoFormItem>
      </MCol>
    </template>
    <MCol v-else :size="6" />
    <MCol :size="6">
      <FlotoFormItem
        id="show-on-tech-portal"
        :label="tc('show_on_technician_portal')"
        :model-value="portalSelected"
        rules="required"
      >
        <MSwitch
          :disabled="disabled"
          :checked="announcement.showOnTechnicianPortal"
          size="small"
          @change="announcement.showOnTechnicianPortal = $event"
        />
      </FlotoFormItem>
    </MCol>
    <template v-if="announcement.showOnTechnicianPortal">
      <MCol :size="6">
        <FlotoFormItem
          id="tech-portal-permission-picker"
          rules="required"
          v-model="announcement.technicianPortalPermission"
          :label="tc('technician_portal_permission', 2)"
        >
          <FlotoDropdownPicker
            :disabled="disabled"
            :model-value="announcement.technicianPortalPermission"
            :options="technicianPortalOptions"
            as-input
            @update:model-value="announcement.technicianPortalPermission = $event"
          />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="announcement.technicianPortalPermission === 'technician_group'" :size="12">
        <FlotoFormItem
          id="tech-group-picker"
          rules="required"
          v-model="announcement.technicianGroups"
          :label="tc('technician_group', 2)"
        >
          <FlotoTechnicianGroupPicker
            :disabled="disabled"
            v-model="announcement.technicianGroups"
            multiple
            as-input
            mandatory-selection
          />
        </FlotoFormItem>
      </MCol>
    </template>
    <MCol :size="12">
      <!-- Label-less row: margins match the 14px switch-to-label gap of the labelled rows -->
      <FlotoFormItem id="notify-by-email" class="!mt-1.5 !mb-1">
        <MCheckbox
          :disabled="disabled"
          :checked="announcement.sendAsEmail"
          @change="(val) => (announcement.sendAsEmail = val)"
        >
          <span class="text-sm page-secondary-text-color">{{
            t('send_to_audience_by_email')
          }}</span>
        </MCheckbox>
      </FlotoFormItem>
    </MCol>
    <MCol :size="12">
      <FlotoFormItem
        id="description-input"
        rules="required"
        v-model="announcement.announcementDescription"
        :label="tc('announcement')"
      >
        <FlotoRichEditor
          v-model="announcement.announcementDescription"
          :placeholder="t('description')"
        />
      </FlotoFormItem>
    </MCol>
  </MRow>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import {
  SupportPortalPermissionOptions,
  TechnicianPortalPermissionOptions,
} from '../helpers/announcement-permissions'
import CompanyPicker from '@/components/data-picker/company-picker.vue'
import { useMspConfigComputed } from '@/state/msp-config/helpers'
import { getValidationRulesForDuration } from '@/modules/organization/components/utils.js'

defineOptions({ name: 'AnnouncementForm' })

const props = defineProps({
  announcement: { type: Object, required: true },
  allowDuration: { type: Boolean, default: false },
  // eslint-disable-next-line
  affixToolbar: { type: Boolean, default: true },
  // An existing announcement keeps its schedule, audience and email choice; only subject and text change.
  disabled: { type: Boolean, default: false },
})

const { t, tc } = useI18n()
const { enableMsp } = useMspConfigComputed()

// min-date/max-date only gate the calendar day; on the boundary day the time picker
// stays open, so start and end times must be clamped against each other explicitly.
const disabledStartTime = computed(() => {
  return (date) => {
    if (props.announcement.endTime && date > props.announcement.endTime) {
      return true
    }
    return false
  }
})

const disabledEndTime = computed(() => {
  return (date) => {
    if (props.announcement.startTime && date < props.announcement.startTime) {
      return true
    }
    return false
  }
})

// Bound to both portal switches with `required`: false passes `required`, so "neither on" maps to undefined.
const portalSelected = computed(
  () =>
    props.announcement.showOnSupportPortal || props.announcement.showOnTechnicianPortal || undefined
)

const supportPortalOptions = SupportPortalPermissionOptions()
const technicianPortalOptions = TechnicianPortalPermissionOptions()

const responseTimeValidations = computed(() => {
  const validations = {
    required: true,
    nonzero: true,
    ...getValidationRulesForDuration(props.announcement.durationUnit),
  }
  return validations
})
</script>
