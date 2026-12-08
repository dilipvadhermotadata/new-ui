<template>
  <DetailEditPopover
    :open="open"
    :title="t('edit_name', { name: idLabel })"
    :system-labels="systemLabels"
    :custom-form="customFormRef"
    :save="save"
    :busy="uploading"
    @update:open="emit('update:open', $event)"
  >
    <template #system="{ matches }">
      <div v-if="isCmdb" v-show="matches(t(titleLabel))">
        <FlotoFormItem
          v-model="formData.ciDisplayName"
          :label="t(titleLabel)"
          :placeholder="t(titleLabel)"
          rules="required"
        />
      </div>
      <div v-else v-show="matches(t(titleLabel))">
        <FlotoFormItem
          v-model="formData.displayName"
          :label="t(titleLabel)"
          :placeholder="t(titleLabel)"
          rules="required"
        />
      </div>
      <div v-if="showDescription" v-show="matches(t(descriptionLabel))">
        <FlotoFormItem :label="t(descriptionLabel)" rules="description">
          <FlotoRichEditor
            v-model="formData.description"
            :placeholder="t(descriptionLabel)"
            :affix-toolbar="false"
          />
        </FlotoFormItem>
      </div>
      <div v-if="allowAttachments" v-show="matches(tc('attachment', 2))">
        <FlotoFormItem :label="tc('attachment', 2)">
          <FlotoAttachment
            v-model="formData.fileAttachments"
            @upload-start="uploading = true"
            @upload-done="uploading = false"
          />
        </FlotoFormItem>
      </div>
    </template>
    <template #custom="{ searchQuery, updateFn }">
      <CustomFieldsSection
        v-if="open"
        ref="customFormRef"
        :resource="resource"
        :module-name="moduleName"
        :with-actions="false"
        :search-query="searchQuery"
        :is-approval="isApproval"
        :bordered="false"
        :update-api="updateFn"
      />
    </template>
  </DetailEditPopover>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import Pick from 'lodash/pick'
import { hasChangedValues } from '@data/form'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import DetailEditPopover from '@/components/sidebar-v2/detail-edit-popover.vue'
import CustomFieldsSection from '../property/custom-fields-section.vue'

// Rename / description / attachments plus the asset's custom fields — the one
// surface both the header pencil and the sidebar expand icon open.
defineOptions({ name: 'EditAssetPopover' })

const props = defineProps({
  open: { type: Boolean, default: false },
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  isApproval: { type: Boolean, default: false },
  allowAttachments: { type: Boolean, default: true },
  allowedFields: { type: Array, default: undefined },
  titleLabel: { type: String, default: 'name' },
  descriptionLabel: { type: String, default: 'description' },
  updateApi: { type: Function, required: true },
})

const emit = defineEmits(['update:open'])

const { t, tc } = useI18n()

const formData = ref({})
const customFormRef = ref(null)
const uploading = ref(false)

const isCmdb = computed(() => props.moduleName === constants.CMDB)
const idLabel = computed(() => (isCmdb.value ? props.resource.ciName : props.resource.name))
const showDescription = computed(
  () => !props.allowedFields || props.allowedFields.indexOf('description') >= 0
)

const systemLabels = computed(() => [
  t(props.titleLabel),
  ...(showDescription.value ? [t(props.descriptionLabel)] : []),
  ...(props.allowAttachments ? [tc('attachment', 2)] : []),
])

// A fresh copy on every open, so a cancelled edit leaves nothing behind.
watch(
  () => props.open,
  (open) => {
    if (open) {
      formData.value = Pick(props.resource, [
        'displayName',
        'ciDisplayName',
        'description',
        'fileAttachments',
      ])
    }
  }
)

const systemChanged = () =>
  hasChangedValues(formData.value, props.resource, Object.keys(formData.value))

// Untouched custom fields send exactly the old rename request; otherwise the
// id-keyed values ride along (transformAssetForServer folds them in).
function save(customPatch) {
  // Nothing edited: an update would still put the asset into approval when that rule is on.
  if (!customPatch && !systemChanged()) return Promise.resolve()
  if (!customPatch) return props.updateApi(formData.value)
  return props.updateApi({ ...formData.value, ...customPatch })
}
</script>
