<template>
  <FlotoContentLoader :loading="loading">
    <div v-if="(preparedLocations || []).length > 0">
      <!-- Sync facts read as a compact fact block above the map, not as a form:
         they are never editable here. -->
      <div
        class="mb-4 grid grid-cols-1 gap-x-6 gap-y-3 rounded-[10px] border border-line bg-[var(--detail-surface)] px-4 py-3 sm:grid-cols-2"
      >
        <div class="min-w-0">
          <div class="text-[length:var(--text-caption)] text-soft">
            {{ t('geolocation_last_sync_time') }}
          </div>
          <div class="mt-0.5 text-[length:var(--text-body)] font-500 text-detail">
            {{ lastSyncTime }}
          </div>
        </div>
        <div class="min-w-0">
          <div class="text-[length:var(--text-caption)] text-soft">
            {{ tc('geolocation_last_sync_location') }}
          </div>
          <!-- A reported street address can run long; two lines keeps the block
             the reference's height and the dialog free of a scrollbar. -->
          <div
            class="mt-0.5 line-clamp-2 break-words text-[length:var(--text-body)] font-500 text-detail"
            :title="lastSyncLocationLabel"
          >
            {{ lastSyncLocationLabel }}
          </div>
        </div>
      </div>

      <LeafletGeoMap
        :all-locations="preparedLocations"
        class="w-full rounded-[10px] border border-line"
        style="height: 420px"
      />

      <div v-if="geolocationLastSyncLocation" class="mt-3 flex items-center justify-between gap-3">
        <span class="min-w-0 truncate text-[length:var(--text-sm)] text-detail-secondary">
          {{ footerLabel }}
        </span>
        <a
          v-if="openStreetMapUrl"
          :href="openStreetMapUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="shrink-0 text-[length:var(--text-body)] font-500 text-page-link hover:underline"
        >
          {{ t('open_in_openstreetmap') }}
        </a>
      </div>
    </div>

    <FlotoNoData v-else />
  </FlotoContentLoader>
</template>
<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import {
  getGeolocationCoordinatesApi,
  updateGeolocationNameApi,
} from '@/modules/asset/asset-api.js'
import { reverseGeocode, isUnknown } from '@utils/geo-reverse'
import { formatLatLng, hasLatLng, toCoordinate } from '@/utils/geo-format'
import LeafletGeoMap from '@/components/map/leaflet-geo-map.vue'
import { NO_VALUE } from '@components/overview/overview-helpers'

const { t, tc } = useI18n()

defineOptions({
  name: 'LocateOnMap',
})

const props = defineProps({
  disabled: { type: Boolean, default: false },
  resource: { type: Object, default: () => ({}) },
  defaultLocationName: { type: String, default: '' },
})

// `loaded` carries how many positions came back, so a host can draw its own
// empty state in place of the one here.
const emit = defineEmits(['loaded'])

const preparedLocations = ref([])
// Fetched after mount; without this the empty state flashes before the map.
const loading = ref(true)

const lastSyncTime = computed(() => {
  const stamp = (preparedLocations.value[0] || {}).lastSyncTime
  return stamp ? datetime(stamp) : NO_VALUE
})

const geolocationLastSyncLocation = computed(() => {
  const data = preparedLocations.value[0] || {}
  if (data.locationName) {
    return { address: data.locationName, latLng: data.latLng }
  }
  if (
    props.resource.defaultLocationName &&
    hasLatLng(props.resource.defaultLatitude, props.resource.defaultLongitude)
  ) {
    return {
      address: props.resource.defaultLocationName,
      latLng: {
        lat: props.resource.defaultLatitude,
        lng: props.resource.defaultLongitude,
      },
    }
  }
  return null
})

const coordinatesLabel = computed(() => {
  const latLng = (geolocationLastSyncLocation.value || {}).latLng || {}
  return formatLatLng(latLng.lat, latLng.lng)
})

const lastSyncLocationLabel = computed(() => {
  const location = geolocationLastSyncLocation.value
  if (!location) {
    return NO_VALUE
  }
  return coordinatesLabel.value
    ? `${location.address} (${coordinatesLabel.value})`
    : location.address
})

// The caption under the map repeats the place and its coordinates as a single
// line, so the reader can copy them without opening the map itself.
const footerLabel = computed(() => {
  const location = geolocationLastSyncLocation.value
  if (!location) {
    return ''
  }
  return [location.address, coordinatesLabel.value].filter(Boolean).join(' · ')
})

const openStreetMapUrl = computed(() => {
  const latLng = (geolocationLastSyncLocation.value || {}).latLng || {}
  if (!hasLatLng(latLng.lat, latLng.lng)) {
    return ''
  }
  const lat = toCoordinate(latLng.lat)
  const lng = toCoordinate(latLng.lng)
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=15/${lat}/${lng}`
})

const getAddressFromInHouseApi = (i) => {
  return Promise.resolve({ locationName: i.locationName })
}

const resolveAndPersistAddress = async (i) => {
  const name = await reverseGeocode(i.latitude, i.longitude)
  if (isUnknown(name)) {
    return { locationName: 'Unknown' }
  }
  // historyId is the geohistory record id from locateonmap; skip persistence for invalid ids.
  if (i.historyId > 0) {
    try {
      await updateGeolocationNameApi(i.historyId, name)
    } catch (e) {
      // Persisting the resolved name must not block displaying it.
    }
  }
  return { locationName: name }
}

const getGeolocationCoordinates = async () => {
  const filters = {}
  if (props.resource.id) {
    filters.ids = props.resource.id
  }
  return getGeolocationCoordinatesApi(filters).then(async (data) => {
    const result = await Promise.all(
      data.items.map((i) => {
        const apiFn = isUnknown(i.locationName)
          ? resolveAndPersistAddress
          : getAddressFromInHouseApi
        return apiFn(i).then((ad) => ({
          id: props.resource.id,
          latLng: { lat: i.latitude, lng: i.longitude },
          locationName: ad.locationName,
          assetId: i.name,
          assetType: i.assetTypeId,
          assetName: i.displayName,
          lastSyncTime: i.lastSyncTime,
        }))
      })
    )
    preparedLocations.value = result
  })
}

const loadGeolocationCoordinates = () =>
  getGeolocationCoordinates()
    .catch(() => {
      preparedLocations.value = []
    })
    .finally(() => {
      loading.value = false
      emit('loaded', preparedLocations.value.length)
    })

onMounted(() => {
  // Defer to the next macrotask so the containing tab/drawer has finished
  // mounting and the map container has its dimensions before markers render.
  setTimeout(() => {
    loadGeolocationCoordinates()
  }, 100)
})
</script>
