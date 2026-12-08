<template>
  <div class="flex flex-1 flex-col gap-4 overflow-x-hidden">
    <!-- The facts a technician checks first, before any property group. Who
         holds the asset already sits in the header row. -->
    <DetailCard
      v-if="hasComputerProfile"
      variant="section"
      icon="info-circle"
      :title="t('basic_summary')"
      class="mb-0!"
    >
      <div class="grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-x-6 gap-y-4">
        <div v-for="cell in summaryCells" :key="cell.key" class="min-w-0">
          <div class="detail-label mb-1">{{ cell.label }}</div>
          <div class="detail-value truncate" :class="{ 'is-empty': cell.value === NO_VALUE }">
            <!-- nosemgrep: semgrep.no-value-in-template -->
            {{ cell.value }}
          </div>
        </div>
      </div>
    </DetailCard>

    <!-- The former Properties tab, one card per group: Hardware beside the OS
         card, then the computer card, then any type-specific groups. -->
    <PropertyContainer
      :resource-id="resourceId"
      :resource="resource"
      :asset-config-info="assetConfigInfo"
      :module-name="moduleName"
      :disabled="disabled"
      @refresh="emit('refresh', $event)"
      @property-group-loaded="emit('property-group-loaded', $event)"
      @property-group-updated="onPropertyGroupUpdated"
    />
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { searchAssetPropertiesApi } from '../../asset-api'
import { COMPUTER_PROPERTY_GROUP } from '../../helpers/asset'
import { NO_VALUE, orNoValue } from '@components/overview/overview-helpers'
import DetailCard from '@/components/detail-card/detail-card.vue'
import PropertyContainer from '../property/property-container.vue'

defineOptions({ name: 'AssetHardwareOverview' })

const props = defineProps({
  resourceId: { type: Number, required: true },
  moduleName: { type: String, required: true },
  resource: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  // Ids of tabs the user can actually see; kept for parity with the other
  // overviews, which deep-link into them.
  visibleTabIds: { type: Array, default: () => [] },
  /** Type config from detail.vue; `property` lists the groups this type carries. */
  assetConfigInfo: { type: Object, default: () => ({}) },
  // False for a type without a computer property group (detail.vue reads the
  // type config); the request would 404 into an error toast.
  computerPropertiesSupported: { type: Boolean, default: true },
})

const emit = defineEmits(['navigate-tab', 'refresh', 'property-group-loaded'])

const { t, tc } = useI18n()

const computerProperties = ref({})

// Only real computers carry an identity strip.
const hasComputerProfile = computed(() =>
  [constants.ASSET_HARDWARE, constants.CMDB].includes(props.moduleName)
)

// Domain comes from the computer property group; the rest is on the asset.
const summaryCells = computed(() => [
  { key: 'ip_address', label: tc('ip_address'), value: orNoValue(props.resource.ipAddress) },
  { key: 'host_name', label: tc('host_name'), value: orNoValue(props.resource.hostName) },
  {
    key: 'domain_name',
    label: tc('domain_name'),
    value: orNoValue(computerProperties.value.domainName),
  },
  { key: 'mac_address', label: tc('mac_address'), value: orNoValue(props.resource.macAddress) },
])

const loadComputerProperties = () => {
  if (!hasComputerProfile.value || !props.computerPropertiesSupported) {
    return Promise.resolve()
  }
  return searchAssetPropertiesApi(props.moduleName, props.resourceId, COMPUTER_PROPERTY_GROUP)
    .then((data) => {
      computerProperties.value = (data.items || [])[0] || {}
    })
    .catch(() => {
      computerProperties.value = {}
    })
}

// A save in the Computer / OS cards below must move the domain cell too; the
// record comes back from the save itself.
const onPropertyGroupUpdated = ({ type, data }) => {
  if (type === COMPUTER_PROPERTY_GROUP && data) {
    computerProperties.value = { ...computerProperties.value, ...data }
  }
}

// Not onMounted: the type config that says the group exists lands after the
// first render, and a mount-only load left the summary without the domain.
watch(() => [props.resourceId, props.computerPropertiesSupported], loadComputerProperties, {
  immediate: true,
})
</script>
