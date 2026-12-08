<template>
  <FlotoContentLoader :loading="loading" skeleton="form">
    <FlotoForm ref="formRef" @submit="handleFormSubmitted">
      <MRow :gutter="0">
        <MCol :lg="12" :sm="12" auto-size>
          <MRow>
            <MCol :size="12">
              <FlotoFormItem
                id="name-input"
                v-model="formData.displayName"
                :placeholder="t('name')"
                :label="t('name')"
                rules="required|short_text"
              />
            </MCol>
          </MRow>
          <MRow>
            <MCol :size="6">
              <FlotoFormItem
                id="contract-number-input"
                v-model="formData.contractNumber"
                :label="`${t('contract_number')}`"
                :placeholder="`${t('contract_number')}`"
                rules="min:3|max:60|contract_number"
              />
            </MCol>
            <MCol :size="6">
              <FlotoFormItem
                id="contract-type-picker"
                :label="`${t('contract_type')}`"
                rules="required|nonzero"
                v-model="formData.contractTypeId"
              >
                <ContractTypePicker
                  v-model="formData.contractTypeId"
                  mandatory
                  :allow-clear="false"
                  as-input
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow>
            <MCol :size="6">
              <FlotoFormItem
                id="parent-contract-picker"
                :label="`${t('parent_contract')}`"
                v-model="formData.parentId"
              >
                <ContractPicker
                  v-model="formData.parentId"
                  as-input
                  @selected="handelParentSelctionChange"
                />
              </FlotoFormItem>
            </MCol>
            <MCol :size="6">
              <div :style="{ position: 'relative' }">
                <VendorDrawer
                  v-if="myAllowedModules.indexOf('admin.asset_catalogs') >= 0"
                  :style="
                    isRtl
                      ? { position: 'absolute', left: '0', zIndex: '9' }
                      : { position: 'absolute', right: '0', zIndex: '9' }
                  "
                  @refresh="vendorRenderCount = vendorRenderCount + 1"
                />
                <FlotoFormItem
                  id="vendor-picker"
                  :label="`${tc('vendor')}`"
                  rules="required|nonzero"
                  v-model="formData.vendorId"
                >
                  <VendorPicker
                    :key="`${formData.parentId}-${vendorRenderCount}`"
                    v-model="formData.vendorId"
                    :allow-clear="false"
                    as-input
                  />
                </FlotoFormItem>
              </div>
            </MCol>
          </MRow>
          <MRow>
            <MCol :size="6">
              <FlotoFormItem
                id="contract-start-date-picker"
                :label="`${t('contract_start_date')}`"
                rules="required|nonzero"
                v-model="formData.activationStartTime"
              >
                <FlotoDatePicker
                  v-model="formData.activationStartTime"
                  :max-date="formData.activationEndTime"
                  :show-time="false"
                />
              </FlotoFormItem>
            </MCol>
            <MCol :size="6">
              <FlotoFormItem
                id="contract-end-date-picker"
                :label="`${t('contract_end_date')}`"
                rules="required|nonzero"
                v-model="formData.activationEndTime"
              >
                <FlotoDatePicker
                  v-model="formData.activationEndTime"
                  :min-date="formData.activationStartTime"
                  :show-time="false"
                  end-of-day
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow>
            <MCol :size="6">
              <FlotoFormItem
                :label="`${tc('cost')}`"
                rules="min_value|max_value:999999999999999"
                v-model="formData.maintainceCost"
              >
                <MInputGroup compact class="input-group-container mb-2">
                  <MInputNumber
                    id="cost-picker"
                    v-model="formData.maintainceCost"
                    :precision="2"
                    :placeholder="t('cost')"
                  />
                  <CurrencyPicker v-model="formData.currencyId" :allow-clear="false" />
                </MInputGroup>
              </FlotoFormItem>
            </MCol>
            <MCol :size="6">
              <FlotoFormItem
                id="department-picker"
                :label="`${tc('department')}`"
                v-model="formData.departmentId"
              >
                <FlotoDepartmentPicker v-model="formData.departmentId" as-input />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow>
            <MCol :size="6">
              <FlotoFormItem
                id="owner-picker"
                :placeholder="t('owner')"
                :label="t('owner')"
                v-model="formData.technicianId"
              >
                <FlotoTechnicianPicker
                  v-model="formData.technicianId"
                  :keep-unassigned="false"
                  mandatory-selection
                  as-input
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <FlotoFormItem
            id="description-input"
            :label="t('description')"
            v-model="formData.description"
          >
            <FlotoRichEditor
              v-model="formData.description"
              :placeholder="t('description')"
              :affix-toolbar="false"
            />
          </FlotoFormItem>
          <div class="!-mx-2">
            <FormConsumer
              v-if="customFields.length"
              v-model="formData.fieldValueDetails"
              :form-fields="customFields"
              :avoid-default-value="Boolean(formData.id)"
              :with-submit="false"
            />
          </div>
          <FlotoFormItem :label="tc('attachment', 2)">
            <FlotoAttachment v-model="formData.fileAttachments" />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MDivider class="mt-0" />
      <template v-slot:submit>
        <span />
      </template>
    </FlotoForm>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, nextTick, onMounted } from 'vue'
import { useAuthComputed } from '@/state/auth/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useFormComputed } from '@/state/form/helpers'
import { useInitFormStores } from '@/composables/useInitFormStores'
import Constants from '@constants'
import CurrencyPicker from '@/components/data-picker/currency-picker.vue'
import FormConsumer from '@/components/form-consumer.vue'
import ContractTypePicker from '@/components/data-picker/contract-type-picker.vue'
import VendorPicker from '@/components/data-picker/vendor-picker.vue'
import VendorDrawer from '@/components/item-creation-forms/vendor-drawer.vue'
import ContractPicker from '@/components/data-picker/contract-picker.vue'
import { useI18n } from '@/composables/useI18n'

const emit = defineEmits(['submit', 'change'])

const { tc, t } = useI18n()

const props = defineProps({
  withSubmit: { type: Boolean, default: true },
  defaultValue: { type: Object, default: () => ({}) },
  value: { type: Object, default: () => ({}) },
})

const vendorRenderCount = ref(1)
const loading = ref(false)
const contract = ref(Object.assign({}, { ...props.defaultValue, ...props.value }))
const formRef = ref()

const { isRtl } = useAuthComputed()
const { myAllowedModules } = usePreferenceComputed()
const { contractForm } = useFormComputed()
const initFormStores = useInitFormStores()
const customFields = computed(() => (contractForm.value || {}).fields || [])

const formData = computed({
  get() {
    if (props.withSubmit) {
      return contract.value
    }
    return props.value
  },
  set(value) {
    if (props.withSubmit) {
      contract.value = { ...value }
    } else {
      emit('change', { ...value })
    }
  },
})

function handelParentSelctionChange(selected) {
  nextTick(() => {
    formData.value = {
      ...formData.value,
      vendorId: selected.vendorId,
    }
  })
}

function handleFormSubmitted() {
  const requestedData = formData.value
  emit('submit', { ...requestedData })
}

function submit() {
  if (formRef.value && typeof formRef.value.submit === 'function') {
    formRef.value.submit()
  }
}

onMounted(async () => {
  await initFormStores(Constants.CONTRACT)
})

defineExpose({ submit })
</script>
