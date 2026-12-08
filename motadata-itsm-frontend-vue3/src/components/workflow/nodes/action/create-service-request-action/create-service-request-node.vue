<template>
  <div>
    <FlotoFormItem
      :label="t('service_catalog')"
      rules="required|nonzero"
      :model-value="serviceCatalogId"
    >
      <ServiceCatalogPicker
        v-model="serviceCatalogId"
        mandatory
        as-input
        status="published"
        :label="tc('service_catalog')"
      />
    </FlotoFormItem>
    <FlotoFormItem
      v-if="serviceCatalogId"
      :validation-label="t('workflowModule.action')"
      rules="required"
      :model-value="actions"
    >
      <UpdateActionList
        :key="serviceCatalogId"
        class="mt-1.5"
        ref="actionListRef"
        v-bind="$attrs"
        v-model="actions"
        :action-options="actionOptions"
        :show-labels="true"
        :use-description="true"
        :module-name="constants.SERVICE_CATALOG"
        :parent-id="serviceCatalogId"
        :sub-module-name="workflowContext?.subModuleName"
        :value-size="6"
        :action-size="6"
        @description-change="handleDescriptionChange"
      />
    </FlotoFormItem>
  </div>
</template>

<script setup>
import { ref, computed, watch, inject, onMounted } from 'vue'
import { formatSetDescriptions } from '../set-description'
import constants from '@/constants'
import { useI18n } from '@/composables/useI18n'
import { getSupportedActionsDataApi } from '@modules/advanced-workflow/advanced-workflow-api'
import ServiceCatalogPicker from '@/components/data-picker/service-catalog-picker.vue'
import UpdateActionList from '../update-action/update-action-list.vue'

defineOptions({ name: 'CreateServiceRequestNode', inheritAttrs: false })

const props = defineProps({
  modelValue: { type: Object, required: true },
  type: { type: String, default: 'create' },
  showLabels: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'output-change', 'description-change'])

const { t, tc } = useI18n()

const canvasContext = inject('canvasContext')
const workflowContext = inject('workflowContext')

const serviceCatalogActionOptions = ref([])
const loading = ref(false)

const node = computed(() => canvasContext?.selectedNode)

const serviceCatalogId = computed({
  get() {
    return props.modelValue.serviceCatalogId
  },
  set(value) {
    emit('update:modelValue', {
      ...props.modelValue,
      serviceCatalogId: value,
    })
  },
})

const actions = computed({
  get() {
    return props.modelValue.actions
  },
  set(value) {
    emit('update:modelValue', {
      ...props.modelValue,
      actions: value,
      actionType: 'createRecordAction',
    })
  },
})

const actionOptions = computed(() => {
  return (
    serviceCatalogActionOptions.value.filter((a) =>
      props.type === 'create'
        ? a.supportedGroupTypes?.includes('create_entry') || a.propKey === 'create_entry'
        : a.supportedGroupTypes?.includes('update_entry') || a.propKey === 'update_entry'
    ) || []
  )
})

watch(
  serviceCatalogId,
  (newVal, oldValue) => {
    if (newVal) {
      loading.value = true
      getSupportedActionsDataApi(node.value?.attributes?.nodeActionCategory?.key, newVal, null)
        .then((actions) => {
          if (oldValue && oldValue !== newVal) {
            emit('update:modelValue', {
              ...props.modelValue,
              actions: [],
            })
          }
          serviceCatalogActionOptions.value = actions
        })
        .catch(() => {
          serviceCatalogActionOptions.value = []
        })
        .finally(() => {
          loading.value = false
        })
    }
    outputChange()
  },
  { immediate: true }
)

onMounted(() => {
  outputChange()
})

function outputChange() {
  emit('output-change', {
    model: node.value?.moduleName,
    ...(serviceCatalogId.value && { serviceCatalogId: serviceCatalogId.value }),
    type: 'record',
  })
}

function handleDescriptionChange(descriptions) {
  emit('description-change', formatSetDescriptions(descriptions))
}
</script>
