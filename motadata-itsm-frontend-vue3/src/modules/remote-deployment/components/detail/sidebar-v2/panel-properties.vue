<template>
  <PanelFieldsBase
    :resource="resource"
    :module-name="moduleName"
    :disabled="disabled"
    :use-fields="useRemoteDeploymentFields"
    :sections="SECTIONS"
    :pref-module-name="moduleName"
    @update:model-value="emit('update:model-value', $event)"
  />
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useRemoteDeploymentFields } from '@/modules/remote-deployment/composables/useRemoteDeploymentFields'
import PanelFieldsBase from '@/components/sidebar-v2/panel-fields-base.vue'

defineOptions({ name: 'RemoteDeploymentPanelProperties' })

defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:model-value'])

const { t } = useI18n()

const SECTIONS = computed(() => [
  { key: 'key', view: 'key_information', icon: 'lucide-file-text', label: t('key_information') },
  // `info-circle`: the registered lucide set has no `info`.
  {
    key: 'system',
    view: 'system_information',
    icon: 'info-circle',
    label: t('system_information'),
  },
])
</script>
