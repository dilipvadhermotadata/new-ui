<template>
  <EntityCardItem
    class="asset-card"
    :item="item"
    :columns="fields"
    :display-id="displayId"
    :title="title"
    :link="link"
  >
    <template #icon>
      <EntityIconBadge>
        <AssetTypeIcon
          v-if="isCmdb ? item.ciTypeId : item.assetTypeId"
          :asset-type-id="isCmdb ? undefined : item.assetTypeId"
          :ci-type-id="isCmdb ? item.ciTypeId : undefined"
          size="md"
        />
        <MIcon v-else name="window-maximize" size="lg" />
      </EntityIconBadge>
    </template>

    <!-- #status, not #actions: the reference keeps the card's controls in the
         top-right corner, always visible, rather than parking them under the
         fields — same as the computer and command cards. -->
    <template v-if="$slots.actions" #status>
      <slot name="actions" />
    </template>

    <template #field-assetTypeId="{ value }">
      <span class="inline-flex items-center gap-1.5 min-w-0">
        <AssetTypeIcon v-if="value" :asset-type-id="value" size="sm" class="shrink-0" />
        <FlotoAssetTypePicker :model-value="value" disabled />
      </span>
    </template>
    <template #field-ciTypeId="{ value }">
      <span class="inline-flex items-center gap-1.5 min-w-0">
        <AssetTypeIcon v-if="value" :ci-type-id="value" size="sm" class="shrink-0" />
        <FlotoCITypePicker :model-value="value" disabled />
      </span>
    </template>
    <template #field-statusId="{ value }">
      <FlotoStatusPicker
        :module-name="isCmdb ? constants.CMDB : constants.ASSET"
        :model-value="isCmdb ? item.ciStatusId : value"
        placeholder="---"
        disabled
      />
    </template>
    <template #field-impactId="{ value }">
      <FlotoImpactPicker :model-value="value" placeholder="---" disabled />
    </template>
    <template #field-swTypeId="{ value }">
      <SoftwareTypePicker :model-value="value" placeholder="---" disabled />
    </template>
    <template #field-managedByGroupId="{ value }">
      <FlotoTechnicianGroupPicker :model-value="value" :as-input="false" disabled />
    </template>
    <template #field-managedById="{ value }">
      <FlotoTechnicianPicker :model-value="value" :group-id="item.managedByGroupId" disabled />
    </template>
    <template #field-assignedUserIds="{ value }">
      <FlotoRequesterPicker
        :model-value="value || undefined"
        multiple
        as-tag
        placeholder="---"
        dropdown-size="small"
        disabled
      />
    </template>
    <template v-for="key in DATE_KEYS" :key="key" #[`field-${key}`]="{ value }">
      {{ value ? datetime(value) : '---' }}
    </template>
  </EntityCardItem>
</template>

<script setup>
import { computed, useSlots } from 'vue'
import EntityCardItem from '@components/entity-card-item.vue'
import EntityIconBadge from '@/components/entity-icon-badge.vue'
import AssetTypeIcon from '@/components/custom-icon/asset-type-icon.vue'
import SoftwareTypePicker from '@/components/data-picker/software-type-picker.vue'
import datetime from '@/filters/datetime'
import constants from '@/constants'

defineOptions({ name: 'AssetCardItem' })

const props = defineProps({
  item: { type: Object, required: true },
  // Same column descriptors the table renders, so both views stay in sync.
  columns: { type: Array, default: () => [] },
  moduleName: { type: String, required: true },
  // Route-location object — same shape modulesStore.getModuleRoute() returns.
  // '' means "no link" (e.g. non-linkable list).
  link: { type: [Object, String], default: '' },
})

const $slots = useSlots()

const DATE_KEYS = [
  'createdTime',
  'updatedTime',
  'lastDiscoveredTime',
  'assignmentTime',
  'acquitionTime',
  'lastAgentSyncTime',
]
const SKIPPED_KEYS = ['displayName', 'actions', 'barcodeAndQrcode']

const isCmdb = computed(() => props.moduleName === constants.CMDB)

const displayId = computed(() => (isCmdb.value ? props.item.ciName : props.item.name))

const title = computed(() =>
  isCmdb.value ? props.item.ciDisplayName : props.item.displayName || props.item.name
)

const fields = computed(() => props.columns.filter((c) => !SKIPPED_KEYS.includes(c.key)))
</script>
