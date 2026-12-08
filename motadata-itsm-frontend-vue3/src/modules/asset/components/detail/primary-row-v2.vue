<template>
  <DetailMetaRow
    :entries="metaEntries"
    :tags="systemTags"
    @tag-click="onTagClick"
    @tag-close="onTagClose"
  >
    <!-- Same hook ticket uses for its assignee avatar: the entry carries no
         text value and the drawer renders the name itself. -->
    <template #entry-icon="{ entry }">
      <FlotoUserDrawer
        v-if="entry.key === 'managed_by' && resource.managedById"
        show-avatar
        :size="16"
        :user-id="resource.managedById"
        :disabled="true"
      />
      <template v-else-if="entry.key === 'used_by'">
        <FlotoUserDrawer
          v-for="userId in visibleUsedByIds"
          :key="userId"
          show-avatar
          :size="16"
          :user-id="userId"
          :disabled="true"
        />
        <MTooltip v-if="hiddenUsedByIds.length" placement="top">
          <template #trigger>
            <span
              class="detail-count-badge rounded bg-[var(--grid-header-hover-bg)] text-neutral-regular"
            >
              +{{ hiddenUsedByIds.length }}
            </span>
          </template>
          <div class="flex flex-col gap-1">
            <FlotoUserDrawer
              v-for="userId in hiddenUsedByIds"
              :key="userId"
              :user-id="userId"
              :disabled="true"
            />
          </div>
        </MTooltip>
      </template>
      <FlotoDot v-else-if="entry.color" :size="8" :bg="entry.color" />
    </template>
  </DetailMetaRow>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useStatusComputed } from '@/state/status/helpers'
import { useImpactComputed } from '@/state/impact/helpers'
import { useAssetTypeComputed } from '@/state/asset-type/helpers'
import { useCiTypeComputed } from '@/state/ci-type/helpers'
import { useUserGroupComputed } from '@/state/user-group/helpers'
import { findValueObject } from '@data/recursive'
import datetime from '@/filters/datetime'
import timeago from '@/filters/timeago'
import DetailMetaRow from '@/components/detail-card/detail-meta-row.vue'
import { useSystemTagPills } from '@/modules/asset/composables/useSystemTagPills'
import {
  stockLevelOf,
  STOCK_LEVEL_COLOR,
  STOCK_LEVEL_LABEL_KEY,
} from '@/modules/asset/helpers/stock-level'
import constants from '@/constants'

defineOptions({ name: 'AssetPrimaryRowV2' })

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, default: 'asset_hardware' },
  disabled: { type: Boolean, default: false },
  isApproval: { type: Boolean, default: false },
  approval: { type: Object, default: undefined },
  eoslData: { type: Object, default: undefined },
  updateApi: { type: Function, required: true },
  /** Drives the "Approvals N Pending" entry; the parent owns the fetch. */
  pendingApprovalCount: { type: Number, default: 0 },
})

const emit = defineEmits(['identifiedAsProblem'])

const { t, tc } = useI18n()
const { assetStatus, cmdbStatus } = useStatusComputed()
const { impacts } = useImpactComputed()
const { assetTypes } = useAssetTypeComputed()
const { ciTypes } = useCiTypeComputed()
const { technicianGroups } = useUserGroupComputed()

const isCmdb = computed(() => props.moduleName === constants.CMDB)

// Software and consumables have no per-user holder; the sidebar (useAssetFields
// `usedBy`) drops the field for them too.
const supportsUsedBy = computed(
  () => ![constants.ASSET_SOFTWARE, constants.ASSET_CONSUMABLE].includes(props.moduleName)
)

// System tags ride the same fit sequence as the entries, so they fold into
// "+N" instead of squeezing the labelled fields out.
const { tags: systemTags } = useSystemTagPills(
  () => props.resource,
  () => props.moduleName,
  { disabled: () => props.disabled, eoslData: () => props.eoslData }
)

function onTagClick(tag) {
  if (tag.key === 'identified_as_problem') emit('identifiedAsProblem')
}

function onTagClose(tag) {
  if (tag.key === 'spam') props.updateApi({ id: props.resource.id, spam: false })
}

const currentAssetType = computed(() =>
  isCmdb.value
    ? findValueObject(ciTypes.value || [], props.resource.ciTypeId)
    : findValueObject(assetTypes.value || [], props.resource.assetTypeId)
)

// getAssetStatus / getCmdbStatus project each status to { key, text, color } —
// not { id, name } — so both the lookup key and the label differ from impacts.
const currentStatus = computed(() => {
  const list = (isCmdb.value ? cmdbStatus.value : assetStatus.value) || []
  const id = isCmdb.value ? props.resource.ciStatusId : props.resource.statusId
  return list.find((s) => s.key === id) || {}
})

const currentImpact = computed(
  () => (impacts.value || []).find((i) => i.id === props.resource.impactId) || {}
)

const managedByGroupName = computed(
  () =>
    ((technicianGroups.value || []).find((g) => g.id === props.resource.managedByGroupId) || {})
      .name
)

// Reference shows the first holder plus a "+N" pill rather than every avatar,
// so a widely-shared asset can't push the rest of the meta bar off-screen.
const USED_BY_VISIBLE = 1
const usedByIds = computed(() => props.resource.assignedUserIds || [])
const visibleUsedByIds = computed(() => usedByIds.value.slice(0, USED_BY_VISIBLE))
const hiddenUsedByIds = computed(() => usedByIds.value.slice(USED_BY_VISIBLE))

// An asset and its CI are two records sharing one id, so the counterpart's
// identifiers ride along on this payload rather than needing a second fetch.
const linkedRecordLabel = computed(() => {
  const hasLink = isCmdb.value ? props.resource.asset : props.resource.ci
  if (!hasLink) return ''
  return [props.resource.ciName, props.resource.ciDisplayName].filter(Boolean).join(' ')
})

// Consumables only: "Stock ● 6 Low Stock", tinted by level like the reference.
const stockEntry = computed(() => {
  if (props.moduleName !== constants.ASSET_CONSUMABLE) return null
  const available = props.resource.availableQuantity
  const level = stockLevelOf(props.resource)
  if (!level) return null
  const color = STOCK_LEVEL_COLOR[level]
  return {
    key: 'stock',
    label: t('stock'),
    color,
    valueStyle: { color },
    value: `${available} ${t(STOCK_LEVEL_LABEL_KEY[level])}`,
  }
})

const metaEntries = computed(() => {
  const entries = []
  if (currentAssetType.value?.name) {
    entries.push({
      key: 'asset_type',
      label: isCmdb.value ? tc('ci_type') : tc('asset_type'),
      value: currentAssetType.value.name,
    })
  }
  if (props.resource.createdAt) {
    entries.push({
      key: 'created',
      label: t('created'),
      value: `${datetime(props.resource.createdAt)} (${timeago(props.resource.createdAt)})`,
    })
  }
  if (currentStatus.value.text) {
    entries.push({
      key: 'status',
      label: t('status'),
      color: currentStatus.value.color,
      value: currentStatus.value.text,
    })
  }
  // Ownership fields stay in the row even when nobody holds them: the reference
  // always lists them, the sidebar already reports them as Unassigned, and an
  // entry that comes and goes made the row's shape depend on the record.
  if (supportsUsedBy.value) {
    entries.push({
      key: 'used_by',
      label: tc('used_by'),
      ...(usedByIds.value.length ? {} : { value: t('unassigned') }),
    })
  }
  if (stockEntry.value) {
    entries.push(stockEntry.value)
  }
  if (currentImpact.value.name) {
    entries.push({
      key: 'impact',
      label: t('impact'),
      color: currentImpact.value.color,
      value: currentImpact.value.name,
    })
  }
  entries.push({
    key: 'managed_by_group',
    label: tc('managed_by_group', 1),
    value: managedByGroupName.value || t('unassigned'),
  })
  entries.push({
    key: 'managed_by',
    label: tc('managed_by'),
    ...(props.resource.managedById ? {} : { value: t('unassigned') }),
  })
  // Only when the pair actually exists — an asset with no CI (or a CI with no
  // asset) has nothing to point at, unlike the always-present fields above.
  if (linkedRecordLabel.value) {
    entries.push({
      key: 'linked_record',
      label: isCmdb.value ? tc('asset') : tc('ci'),
      value: linkedRecordLabel.value,
    })
  }
  if (props.pendingApprovalCount > 0) {
    entries.push({
      key: 'approvals',
      label: tc('approval', 2),
      color: 'var(--secondary-orange)',
      value: t('count_pending', { count: props.pendingApprovalCount }),
    })
  }
  return entries
})

defineExpose({ metaEntries, systemTags })
</script>
