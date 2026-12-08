<template>
  <PanelPropertiesBase
    v-bind="props"
    :use-fields="useSoftwareLicenseFields"
    module-term="license"
    @update:model-value="emit('update:modelValue', $event)"
    @edit="emit('edit')"
  />
</template>

<script setup>
import { useSoftwareLicenseFields } from '@/modules/software-license/composables/useSoftwareLicenseFields'
import PanelPropertiesBase from '@/components/sidebar-v2/panel-properties-base.vue'

defineOptions({ name: 'SoftwareLicensePanelProperties' })

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  updateApi: { type: Function, required: true },
})

const emit = defineEmits(['update:modelValue', 'edit'])
</script>
