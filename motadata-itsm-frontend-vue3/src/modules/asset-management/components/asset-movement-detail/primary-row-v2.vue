<template>
  <DetailMetaRow :entries="metaEntries">
    <!-- Same hook asset and ticket use for a person: the entry carries no text
         value and the drawer renders the name. -->
    <template #entry-icon="{ entry }">
      <FlotoUserDrawer
        v-if="entry.key === 'approvalRequester'"
        show-avatar
        :size="16"
        :user-id="approval.createdById"
      />
      <FlotoDot v-else-if="entry.color" :size="8" :bg="entry.color" />
    </template>
  </DetailMetaRow>
</template>

<script setup>
import { computed, toRef } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAssetMovementStatus } from '@/modules/asset-management/composables/useAssetMovementStatus'
import datetime from '@/filters/datetime'
import DetailMetaRow from '@/components/detail-card/detail-meta-row.vue'
import {
  returnableTypeOptions,
  transferTypeOptions,
  assetMovementApprovalStatusColor,
} from '@/modules/asset-management/helpers/option-map'

defineOptions({ name: 'AssetMovementPrimaryRowV2' })

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  /** The approval being decided, on the approval screen only. */
  approval: { type: Object, default: undefined },
})

const { t, tc } = useI18n()
const { currentStatus, statusLabel } = useAssetMovementStatus(
  toRef(props, 'resource'),
  toRef(props, 'moduleName')
)

const APPROVAL_COLOR = assetMovementApprovalStatusColor()
const RETURNABLE_LABEL = Object.fromEntries(
  [...returnableTypeOptions(), ...transferTypeOptions()].map((o) => [o.key, o.text])
)

const metaEntries = computed(() => {
  const r = props.resource
  const entries = [
    {
      key: 'createdTime',
      label: t('created'),
      value: r.createdTime ? datetime(r.createdTime) : '---',
    },
    {
      key: 'status',
      label: tc('status'),
      value: statusLabel.value || '---',
      color: currentStatus.value.color,
    },
    {
      key: 'movementDate',
      label: t('movement_date'),
      value: r.movementDate ? datetime(r.movementDate, undefined, false) : '---',
    },
    {
      key: 'returnableType',
      label: tc('returnable_type'),
      value: RETURNABLE_LABEL[r.returnableType] || '---',
    },
  ]
  if (r.approvalStatus) {
    entries.push({
      key: 'approvalStatus',
      label: t('approval_status'),
      value: t(r.approvalStatus),
      color: APPROVAL_COLOR[r.approvalStatus],
    })
  }
  if (props.approval?.createdById) {
    entries.push({ key: 'approvalRequester', label: t('approval_requester') })
  }
  return entries
})
</script>
