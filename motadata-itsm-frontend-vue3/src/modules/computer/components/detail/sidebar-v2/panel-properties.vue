<template>
  <PanelFieldsBase
    :resource="resource"
    :module-name="moduleName"
    :disabled="disabled"
    :use-fields="useComputerFields"
    :sections="SECTIONS"
    :pref-module-name="moduleName"
    @update:model-value="emit('update:model-value', $event)"
  />
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useComputerFields } from '@/modules/computer/composables/useComputerFields'
import PanelFieldsBase from '@/components/sidebar-v2/panel-fields-base.vue'

defineOptions({ name: 'ComputerPanelProperties' })

defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:model-value'])

const { t } = useI18n()

const SECTIONS = computed(() => [
  { key: 'fields', view: 'key_information', icon: 'lucide-file-text', label: t('key_information') },
  // Scan dates keep their own card, the way the legacy sidebar split them off.
  { key: 'scan', view: 'scan_information', icon: 'sync', label: t('scan_info') },
])
</script>
