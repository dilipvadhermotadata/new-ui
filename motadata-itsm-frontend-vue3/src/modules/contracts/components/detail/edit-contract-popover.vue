<template>
  <DetailEditPopover
    :open="open"
    :title="t('edit_title_with_name', { name: resource.name })"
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
            v-model="formData.displayName"
            :placeholder="t('name')"
            :label="t('name')"
            rules="required|max:100"
          />
        </div>
        <MRow>
          <MCol v-show="matches(t('contract_number'))" :size="6">
            <FlotoFormItem
              v-model="formData.contractNumber"
              :label="t('contract_number')"
              :placeholder="t('contract_number')"
              rules="min:3|max:60|contract_number"
            />
          </MCol>
          <MCol v-show="matches(t('parent_contract'))" :size="6">
            <FlotoFormItem :label="t('parent_contract')">
              <ContractPicker
                v-model="formData.parentId"
                :exluded-ids="[resource.id]"
                :exluded-parent-ids="[resource.id]"
                :exluded-renewal-parent-ids="[resource.id]"
                as-input
                @selected="handleParentSelected"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow>
          <MCol v-show="matches(t('contract_start_date'))" :size="6">
            <FlotoFormItem
              v-model="formData.activationStartTime"
              :label="t('contract_start_date')"
              rules="required|nonzero"
            >
              <FlotoDatePicker
                v-model="formData.activationStartTime"
                :disabled="datesLocked"
                :max-date="formData.activationEndTime"
                :show-time="false"
              />
            </FlotoFormItem>
          </MCol>
          <MCol v-show="matches(t('contract_end_date'))" :size="6">
            <FlotoFormItem
              v-model="formData.activationEndTime"
              :label="t('contract_end_date')"
              rules="required|nonzero"
            >
              <FlotoDatePicker
                v-model="formData.activationEndTime"
                :disabled="datesLocked"
                :min-date="formData.activationStartTime"
                :show-time="false"
                end-of-day
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow>
          <MCol v-show="matches(tc('cost'))" :size="6">
            <FlotoFormItem
              v-model="formData.maintainceCost"
              :label="tc('cost')"
              rules="min_value|max_value:999999999999999"
            >
              <MInputGroup compact class="input-group-container mb-2">
                <MInputNumber
                  v-model="formData.maintainceCost"
                  :precision="2"
                  :placeholder="t('cost')"
                />
                <CurrencyPicker v-model="formData.currencyId" :allow-clear="false" />
              </MInputGroup>
            </FlotoFormItem>
          </MCol>
        </MRow>
        <div v-show="matches(t('description'))">
          <FlotoFormItem :label="t('description')">
            <FlotoRichEditor
              v-model="formData.description"
              :placeholder="t('description')"
              :affix-toolbar="false"
            />
          </FlotoFormItem>
        </div>
        <div v-show="matches(tc('attachment', 2))">
          <FlotoFormItem :label="tc('attachment', 2)">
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
import { ref, computed, watch, nextTick } from 'vue'
import Pick from 'lodash/pick'
import { useI18n } from '@/composables/useI18n'
import { changedCustomFieldPatch, hasChangedValues } from '@data/form'
import CurrencyPicker from '@/components/data-picker/currency-picker.vue'
import ContractPicker from '@/components/data-picker/contract-picker.vue'
import AdditionalInfo from '@/components/additional-information/additional-info.vue'
import DetailEditPopover from '@/components/sidebar-v2/detail-edit-popover.vue'

// The legacy header's in-place edit plus the contract's custom fields — the one
// surface both the header pencil and the sidebar expand icon open.
defineOptions({ name: 'EditContractPopover' })

const props = defineProps({
  open: { type: Boolean, default: false },
  resource: { type: Object, required: true },
  moduleName: { type: String, default: 'contract' },
  updateApi: { type: Function, required: true },
})

const emit = defineEmits(['update:open'])

const { t, tc } = useI18n()

const EDITABLE_FIELDS = [
  'displayName',
  'description',
  'fileAttachments',
  'contractNumber',
  'parentId',
  'maintainceCost',
  'currencyId',
  'activationStartTime',
  'activationEndTime',
]

const formData = ref({})
const customFormRef = ref(null)
const uploading = ref(false)

const systemLabels = computed(() => [
  t('name'),
  t('contract_number'),
  t('parent_contract'),
  t('contract_start_date'),
  t('contract_end_date'),
  tc('cost'),
  t('description'),
  tc('attachment', 2),
])

// The term is fixed once a contract has expired or been renewed.
const datesLocked = computed(
  () => props.resource.contractStatus === 'expired' || !!props.resource.renewedStatus
)

// A fresh copy on every open, so a cancelled edit leaves nothing behind.
watch(
  () => props.open,
  (open) => {
    if (open) formData.value = Pick(props.resource, EDITABLE_FIELDS)
  }
)

// Picking a parent adopts its vendor, as the create form does.
function handleParentSelected(parent) {
  nextTick(() => {
    formData.value = { ...formData.value, vendorId: parent.vendorId }
  })
}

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
