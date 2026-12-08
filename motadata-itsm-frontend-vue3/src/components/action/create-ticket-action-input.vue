<template>
  <FlotoFormItem
    id="smart-filed-picker"
    v-model="serviceCatalogId"
    :label="tc('service_catalog')"
    rules="required|nonzero"
  >
    <ServiceCatalogPicker v-model="serviceCatalogId" as-input status="published" />
  </FlotoFormItem>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import ServiceCatalogPicker from '@/components/data-picker/service-catalog-picker.vue'

defineOptions({ name: 'CreateTicketActionInput' })

const props = defineProps({
  modelValue: { type: Object, default: undefined },
})

const emit = defineEmits(['update:modelValue'])

const { tc } = useI18n()

const serviceCatalogId = computed({
  get() {
    return (props.modelValue || {}).serviceCatalogId
  },
  set(serviceCatalogId) {
    emit('update:modelValue', { ...(props.modelValue || {}), serviceCatalogId })
  },
})
</script>
