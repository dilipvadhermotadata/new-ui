<template>
  <FlotoForm ref="formRef" @submit="handleFormSubmitted">
    <MRow :gutter="0">
      <MCol :size="12">
        <MRow :gutter="0" class="flex-1">
          <MCol :size="6">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItem
                  id="display-name-input"
                  v-model="formValue.displayName"
                  :label="t('name')"
                  :placeholder="t('name')"
                  rules="required|short_text"
                />
              </MCol>
            </MRow>
          </MCol>
          <MCol :size="12">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItem
                  id="description-input"
                  v-model="formValue.description"
                  vid="maindescription"
                  :label="t('description')"
                  rules="description"
                  :rows="2"
                  :placeholder="t('description_instruction')"
                  type="textarea"
                />
              </MCol>
            </MRow>
          </MCol>
          <MCol :size="6">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItem
                  id="asse-type-id-picker"
                  v-model="formValue.assetTypeId"
                  :label="tc('asset_type')"
                  rules="required|nonzero"
                >
                  <FlotoAssetTypePicker
                    v-model="formValue.assetTypeId"
                    :available-asset-type="getAssetTypeSystemName.computer"
                    mandatory
                    as-input
                  />
                </FlotoFormItem>
              </MCol>
            </MRow>
          </MCol>
          <MCol :size="6">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItem id="technician-ids-picker" :label="tc('notify_to')">
                  <FlotoTechnicianPicker
                    :model-value="formValue.technicianIds"
                    multiple
                    mandatory
                    as-input
                    @update:model-value="formValue.technicianIds = $event"
                  />
                </FlotoFormItem>
              </MCol>
            </MRow>
          </MCol>
          <MCol :size="12">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <h5>{{ tc('baseline_attribute', 2) }}</h5>
                <MDivider class="mt-0" />
              </MCol>
            </MRow>
          </MCol>
          <MCol :size="12">
            <MRow :gutter="0">
              <MCol class="target-container mx-2">
                <FlotoFormItem
                  id="rules-input"
                  v-model="formValue.rules"
                  :label="tc('baseline_attribute', 2)"
                  rules="required"
                >
                  <div class="flex flex-1 flex-col min-h-0">
                    <BaselineAttributeComponent v-model="formValue.rules" scrollable />
                  </div>
                </FlotoFormItem>
              </MCol>
            </MRow>
          </MCol>
          <MCol v-if="formValue.assetTypeId" :size="12" class="mt-2">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <h5>{{ tc('auto_assignment') }}</h5>
                <MDivider class="mt-0" />
              </MCol>
            </MRow>
          </MCol>
          <MCol :size="12">
            <BaselineAutoAssignment v-model="formValue" :validate-form="validateForm" />
          </MCol>
        </MRow>
      </MCol>
    </MRow>
    <MDivider />
    <template #submit>
      <span />
    </template>
  </FlotoForm>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import BaselineAttributeComponent from '@/components/baseline-attribute-component/baseline-attribute-component.vue'
import { getAssetTypeSystemName } from '@/modules/asset/helpers/asset-type'
import { getSupportedQualApi } from '../../api/manage-baseline-api'
import BaselineAutoAssignment from './baseline-auto-assignment.vue'

defineOptions({ name: 'BaselineForm' })

const { t, tc } = useI18n()

const props = defineProps({
  defaultValue: {
    type: Object,
    default: () => ({}),
  },
  processing: { type: Boolean, default: false },
  withSubmit: { type: Boolean, default: true },
})

const emit = defineEmits(['submit', 'change'])

const formRef = ref(null)
const baseline = ref({ ...props.defaultValue })
const supportedQual = ref({})

const formValue = computed({
  get() {
    if (props.withSubmit) {
      return baseline.value
    }
    return props.defaultValue
  },
  set(value) {
    if (props.withSubmit) {
      baseline.value = value
    } else {
      emit('change', value)
    }
  },
})

onMounted(() => {
  getSupportedQualApi().then((data) => {
    supportedQual.value = Object.freeze(data)
  })
})

const validateForm = () => {
  return formRef.value.validate()
}

const handleFormSubmitted = () => {
  emit('submit', baseline.value)
}

const submit = () => {
  formRef.value.submit()
}

defineExpose({ submit })
</script>
