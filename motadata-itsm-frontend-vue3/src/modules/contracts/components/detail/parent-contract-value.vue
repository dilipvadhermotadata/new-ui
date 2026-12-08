<template>
  <div class="flex min-w-0 items-center gap-1">
    <!-- Always editable, so the parent can be changed (or cleared) right here.
         Listens for update:model-value: the dropdown never emits `change`. -->
    <ContractPicker
      :model-value="modelValue"
      class="min-w-0 flex-1"
      :disabled="disabled"
      :placeholder="disabled ? '---' : undefined"
      :exluded-ids="[contractId]"
      :exluded-parent-ids="[contractId]"
      :exluded-renewal-parent-ids="[contractId]"
      :get-popup-container="getPopupContainer"
      allow-clear
      as-input
      input-classes="material-input-no-border"
      @update:model-value="emit('change', $event || 0)"
    />
    <!-- The legacy tags row linked to the parent; this keeps that way in. -->
    <MTooltip v-if="modelValue" placement="top">
      <template #trigger>
        <FlotoLink target="_blank" :to="parentRoute" class="shrink-0" :aria-label="t('open')">
          <MIcon name="lucide-external-link" size="sm" class="sidebar-v2-panel-expand-icon" />
        </FlotoLink>
      </template>
      {{ t('open') }}
    </MTooltip>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'
import { popupAtBody as getPopupContainer } from '@/utils/popup'
import ContractPicker from '@/components/data-picker/contract-picker.vue'

defineOptions({ name: 'ParentContractValue' })

const props = defineProps({
  modelValue: { type: Number, default: undefined },
  /** The contract being viewed — it can't be its own parent. */
  contractId: { type: Number, required: true },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['change'])

const { t } = useI18n()
const modulesStore = useModulesStore()

const parentRoute = computed(() =>
  modulesStore.getModuleRoute('contract', 'view', { params: { id: props.modelValue } })
)
</script>
