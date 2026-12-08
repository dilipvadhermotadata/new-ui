<template>
  <!-- mb-0!: the section card's own bottom margin would stack on the grid gap. -->
  <DetailCard variant="section" icon="app-window" :title="t('software_details')" class="mb-0!">
    <template v-if="canEdit" #header-actions>
      <MTooltip>
        <template #trigger>
          <MButton
            variant="transparent"
            shape="circle"
            size="small"
            :shadow="false"
            :aria-label="t('edit')"
            @click="emit('edit')"
          >
            <MIcon name="lucide-square-pen" size="md" class="text-primary-on-hover" />
          </MButton>
        </template>
        {{ t('edit') }}
      </MTooltip>
    </template>
    <!-- Publisher / type / category are id references, so these read through
         the same pickers the list columns use. -->
    <div class="overview-rows overview-rows--split">
      <div class="overview-row">
        <span class="overview-row-label">{{ tc('publisher') }}</span>
        <span class="overview-row-value text-ellipsis">
          <ManufacturerPicker
            v-if="resource.manufacturerId"
            :key="resource.manufacturerId"
            :model-value="resource.manufacturerId"
            as-input
            text-only
            disabled
            :placeholder="NO_VALUE"
          />
          <span v-else class="is-empty">{{ NO_VALUE }}</span>
        </span>
      </div>
      <div class="overview-row">
        <span class="overview-row-label">{{ t('software_cost') }}</span>
        <span class="overview-row-value" :class="{ 'is-empty': softwareCost === NO_VALUE }">
          {{ softwareCost }}
        </span>
      </div>
      <div class="overview-row">
        <span class="overview-row-label">{{ t('license_type') }}</span>
        <span class="overview-row-value text-ellipsis">
          <SoftwareLicenseTypePicker
            v-if="license.licenceTypeId"
            :model-value="license.licenceTypeId"
            disabled
          />
          <span v-else class="is-empty">{{ NO_VALUE }}</span>
        </span>
      </div>
      <div class="overview-row">
        <span class="overview-row-label">{{ t('latest_version') }}</span>
        <span class="overview-row-value" :class="{ 'is-empty': !resource.version }">
          {{ resource.version || NO_VALUE }}
        </span>
      </div>
      <div class="overview-row">
        <span class="overview-row-label">{{ t('first_detected') }}</span>
        <span class="overview-row-value" :class="{ 'is-empty': createdOn === NO_VALUE }">
          {{ createdOn }}
        </span>
      </div>
      <div class="overview-row">
        <span class="overview-row-label">{{ t('last_audit') }}</span>
        <span class="overview-row-value" :class="{ 'is-empty': lastAudit === NO_VALUE }">
          {{ lastAudit }}
        </span>
      </div>
      <div class="overview-row">
        <span class="overview-row-label">{{ t('executable_file_names') }}</span>
        <span
          class="overview-row-value break-words"
          :class="{ 'is-empty': executables === NO_VALUE }"
        >
          {{ executables }}
        </span>
      </div>
      <div class="overview-row">
        <span class="overview-row-label">{{ t('software_type') }}</span>
        <span class="overview-row-value text-ellipsis">
          <SoftwareTypePicker
            v-if="resource.swTypeId"
            :model-value="resource.swTypeId"
            as-input
            text-only
            disabled
            :placeholder="NO_VALUE"
          />
          <span v-else class="is-empty">{{ NO_VALUE }}</span>
        </span>
      </div>
      <div class="overview-row">
        <span class="overview-row-label">{{ tc('software_category') }}</span>
        <span class="overview-row-value text-ellipsis">
          <FlotoCategoryPicker
            v-if="resource.swCategoryId"
            :model-value="resource.swCategoryId"
            :module-name="constants.ASSET_SOFTWARE"
            :as-input="false"
            size="small"
            disabled
            :placeholder="NO_VALUE"
          />
          <span v-else class="is-empty">{{ NO_VALUE }}</span>
        </span>
      </div>
    </div>
  </DetailCard>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import datetime from '@/filters/datetime'
import { useCurrencyFormatter } from '@/composables/useCurrencyFormatter'
import DetailCard from '@/components/detail-card/detail-card.vue'
import ManufacturerPicker from '@/components/data-picker/manufacturer-picker.vue'
import SoftwareTypePicker from '@/components/data-picker/software-type-picker.vue'
import SoftwareLicenseTypePicker from '@/components/data-picker/software-license-type-picker.vue'
import { NO_VALUE } from '@components/overview/overview-helpers'

defineOptions({ name: 'AssetSoftwareDetailsCard' })

const props = defineProps({
  resource: { type: Object, required: true },
  /** The software property group record; `{}` when the asset has none yet. */
  property: { type: Object, default: () => ({}) },
  /** The license expiring soonest, for its type. */
  license: { type: Object, default: () => ({}) },
  canEdit: { type: Boolean, default: false },
})

const emit = defineEmits(['edit'])

const { t, tc } = useI18n()
const { formatCurrency } = useCurrencyFormatter()

const softwareCost = computed(() => {
  const cost = props.property.softwareCost
  return cost === undefined || cost === null || cost === ''
    ? NO_VALUE
    : formatCurrency(cost, props.property.currencyId, 'code')
})

const createdOn = computed(() => {
  const at = props.resource.createdAt || props.resource.createdTime
  return at ? datetime(at, undefined, false) : NO_VALUE
})

// The audit the technician recorded wins; discovery's last sighting is the fallback.
const lastAudit = computed(() => {
  const at = props.property.lastAuditDate || props.resource.lastDiscoveredTime
  return at ? datetime(at, undefined, false) : NO_VALUE
})

const executables = computed(
  () => (props.property.executableFileNames || []).join(', ') || NO_VALUE
)
</script>
