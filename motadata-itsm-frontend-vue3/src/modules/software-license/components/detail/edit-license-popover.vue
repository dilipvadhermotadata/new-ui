<template>
  <DetailEditPopover
    :open="open"
    :title="t('edit_title_with_name', { name: resource.name })"
    :system-labels="systemLabels"
    :custom-form="customFormRef"
    :save="save"
    @update:open="emit('update:open', $event)"
  >
    <template #system="{ matches }">
      <div v-show="matches(t('name'))">
        <FlotoFormItem
          v-model="formData.displayName"
          :label="t('name')"
          :placeholder="t('name')"
          rules="required"
        />
      </div>
      <div v-show="matches(t('description'))">
        <FlotoFormItem
          v-model="formData.description"
          :label="t('description')"
          :placeholder="t('description')"
          :rows="5"
          type="textarea"
        />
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

// Name + description (the module has no edit route) plus the license's custom
// fields — the one surface both the header pencil and the sidebar expand open.
defineOptions({ name: 'EditLicensePopover' })

const props = defineProps({
  open: { type: Boolean, default: false },
  resource: { type: Object, required: true },
  moduleName: { type: String, default: 'software_license' },
  updateApi: { type: Function, required: true },
})

const emit = defineEmits(['update:open'])

const { t } = useI18n()

const formData = ref({})
const customFormRef = ref(null)

const systemLabels = computed(() => [t('name'), t('description')])

// A fresh copy on every open, so a cancelled edit leaves nothing behind.
watch(
  () => props.open,
  (open) => {
    if (open) formData.value = Pick(props.resource, ['displayName', 'description'])
  }
)

const systemChanged = () =>
  hasChangedValues(formData.value, props.resource, Object.keys(formData.value))

// Untouched custom fields send exactly the old drawer's request.
function save(customPatch) {
  if (!customPatch && !systemChanged()) return Promise.resolve()
  if (!customPatch) return props.updateApi(formData.value)
  return props.updateApi({
    id: props.resource.id,
    ...formData.value,
    ...changedCustomFieldPatch(props.resource, customPatch),
  })
}
</script>
