<template>
  <FlotoDrawerForm :open="showForm" @submit="handleFormSubmit" @cancel="showForm = false">
    <template #header>
      {{ t('edit') }}
      <template v-if="selectedIds.length > 1">
        {{ t(moduleName, 2) }}
      </template>
      <template v-else>{{ t(moduleName) }}</template>
    </template>
    <MRow>
      <MCol
        v-if="
          moduleName !== 'change' &&
          moduleName !== 'release' &&
          hiddenFields.indexOf('statusId') === -1
        "
        :size="4"
      >
        <FlotoFormItem id="status-id-picker" :label="t('status')">
          <FlotoStatusPicker
            :model-value="formData.statusId"
            :module-name="moduleName || constants.REQUEST"
            as-input
            @update:model-value="toggleField($event || undefined, 'statusId')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="hiddenFields.indexOf('technicianId') === -1" :size="4">
        <FlotoFormItem id="technician-id-picker" :label="t('assignee')">
          <FlotoTechnicianPicker
            show-load-indicator
            :model-value="formData.technicianId"
            :module-name="moduleName"
            change-technician-on-group-change
            :group-id="formData.groupId"
            as-input
            @update:model-value="toggleField($event, 'technicianId')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="hiddenFields.indexOf('groupId') === -1" :size="4">
        <FlotoFormItem id="group-id-picker" :label="t('technician_group')">
          <FlotoTechnicianGroupPicker
            :model-value="formData.groupId"
            as-input
            @update:model-value="toggleField($event, 'groupId')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="hiddenFields.indexOf('urgencyId') === -1" :size="4">
        <FlotoFormItem id="urgency-id-picker" :label="t('urgency')">
          <FlotoUrgencyPicker
            :model-value="formData.urgencyId"
            as-input
            @update:model-value="toggleField($event || undefined, 'urgencyId')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="hiddenFields.indexOf('priorityId') === -1" :size="4">
        <FlotoFormItem id="priority-id-picker" :label="t('priority')">
          <FlotoPriorityPicker
            :model-value="formData.priorityId"
            as-input
            @update:model-value="toggleField($event || undefined, 'priorityId')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="hiddenFields.indexOf('impactId') === -1" :size="4">
        <FlotoFormItem id="impact-id-picker" :label="t('impact')">
          <FlotoImpactPicker
            :model-value="formData.impactId"
            as-input
            @update:model-value="toggleField($event || undefined, 'impactId')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="hiddenFields.indexOf('categoryId') === -1" :size="4">
        <FlotoFormItem id="category-id-picker" :label="t('category')">
          <FlotoCategoryPicker
            :model-value="formData.categoryId"
            :module-name="moduleName || constants.REQUEST"
            @update:model-value="toggleField($event || undefined, 'categoryId')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="hiddenFields.indexOf('locationId') === -1" :size="4">
        <FlotoFormItem id="location-id-picker" :label="t('location')">
          <FlotoLocationPicker
            :model-value="formData.locationId"
            :module-name="moduleName || constants.REQUEST"
            @update:model-value="toggleField($event || undefined, 'locationId')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol
        v-if="moduleName === constants.REQUEST && hiddenFields.indexOf('sourceId') === -1"
        :size="4"
      >
        <FlotoFormItem id="source-id-picker" :label="t('source')">
          <FlotoSourcePicker
            :model-value="formData.sourceId"
            as-input
            @update:model-value="toggleField($event || undefined, 'sourceId')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="hiddenFields.indexOf('departmentId') === -1" :size="4">
        <FlotoFormItem id="department-id-picker" :label="t('department')">
          <FlotoDepartmentPicker
            :model-value="formData.departmentId"
            as-input
            :module-name="moduleName || constants.REQUEST"
            @update:model-value="toggleField($event || undefined, 'departmentId')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="hiddenFields.indexOf('companyId') === -1 && enableMsp" :size="4">
        <FlotoFormItem id="company-id-picker" :label="t('company')">
          <CompanyPicker
            :model-value="formData.companyId"
            as-input
            @update:model-value="toggleField($event || undefined, 'companyId')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="hiddenFields.indexOf('requesterId') === -1" :size="4">
        <FlotoFormItem id="requester-id-picker" :label="t('requester')">
          <FlotoRequesterPicker
            :model-value="formData.requesterId"
            as-input
            @update:model-value="toggleField($event || undefined, 'requesterId')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol
        v-if="moduleName === constants.PROBLEM && hiddenFields.indexOf('knownError') === -1"
        :size="4"
      >
        <FlotoFormItem id="known-error-picker" :label="t('known_error')">
          <FlotoDropdownPicker
            :model-value="formData.knownError"
            as-input
            :options="[
              { text: t('yes'), key: 'true' },
              { text: t('no'), key: 'false' },
            ]"
            @update:model-value="toggleField($event, 'knownError')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol
        v-if="moduleName === constants.PROBLEM && hiddenFields.indexOf('natureOfProblem') === -1"
        :size="4"
      >
        <FlotoFormItem id="nature-of-problem-picker" :label="t('nature_of_problem')">
          <FlotoDropdownPicker
            :model-value="formData.natureOfProblem"
            as-input
            :options="[
              { text: t('proactive'), key: 'proactive' },
              { text: t('reactive'), key: 'reactive' },
            ]"
            @update:model-value="toggleField($event || undefined, 'natureOfProblem')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol
        v-if="moduleName === constants.PROBLEM && hiddenFields.indexOf('businessServiceId') === -1"
        :size="4"
      >
        <FlotoFormItem id="business-service-id-picker" :label="`${t('business_service')}`">
          <FlotoBusinessServicePicker
            :model-value="formData.businessServiceId"
            as-input
            @update:model-value="toggleField($event || undefined, 'businessServiceId')"
          />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="hiddenFields.indexOf('fileAttachments') === -1" :size="12">
        <FlotoFormItem id="file-attachments-input" :label="t('attachment', 2)">
          <FlotoAttachment
            :model-value="formData.fileAttachments"
            @update:model-value="toggleField($event.length ? $event : undefined, 'fileAttachments')"
          />
        </FlotoFormItem>
      </MCol>

      <MCol v-if="hiddenFields.indexOf('tags') === -1" :size="12">
        <FlotoTagsPicker
          id="tags-picker"
          :model-value="formData.tags"
          @update:model-value="toggleField($event.length ? $event : undefined, 'tags')"
        />
      </MCol>
      <MCol class="mt-2" :size="12">
        <MCheckbox id="append-checkbox" v-model:checked="formData.append">
          {{ t('append_to_existing_tags') }}
        </MCheckbox>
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
      <MCol v-if="shouldShowNoteForm" :size="12">
        <MDivider />
        <NoteRuleForm v-model="formData.note" />
      </MCol>
    </MRow>
    <template #actions="{ hide, submit }">
      <MButton id="update-btn" :loading="processing" @click="submit">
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
import { useI18n } from '@/composables/useI18n'
import { useStatusComputed } from '@/state/status/helpers'
import { useCustomRulesComputed } from '@/state/custom-rules/helpers'
import { useMspConfigComputed } from '@/state/msp-config/helpers'
import { flattenFields, bulkActionsSupportedFields } from '@/data/form'
import { bulkUpdateApi } from '../../ticket-api'
import NoteRuleForm from '@/components/note-rules/note-rules-form.vue'
import CompanyPicker from '@/components/data-picker/company-picker.vue'
import FormConsumer from '@/components/form-consumer.vue'
import { handleCheckRequiredNoteQualified } from '../../helpers/check-required-note-field'
import CloneDeep from 'lodash/cloneDeep'
import constants from '@/constants'
import { useFormComputed } from '@/state/form/helpers'
defineOptions({
  name: 'Update',
})

// Props
const props = defineProps({
  selectedIds: { type: Array, required: true },
  moduleName: { type: String, required: true },
})

// Emits
const emit = defineEmits(['trigger', 'done', 'bulk-update-error'])

// Stores
const status = useStatusComputed()
const customRules = useCustomRulesComputed()
const { enableMsp } = useMspConfigComputed()
const formComputed = useFormComputed()

// I18n
const { t } = useI18n()

// Data
const showForm = ref(false)
const processing = ref(false)
const initialFormData = () => ({
  note: {},
  append: true,
})
const formData = ref(initialFormData())
const customFieldUpdateAction = bulkActionsSupportedFields

// Computed
const hiddenFields = computed(() => {
  // Access hidden fields using the form store
  return formComputed[`${props.moduleName}HiddenFields`]?.value || []
})

const customFields = computed(() => {
  // Get fields using the form store - note: these are functions, not computed refs
  const allFields = formComputed[`${props.moduleName}Fields`]?.() || []
  const fields = allFields.filter((f) => customFieldUpdateAction.indexOf(f.type) >= 0)

  const filteredFields = fields.filter((f) => {
    return !f.attributes?.systemManagedField || f.attributes.systemManagedField === false
  })

  let finalFields = [...filteredFields]
  finalFields.forEach((field) => {
    field.required = false
  })
  return finalFields
})

const shouldShowNoteForm = computed(() => {
  const noteRequiredFields = customRules.getFields(props.moduleName) || []

  const qualifiedRequiredNoteFields = CloneDeep(
    customRules.getQualifiedFields(props.moduleName) || {}
  )
  return (
    noteRequiredFields.some((field) => Object.keys(formData.value).includes(field)) &&
    handleCheckRequiredNoteQualified(
      formData.value,
      noteRequiredFields,
      qualifiedRequiredNoteFields,
      props.moduleName
    )
  )
})

// Methods
// The drawer stays mounted between bulk edits, so each open must start clean
// or values from the previous batch get resubmitted.
const openForm = () => {
  formData.value = initialFormData()
  processing.value = false
  showForm.value = true
}

const triggerAction = () => {
  emit('trigger')
  setTimeout(openForm, 400)
}

const toggleField = ($event, fieldName) => {
  let data
  if ($event !== 0 && typeof $event !== 'boolean' && !$event) {
    const { [fieldName]: removed, ...rest } = formData.value
    data = rest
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
  const data = {
    ...formData.value,
    ...formData.value.note,
    fieldValueDetails: updatedFieldValueDetails,
    note: undefined,
  }
  bulkUpdateApi(props.moduleName, props.selectedIds, data)
    .then((response) => {
      emit('bulk-update-error', response.failed || [])
      showForm.value = false
      emit('done')
    })
    .catch(() => {
      processing.value = false
    })
}

// Expose programmatic API so parents can open the drawer without relying on internal clicks
defineExpose({
  open: openForm,
})
</script>
