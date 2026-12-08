<template>
  <DetailHeaderV2
    :resource="resource"
    :module-name="moduleName"
    route-name="asset-management"
    route-action="movement-view"
    :pill-text="resource.name"
    :title-text="tc(resource.movementType)"
  >
    <template #before-title>
      <slot name="before-title" />
    </template>
    <template #actions>
      <template v-if="!disabled && editRoute">
        <MTooltip placement="bottom">
          <template #trigger>
            <!-- Locked: a plain disabled button, with no link around it to follow. -->
            <MButton
              v-if="editDisabled"
              variant="neutral-lighter"
              :shadow="false"
              shape="circle"
              disabled
              :aria-label="t('edit')"
            >
              <MIcon name="lucide-square-pen" size="md" />
            </MButton>
            <FlotoLink
              v-else
              :to="editRoute"
              as-button
              variant="neutral-lighter"
              shape="circle"
              :aria-label="t('edit')"
            >
              <MIcon name="lucide-square-pen" size="md" />
            </FlotoLink>
          </template>
          {{ t('edit') }}
        </MTooltip>
      </template>
      <slot name="title-extra" />
      <!-- Stage-scoped picker as on change/release; repair movements change
           status only through Complete / Cancel, so they get none. -->
      <FlotoStatusPicker
        v-if="statusEditable"
        :model-value="stageStatusId"
        :module-name="moduleName"
        :stage="stageKey"
        :searchable="false"
        @update:model-value="handleStatusChange"
      >
        <template #before-menu>
          <div
            class="px-2 pb-1.5 pt-1 text-[length:var(--text-caption)] font-semibold text-[var(--detail-text-muted,var(--neutral-regular))]"
          >
            {{ stageLabel }}
          </div>
        </template>
        <template #trigger="{ toggle, isOpen }">
          <SplitButton
            class="dv2-status-trigger"
            :open="isOpen"
            :caret-label="t('status')"
            @click="toggle"
            @toggle="toggle"
          >
            <FlotoDot :bg="currentStatus.color" />
            {{ statusLabel || t('status') }}
          </SplitButton>
        </template>
      </FlotoStatusPicker>
      <slot name="actions" />
    </template>
  </DetailHeaderV2>
</template>

<script setup>
import { computed, toRef } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'
import DetailHeaderV2 from '@/components/detail-card/detail-header-v2.vue'
import SplitButton from '@/components/split-button/split-button.vue'
import { useAssetMovementStatus } from '@/modules/asset-management/composables/useAssetMovementStatus'

defineOptions({ name: 'AssetMovementDetailHeaderV2' })

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  /** Edit stays visible but locked outside a draft or a referred-back transfer. */
  editDisabled: { type: Boolean, default: false },
  /** Transfer status can be moved here: open, not on approval, not in an approval stage. */
  statusEditable: { type: Boolean, default: false },
})

const emit = defineEmits(['status-change'])

const { t, tc } = useI18n()
const modulesStore = useModulesStore()
const { currentStatus, stageKey, stageStatusId, stageLabel, statusLabel } = useAssetMovementStatus(
  toRef(props, 'resource'),
  toRef(props, 'moduleName')
)

function handleStatusChange(statusId) {
  if (statusId && statusId !== stageStatusId.value) emit('status-change', statusId)
}

const EDIT_ROUTE_BY_TYPE = {
  send_to_repair: 'movement-sendtorepairedit',
  return_from_repair: 'movement-returnfromrepairedit',
  asset_transfer: 'movement-assettransferedit',
}

const editRoute = computed(() => {
  const name = EDIT_ROUTE_BY_TYPE[props.resource.movementType]
  return name ? modulesStore.getRoute(name, { params: { id: props.resource.id } }) : undefined
})
</script>
