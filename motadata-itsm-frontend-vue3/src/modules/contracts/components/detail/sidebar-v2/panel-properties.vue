<template>
  <PanelPropertiesBase
    v-bind="props"
    :use-fields="useContractFields"
    module-term="contract"
    @update:model-value="emit('update:modelValue', $event)"
    @edit="emit('edit')"
  />
</template>

<script setup>
import { useContractFields } from '@/modules/contracts/composables/useContractFields'
import PanelPropertiesBase from '@/components/sidebar-v2/panel-properties-base.vue'

defineOptions({ name: 'ContractPanelProperties' })

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  updateApi: { type: Function, required: true },
})

const emit = defineEmits(['update:modelValue', 'edit'])
</script>
