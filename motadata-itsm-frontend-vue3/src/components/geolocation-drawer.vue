<template>
  <FlotoDrawer
    :open="show"
    width="60%"
    @update:open="(val) => $emit('update:show', val)"
    @hide="$emit('update:show', false)"
  >
    <template v-slot:title>
      {{ t('locate_on_map') }}
    </template>
    <MRow :gutter="0">
      <MCol :size="12">
        <LeafletGeoMap
          :all-locations="(preparedLocations || []).length ? preparedLocations : []"
          :coordinates="coordinates || {}"
          style="width: 100%; height: 765px"
          :allow-location-selection="allowLocationSelection"
          :allow-tooltip="allowTooltip"
          :allow-search="allowSearch"
          :tooltip-data="tooltipData"
          :allow-asset-detail-view="allowAssetDetailView"
          @change="handleCurrentPosition"
        />
      </MCol>
    </MRow>
    <template v-slot:actions="{ hide }">
      <MButton id="save-btn" :loading="processing" @click="handleDone(hide)">
        {{ t('done') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="hide">
        {{ t('cancel') }}
      </MButton>
    </template>
  </FlotoDrawer>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getGeolocationCoordinatesApi } from '@/modules/asset/asset-api'
import LeafletGeoMap from '@/components/map/leaflet-geo-map.vue'

defineOptions({
  name: 'GeolocationDrawer',
})

// Props
const props = defineProps({
  show: { type: Boolean, default: false },
  data: { type: Object, default: () => ({}) },
  disabled: { type: Boolean, default: false },
  selectedItemIds: { type: Array, default: () => [] },
  getLocations: { type: Boolean, default: false },
  items: { type: Array, default: () => [] },
  allowLocationSelection: { type: Boolean, default: false },
  coordinates: { type: Object, default: () => ({}) },
  allLocations: { type: Array, default: () => [] },
  allowTooltip: { type: Boolean, default: true },
  allowSearch: { type: Boolean, default: false },
  allowAssetDetailView: { type: Boolean, default: false },
  tooltipData: { type: String, default: undefined },
})

// Emits
const emit = defineEmits(['getGeolocationDetails', 'update:show'])

// Composables
const { t } = useI18n()

// Reactive data
const processing = ref(false)
const currentPosition = ref({})
const preparedLocations = ref([])

// Methods
const handleDone = (hide) => {
  emit('getGeolocationDetails', currentPosition.value)
  hide()
}

const handleCurrentPosition = (position) => {
  const detailAddress = position.address.split(',')
  currentPosition.value = {
    ...props.location,
    name: detailAddress[0],
    description: position.address,
    latitude: position.position.lat,
    longitude: position.position.lng,
  }
}

const getGeolocationCoordinates = () => {
  let filters = {}
  if (props.selectedItemIds) {
    filters.ids = props.selectedItemIds
  }
  return getGeolocationCoordinatesApi(filters).then((data) => {
    preparedLocations.value = data.items.map((i) => ({
      id: i.id,
      latLng: {
        lat: i.latitude,
        lng: i.longitude,
      },
      locationName: i.locationName,
      assetId: i.name,
      assetType: i.assetTypeId,
      assetName: i.displayName,
    }))
  })
}

// Lifecycle
onMounted(() => {
  if (props.getLocations) {
    getGeolocationCoordinates()
  } else {
    preparedLocations.value = props.allLocations
  }
})
</script>
