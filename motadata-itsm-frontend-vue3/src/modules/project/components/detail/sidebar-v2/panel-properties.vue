<template>
  <PanelPropertiesBase
    :resource="resource"
    :module-name="moduleName"
    :disabled="disabled"
    :is-portal="isPortal"
    :update-api="updateApi"
    :available-fields="availableFields"
    :disabled-fields="disabledFields"
    :use-fields="useProjectFields"
    module-term="project"
    @update:model-value="emit('update:modelValue', $event)"
    @edit="emit('edit')"
  />
</template>

<script setup>
import { useProjectFields } from '@/modules/project/composables/useProjectFields'
import PanelPropertiesBase from '@/components/sidebar-v2/panel-properties-base.vue'

defineOptions({ name: 'ProjectPanelProperties' })

defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  updateApi: { type: Function, required: true },
  /** Form fields present on the project form (portal: those the requester may see). */
  availableFields: { type: Array, default: () => [] },
  /** Fields the portal requester may see but not edit. */
  disabledFields: { type: Array, default: () => [] },
  isPortal: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'edit'])
</script>
