<template>
  <MRow :gutter="0">
    <MCol :lg="12" :sm="12" auto-size>
      <PlatformUninstallAction
        :form-data="formData"
        variant="policy"
        :detected-commands="detectedCommands"
      />
    </MCol>
  </MRow>
</template>

<script setup>
import { computed } from 'vue'
import PlatformUninstallAction from '@/modules/asset-management/components/shared/platform-uninstall-action.vue'
import { platformActionsToMap } from '@/modules/asset-management/helpers/os-uninstall-config'

defineOptions({ name: 'UninstallCommandForm' })

const props = defineProps({
  formData: { type: Object, required: true },
})

// Hydrate the OS tabs from the returned platformActions. Legacy policies (no
// platformActions, only flat fields) seed the Windows tab so they still open.
if (!props.formData.platformActionMap) {
  props.formData.platformActionMap = platformActionsToMap(props.formData.platformActions, {
    actionType: props.formData.uninstallCommandType,
    silentUninstallCommand: props.formData.silentUninstallCommand,
    uninstallScript: props.formData.uninstallScript,
    scriptType: props.formData.scriptType,
  })
}

// Pre-fill source for the "Generate Uninstall String" option. The server-resolved
// command source was removed with PSR_002 (TFS-42940), so there is no detected
// source; pre-fill falls back to the command already saved on the tab.
const detectedCommands = computed(() => {
  const map = props.formData.platformActionMap
  const detected = ''
  return Object.keys(map).reduce((acc, os) => {
    acc[os] = map[os].silentUninstallCommand || detected
    return acc
  }, {})
})
</script>
