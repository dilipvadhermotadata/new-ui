<template>
  <BulkActionMenu :actions="actions">
    <template #installPatch="{ hide }">
      <DeployAction
        :endpoint-ids="selectedItemIds"
        :title="`${t('install_patch')}`"
        v-bind="attrs"
        @trigger="hide"
      />
    </template>
    <template #uninstallPatch="{ hide }">
      <DeployAction
        :title="`${t('uninstall_patch')}`"
        action="uninstall"
        :endpoint-ids="selectedItemIds"
        v-bind="attrs"
        @trigger="hide"
      />
    </template>
    <template #manualPatch="{ hide }">
      <Archive
        :title="`${t('manual_patch')}`"
        action="manual"
        v-bind="attrs"
        :module-name="moduleName"
        @done="handleBulkDelete"
        @trigger="hide"
      />
    </template>
  </BulkActionMenu>
</template>

<script setup>
import { computed, useAttrs } from 'vue'
import { useI18n } from '@/composables/useI18n'
import BulkActionMenu from '@components/bulk-action-menu.vue'
import DeployAction from '@modules/patch/components/action-menu-items/deploy-action.vue'
import Archive from '@modules/patch/components/action-menu-items/archive.vue'

defineOptions({ name: 'BulkActions' })

const props = defineProps({
  mode: { type: String, default: undefined },
  selectedItemIds: { type: Array, required: true },
  toggleSelectAll: { type: Function, required: true },
  refreshList: { type: Function, required: true },
  moduleName: { type: String, required: true },
  allowManualPatchAction: { type: Boolean, default: false },
})
const emit = defineEmits(['delete'])
const attrs = useAttrs()

const { t, tc } = useI18n()

const actions = computed(() => {
  let a = []
  if (props.mode === 'missing') a = ['installPatch']
  if (props.mode === 'installed') a = ['uninstallPatch']
  if (props.allowManualPatchAction) a = [...a, 'manualPatch']
  return a
})

function handleBulkDelete() {
  emit('delete', props.selectedItemIds)
}
</script>
