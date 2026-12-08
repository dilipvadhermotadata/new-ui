<template>
  <DetailEditPopover
    :open="open"
    :title="t('edit_name', { name: resource.name })"
    :system-labels="systemLabels"
    :custom-form="customFormRef"
    :save="save"
    :busy="uploading"
    @update:open="emit('update:open', $event)"
  >
    <template #system="{ matches }">
      <div class="overflow-x-hidden">
        <div v-show="matches(t('name'))">
          <FlotoFormItem
            id="display-name-input"
            v-model="formData.displayName"
            :placeholder="t('name')"
            :label="t('name')"
            rules="required|max:100"
          />
        </div>
        <div v-if="canEdit('description')" v-show="matches(t('description'))">
          <FlotoFormItem
            id="description-input"
            v-model="formData.description"
            :label="t('description')"
            rules="description"
          >
            <FlotoRichEditor
              v-model="formData.description"
              :placeholder="t('description')"
              :affix-toolbar="false"
            />
          </FlotoFormItem>
        </div>
        <MRow>
          <MCol v-if="canEdit('startDate')" v-show="matches(t('project_start_date'))" :size="6">
            <FlotoFormItem
              id="start-date-picker"
              v-model="formData.startDate"
              :label="t('project_start_date')"
            >
              <FlotoDatePicker
                v-model="formData.startDate"
                :disabled="isScheduleLocked"
                :max-date="formData.endDate"
                :show-time="true"
              />
            </FlotoFormItem>
          </MCol>
          <MCol v-if="canEdit('endDate')" v-show="matches(t('project_end_date'))" :size="6">
            <FlotoFormItem
              id="end-date-picker"
              v-model="formData.endDate"
              :label="t('project_end_date')"
            >
              <FlotoDatePicker
                v-model="formData.endDate"
                :disabled="isScheduleLocked"
                :min-date="formData.startDate"
                :show-time="true"
                end-of-day
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <div v-if="showAttachments" v-show="matches(tc('attachment', 2))">
          <FlotoFormItem
            id="file-attachments-input"
            v-model="formData.fileAttachments"
            :label="tc('attachment', 2)"
          >
            <FlotoAttachment
              v-model="formData.fileAttachments"
              @upload-start="uploading = true"
              @upload-done="uploading = false"
            />
          </FlotoFormItem>
        </div>
      </div>
    </template>
    <template #custom="{ searchQuery, updateFn }">
      <AdditionalInfo
        v-if="open"
        ref="customFormRef"
        :module-name="moduleName"
        :resource="resource"
        :search-query="searchQuery"
        :update-fn="updateFn"
      />
    </template>
  </DetailEditPopover>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import Pick from 'lodash/pick'
import { useI18n } from '@/composables/useI18n'
import { changedCustomFieldPatch, hasChangedValues } from '@data/form'
import AdditionalInfo from '@/components/additional-information/additional-info.vue'
import DetailEditPopover from '@/components/sidebar-v2/detail-edit-popover.vue'

defineOptions({ name: 'EditProjectPopover' })

const props = defineProps({
  open: { type: Boolean, default: false },
  resource: { type: Object, required: true },
  moduleName: { type: String, default: 'project' },
  updateApi: { type: Function, required: true },
  availableFields: { type: Array, default: () => [] },
  /** Fields the portal requester may see but not edit. */
  disabledFields: { type: Array, default: () => [] },
})

const emit = defineEmits(['update:open'])

const { t, tc } = useI18n()

// Shared by the header pencil and the sidebar expand icon; system fields plus custom ones.
const EDITABLE_FIELDS = ['displayName', 'description', 'startDate', 'endDate', 'fileAttachments']

const formData = ref({})
const customFormRef = ref(null)
const uploading = ref(false)

const canEdit = (field) => !props.disabledFields.includes(field)
const showAttachments = computed(
  () => props.availableFields.includes('fileAttachments') && canEdit('fileAttachments')
)

// The schedule is frozen once planning starts; the plan owns the dates from there.
const isScheduleLocked = computed(() =>
  ['planning', 'implementation'].includes(props.resource.projectStatus)
)

const systemLabels = computed(() => [
  t('name'),
  ...(canEdit('description') ? [t('description')] : []),
  ...(canEdit('startDate') ? [t('project_start_date')] : []),
  ...(canEdit('endDate') ? [t('project_end_date')] : []),
  ...(showAttachments.value ? [tc('attachment', 2)] : []),
])

// A fresh copy on every open, so a cancelled edit leaves nothing behind.
watch(
  () => props.open,
  (open) => {
    if (open) formData.value = Pick(props.resource, EDITABLE_FIELDS)
  }
)

const systemChanged = () =>
  hasChangedValues(formData.value, props.resource, Object.keys(formData.value))

// Goes through the detail's update, so note and dialog rules still apply.
function save(customPatch) {
  if (!customPatch && !systemChanged()) return Promise.resolve()
  if (!customPatch) return props.updateApi(formData.value)
  return props.updateApi({
    ...formData.value,
    ...changedCustomFieldPatch(props.resource, customPatch),
  })
}
</script>
