<template>
  <!-- Pins and card order are stored under a fixed module, not the page's own. -->
  <PanelFieldsBase
    :resource="resource"
    :disabled="disabled"
    :use-fields="usePatchFields"
    :sections="SECTIONS"
    :pref-module-name="constants.PATCH"
    @update:model-value="emit('update:model-value', $event)"
  />
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { usePatchFields } from '@/modules/patch/composables/usePatchFields'
import PanelFieldsBase from '@/components/sidebar-v2/panel-fields-base.vue'

defineOptions({ name: 'PatchPanelProperties' })

defineProps({
  resource: { type: Object, required: true },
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
