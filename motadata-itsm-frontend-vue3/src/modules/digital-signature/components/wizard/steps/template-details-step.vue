<template>
  <div class="px-6 py-6 max-w-4xl">
    <FlotoForm ref="formRef" @submit="handleSubmit">
      <MRow :gutter="[0, 20]">
        <!-- Template Name -->
        <MCol :size="12">
          <FlotoFormItem
            :model-value="modelValue.name"
            @update:model-value="updateField('name', $event)"
            :label="t('template_name')"
            rules="required"
            :placeholder="t('template_name')"
          />
        </MCol>

        <!-- Template Description -->
        <MCol :size="12">
          <FlotoFormItem
            :model-value="modelValue.description"
            @update:model-value="updateField('description', $event)"
            :label="t('template_description')"
            type="textarea"
            :placeholder="t('template_description')"
            :rows="3"
          />
        </MCol>
        <MCol :size="12">
          <FlotoFormItem
            :model-value="modelValue.module"
            @update:model-value="updateField('module', $event)"
            :label="t('module')"
            rules="required"
          >
            <FlotoModuleSelector
              :model-value="modelValue.module"
              @update:model-value="updateField('module', $event)"
              as-dropdown
              :disabled="Boolean(modelValue.id)"
              :available-modules="templateAvailableModules"
              @change="onModuleChange"
            />
          </FlotoFormItem>
        </MCol>

        <!-- Provider: options show name, value (id) is sent to API -->
        <MCol :size="12">
          <FlotoFormItem
            :model-value="modelValue.providerId"
            @update:model-value="updateField('providerId', $event)"
            :label="t('provider')"
            rules="required"
          >
            <FlotoDropdownPicker
              :model-value="modelValue.providerId"
              @update:model-value="updateField('providerId', $event)"
              :options="providerOptions"
              :placeholder="t('select_provider_name')"
              :allow-clear="false"
              class="w-full"
              :disabled="providersLoading"
              as-input
            />
          </FlotoFormItem>
        </MCol>

        <!-- Service: shown when module is SERVICE_CATALOG; selected id is sent as serviceCatalogId -->
        <MCol v-if="modelValue.module === Constants.SERVICE_CATALOG" :size="12">
          <FlotoFormItem
            :model-value="modelValue.serviceCatalogId"
            @update:model-value="updateField('serviceCatalogId', $event)"
            :label="t('service_catalog')"
            :rules="
              modelValue.module === Constants.SERVICE_CATALOG ? 'required|nonzero' : undefined
            "
          >
            <ServiceCatalogPicker
              :model-value="modelValue.serviceCatalogId"
              @update:model-value="updateField('serviceCatalogId', $event)"
              status="published"
              :disabled="Boolean(modelValue.id)"
              as-input
              class="w-full"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <template #submit>
        <span />
      </template>
    </FlotoForm>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import Constants from '@constants'
import { searchProvidersApi } from '../../../digital-signature-api'
import ServiceCatalogPicker from '@/components/data-picker/service-catalog-picker.vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'TemplateDetailsStep' })

const props = defineProps({
  modelValue: { type: Object, required: true },
})

const emit = defineEmits(['update:modelValue', 'submit', 'change-module'])

const { t } = useI18n()
const formRef = ref(null)
const providers = ref([])
const providersLoading = ref(false)

const providerOptions = computed(() => providers.value.map((p) => ({ value: p.id, text: p.name })))

const templateAvailableModules = [
  Constants.REQUEST,
  Constants.SERVICE_CATALOG,
  Constants.CHANGE,
  Constants.PURCHASE,
  Constants.CONTRACT,
]

const MODULE_TO_REF_MODEL = {
  request: 'REQUEST',
  service_catalog: 'SERVICE_CATALOG',
  change: 'CHANGE',
  purchase: 'PURCHASE',
  contract: 'CONTRACT',
}

const onModuleChange = () => {
  emit('change-module')
}

const fetchProviders = async () => {
  providersLoading.value = true
  try {
    const response = await searchProvidersApi(undefined, 1000)
    providers.value = response?.items ?? []
  } catch {
    providers.value = []
  } finally {
    providersLoading.value = false
    // Auto-select first provider when creating a template and none selected
    if (!props.modelValue.id && providers.value.length > 0) {
      const current = props.modelValue.providerId
      if (current == null || current === '' || current === 0) {
        updateField('providerId', providers.value[0].id)
      }
    }
  }
}

const updateField = (field, value) => {
  const next = { ...props.modelValue, [field]: value }
  if (field === 'module') {
    next.refModel = MODULE_TO_REF_MODEL[value] ?? 'REQUEST'
    if (value !== Constants.SERVICE_CATALOG) {
      next.serviceCatalogId = 0
    }
  }
  if (field === 'providerId') {
    next.provider = value != null && value !== '' ? Number(value) || value : undefined
  }
  if (field === 'serviceCatalogId') {
    next.serviceCatalogId = value != null && value !== '' ? Number(value) || 0 : 0
  }
  emit('update:modelValue', next)
}

const handleSubmit = async () => {
  const valid = await formRef.value?.validate()
  if (valid) {
    emit('submit')
  }
}

const validate = () => formRef.value?.validate()

onMounted(fetchProviders)

defineExpose({ validate })
</script>
