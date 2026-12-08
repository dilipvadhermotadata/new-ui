<template>
  <!-- Compact layout for SR to SR (Change Service) -->
  <div v-if="conversionType === 'sr_to_sr'" class="mb-1">
    <MRow :gutter="0">
      <MCol :size="4">
        <FlotoFormItem
          id="service_request"
          :label="t('service_request')"
          rules="required|nonzero"
          v-model="formValue.serviceCatalogId"
          class="!mb-2"
        >
          <ServiceCatalogPicker
            ref="serviceCatalogPickerRef"
            v-model="formValue.serviceCatalogId"
            as-input
            status="published"
            :allow-clear="false"
            :exclude-ids="currentServiceCatalogId ? [currentServiceCatalogId] : []"
            @serviceCatalogSelected="handleServiceCatalogSelected"
          />
        </FlotoFormItem>
      </MCol>
      <template v-if="formValue.serviceCatalogId">
        <MCol :size="12">
          <div class="flex flex-wrap gap-4 mt-1">
            <MCheckbox
              :checked="formValue.overwriteExistingData"
              @change="(val) => emit('update:value', { ...formValue, overwriteExistingData: val })"
            >
              {{ tc('overwrite_existing_data') }}
            </MCheckbox>
            <MCheckbox
              :checked="formValue.removePreviousTasks"
              @change="(val) => (formValue.removePreviousTasks = val)"
            >
              {{ tc('remove_previous_tasks') }}
            </MCheckbox>
            <MCheckbox
              :checked="formValue.removeRelations"
              @change="(val) => (formValue.removeRelations = val)"
            >
              {{ tc('remove_relations') }}
            </MCheckbox>
            <MCheckbox
              :checked="formValue.removeApprovalDetails"
              @change="(val) => (formValue.removeApprovalDetails = val)"
            >
              {{ tc('remove_approval_details') }}
            </MCheckbox>
            <MCheckbox
              :checked="formValue.removeDigitalSignatureDetails"
              @change="(val) => (formValue.removeDigitalSignatureDetails = val)"
            >
              {{ tc('remove_digital_signature_details') }}
            </MCheckbox>
          </div>
        </MCol>
      </template>
    </MRow>
  </div>

  <!-- Standard vertical layout for other conversion types -->
  <MRow v-else :gutter="0">
    <MCol :lg="12" :sm="12" auto-size>
      <MRow class="flex">
        <MCol v-if="conversionType === 'inc_to_sr'" :size="6">
          <FlotoFormItem
            id="service_request"
            :label="t('service_request')"
            rules="required|nonzero"
            v-model="formValue.serviceCatalogId"
          >
            <ServiceCatalogPicker
              v-model="formValue.serviceCatalogId"
              as-input
              status="published"
              :allow-clear="false"
            />
          </FlotoFormItem>
        </MCol>
        <template v-if="conversionType === 'inc_to_sr' ? formValue.serviceCatalogId : true">
          <MCol :size="12">
            <FlotoFormItem
              id="overwrite_existing_data"
              :validation-label="t('overwrite_existing_data')"
              class="!mb-0"
            >
              <MCheckbox
                :checked="formValue.overwriteExistingData"
                @change="
                  (val) => emit('update:value', { ...formValue, overwriteExistingData: val })
                "
              >
                {{ tc('overwrite_existing_data') }}
              </MCheckbox>
            </FlotoFormItem>
          </MCol>
          <MCol v-if="conversionType === 'inc_to_sr'" :size="12">
            <FlotoFormItem
              id="remove_previous_tasks"
              :validation-label="t('remove_previous_tasks')"
              class="!mb-0"
            >
              <MCheckbox
                :checked="formValue.removePreviousTasks"
                @change="(val) => (formValue.removePreviousTasks = val)"
              >
                {{ tc('remove_previous_tasks') }}
              </MCheckbox>
            </FlotoFormItem>
          </MCol>
          <MCol :size="12">
            <FlotoFormItem
              id="remove_relations"
              :validation-label="t('remove_relations')"
              class="!mb-0"
            >
              <MCheckbox
                :checked="formValue.removeRelations"
                @change="(val) => (formValue.removeRelations = val)"
              >
                {{ tc('remove_relations') }}
              </MCheckbox>
            </FlotoFormItem>
          </MCol>
          <MCol :size="12">
            <FlotoFormItem
              id="remove_approval_details"
              :validation-label="t('remove_approval_details')"
              class="!mb-0"
            >
              <MCheckbox
                :checked="formValue.removeApprovalDetails"
                @change="(val) => (formValue.removeApprovalDetails = val)"
              >
                {{ tc('remove_approval_details') }}
              </MCheckbox>
            </FlotoFormItem>
          </MCol>
          <MCol :size="12">
            <FlotoFormItem
              id="remove_digital_signature_details"
              :validation-label="t('remove_digital_signature_details')"
              class="!mb-0"
            >
              <MCheckbox
                :checked="formValue.removeDigitalSignatureDetails"
                @change="(val) => (formValue.removeDigitalSignatureDetails = val)"
              >
                {{ tc('remove_digital_signature_details') }}
              </MCheckbox>
            </FlotoFormItem>
          </MCol>
          <MCol v-if="conversionType === 'sr_to_inc'" :size="12" class="mt-2">
            <b> {{ tc('note') }}: </b>
            {{ tc('remove_task_note_for_sr_to_inc') }}
          </MCol>
        </template>
      </MRow>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import ServiceCatalogPicker from '@/components/data-picker/service-catalog-picker.vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'ConversionConfig' })

const serviceCatalogPickerRef = ref(null)

const props = defineProps({
  value: {
    type: Object,
    default: () => ({}),
  },
  conversionType: {
    type: String,
    required: true,
  },
  currentServiceCatalogId: {
    type: Number,
    default: undefined,
  },
})

const { t, tc } = useI18n()

const emit = defineEmits(['update:value'])

const formValue = computed({
  get() {
    return props.value
  },
  set(v) {
    emit('update:value', v)
  },
})

const handleServiceCatalogSelected = (item) => {
  formValue.value.serviceCatalogName = item?.text || ''
}

// Set original service name from picker's loaded data once available
const setOriginalServiceName = () => {
  if (!props.currentServiceCatalogId || !serviceCatalogPickerRef.value) return
  const allServices = serviceCatalogPickerRef.value.loadedServiceCatalog || []
  const original = allServices.find((s) => s.key === props.currentServiceCatalogId)
  if (original) {
    formValue.value.originalServiceCatalogName = original.text || ''
  }
}

watch(
  () => serviceCatalogPickerRef.value?.loadedServiceCatalog,
  (val) => {
    if (val && val.length) {
      setOriginalServiceName()
    }
  },
  { deep: true }
)
</script>
