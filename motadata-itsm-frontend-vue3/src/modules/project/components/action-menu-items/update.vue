<template>
  <FlotoDrawerForm :open="showForm" @submit="handleFormSubmit" @cancel="showForm = false">
    <template v-slot:header>
      {{ t('edit') }}
      <template v-if="selectedIds.length > 1">
        {{ tc(moduleName, 2) }}
      </template>
      <template v-else>{{ tc(moduleName) }}</template>
    </template>
    <MRow>
      <MCol v-if="moduleName !== constants.PROJECT" :size="4">
        <FlotoFormItem id="status-id-picker" :label="tc('status')">
          <FlotoStatusPicker
            v-model="formData.statusId"
            :module-name="moduleName || constants.PROJECT"
            as-input
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="4">
        <FlotoFormItem id="technician-id-picker" :label="t('owner')">
          <component
            :is="hasProjectRequesterLicense ? 'FlotoRequesterPicker' : 'FlotoTechnicianPicker'"
            keep-unassigned
            v-model="formData.technicianId"
            change-technician-on-group-change
            :group-id="formData.groupId"
            as-input
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="4">
        <FlotoFormItem id="project-type-picker" :label="tc('project_type')">
          <FlotoProjectTypePicker v-model="formData.projectTypeId" as-input />
        </FlotoFormItem>
      </MCol>
      <MCol :size="4">
        <FlotoFormItem id="priority-id-picker" :label="t('priority')">
          <FlotoPriorityPicker v-model="formData.priorityId" as-input />
        </FlotoFormItem>
      </MCol>
      <MCol :size="4">
        <FlotoFormItem id="location-id-picker" :label="tc('location')">
          <FlotoLocationPicker v-model="formData.locationId" />
        </FlotoFormItem>
      </MCol>
      <MCol :size="4">
        <FlotoFormItem :label="tc('project_risk')">
          <ProjectRiskTypePicker v-model="formData.riskTypeId" as-input />
        </FlotoFormItem>
      </MCol>
      <MCol :size="12">
        <FlotoFormItem id="file-attachments-input" :label="tc('attachment', 2)">
          <FlotoAttachment v-model="formData.fileAttachments" />
        </FlotoFormItem>
      </MCol>
      <MCol :size="12">
        <FlotoTagsPicker
          id="tags-picker"
          :model-value="formData.tags"
          @update:model-value="toggleField($event.length ? $event : undefined, 'tags')"
        />
      </MCol>
      <MCol class="mt-2" :size="12">
        <MCol class="mt-2" :size="12">
          <MCheckbox id="append-checkbox" v-model:checked="formData.append">
            {{ t('append_to_existing_tags') }}
          </MCheckbox>
        </MCol>
      </MCol>
      <MDivider v-if="customFields.length" />
      <h5 v-if="customFields.length" class="px-6">
        {{ t('custom_field') }}
      </h5>
      <MCol :size="12">
        <FormConsumer
          v-if="customFields.length"
          v-model="formData.fieldValueDetails"
          :form-fields="customFields"
          :with-submit="false"
          :focus-event-brodcast="false"
        />
      </MCol>
    </MRow>
    <template v-slot:actions="{ hide }">
      <MButton id="update-btn" :loading="processing" @click="handleFormSubmit">
        {{ t('update') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="hide">
        {{ t('cancel') }}
      </MButton>
    </template>
  </FlotoDrawerForm>
</template>

<script setup>
import { computed, ref } from 'vue'
import Omit from 'lodash/omit'
import { useI18n } from '@/composables/useI18n'
import { useFormStore } from '@/state/form/formStore'
import { useLicenseStore } from '@/state/license/licenseStore'
import { flattenFields, bulkActionsSupportedFields } from '@/data/form'
import { bulkUpdateApi } from '../../project-api'
import ProjectRiskTypePicker from '@/components/data-picker/project-risk-type-picker.vue'
import FormConsumer from '@/components/form-consumer.vue'
import Constants from '@/constants'
import { isPortalLogin, getCurrentUser } from '@/utils/auth'
import { getFieldByRequesterAccess } from '@/modules/support-portal/helpers/field-access'

defineOptions({
  name: 'ProjectUpdateAction',
})

const props = defineProps({
  selectedIds: { type: Array, required: true },
  moduleName: { type: String, required: true },
})

const emit = defineEmits(['trigger', 'done', 'bulk-update-error'])

const { t, tc } = useI18n()
const formStore = useFormStore()
const licenseStore = useLicenseStore()

const showForm = ref(false)
const processing = ref(false)
const initialFormData = () => ({
  note: {},
  append: true,
  statusId: undefined,
  technicianId: undefined,
  groupId: undefined,
  projectTypeId: undefined,
  priorityId: undefined,
  locationId: undefined,
  riskTypeId: undefined,
  fileAttachments: [],
  tags: [],
  fieldValueDetails: {},
})
const formData = ref(initialFormData())
const customFieldUpdateAction = ref(bulkActionsSupportedFields)
const constants = Constants

const hasProjectRequesterLicense = computed(() => licenseStore.hasProjectRequesterLicense)

const shouldShowNoteForm = computed(() => {
  // Note: This might need to be implemented differently in Vue 3
  // For now, returning false to avoid errors
  return false
})

const customFields = computed(() => {
  const projectForm = formStore.getFormByModule(props.moduleName)

  // Get all form fields
  let formFields = projectForm?.fields || []

  // Filter to only include fields visible on portal (view permission)
  if (isPortalLogin()) {
    formFields = formFields.filter((f) => f.useOnPortal)
  }

  const allFields = flattenFields(formFields)
  const fields = allFields.filter((f) => customFieldUpdateAction.value.indexOf(f.type) >= 0)
  const filteredFields = fields.filter((f) => {
    return !f.attributes.systemManagedField || f.attributes.systemManagedField === false
  })

  let finalFields = [...filteredFields]

  // Apply requester group access filtering when in support portal
  if (isPortalLogin()) {
    finalFields = getFieldByRequesterAccess(finalFields, getCurrentUser())
  }

  finalFields.forEach((field) => {
    field.required = false
  })
  return finalFields
})

// The drawer stays mounted between bulk edits, so each open must start clean
// or values from the previous batch get resubmitted.
const openForm = () => {
  formData.value = initialFormData()
  processing.value = false
  showForm.value = true
}

defineExpose({ open: openForm })

const toggleField = ($event, fieldName) => {
  let data
  if ($event !== 0 && typeof $event !== 'boolean' && !$event) {
    data = Omit(formData.value, [fieldName])
  } else {
    data = {
      ...formData.value,
      [fieldName]: $event,
    }
  }
  formData.value = data
}

const handleFormSubmit = () => {
  processing.value = true
  const updatedFieldValueDetails = {}
  const fieldValueDetails = formData.value.fieldValueDetails || {}
  Object.keys(fieldValueDetails).forEach((key) => {
    if (fieldValueDetails[key]) {
      updatedFieldValueDetails[key] = fieldValueDetails[key]
    }
  })

  // Filter out undefined values to only send fields that have been set
  const cleanedData = {}
  Object.keys(formData.value).forEach((key) => {
    if (formData.value[key] !== undefined && key !== 'note' && key !== 'fieldValueDetails') {
      cleanedData[key] = formData.value[key]
    }
  })

  const data = {
    ...cleanedData,
    ...formData.value.note,
    fieldValueDetails: updatedFieldValueDetails,
  }

  bulkUpdateApi(props.selectedIds, data)
    .then((response) => {
      if (response.failed && response.failed.length) {
        emit('bulk-update-error', response.failed)
      }
      showForm.value = false
      emit('done')
    })
    .catch((error) => {
      console.error('Bulk update error:', error)
    })
    .finally(() => {
      processing.value = false
    })
}
</script>
