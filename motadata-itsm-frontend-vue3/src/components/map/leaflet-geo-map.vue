<template>
  <div ref="containerRef" class="leaflet-map-container h-full w-full">
    <l-map
      ref="map"
      v-model:zoom="zoom"
      v-model:center="center"
      :use-global-leaflet="false"
      @click="onMapClick"
      @ready="onMapReady"
    >
      <l-tile-layer :url="tileProvider.url" :attribution="tileProvider.attribution" />

      <!-- All Locations Markers -->
      <template v-if="(allLocations || []).length">
        <l-marker
          v-for="(marker, index) in allLocations"
          :key="`${marker.id}-${index}`"
          :lat-lng="[marker.latLng.lat, marker.latLng.lng]"
          :icon="defaultIcon"
          @click="navigateToAsset(marker)"
        >
          <l-tooltip v-if="allowTooltip" :content="assettooltipContent(marker)" />
        </l-marker>
      </template>

      <!-- Selection Marker -->
      <template v-if="allowLocationSelection && position.lat && position.lng">
        <l-marker
          draggable
          :lat-lng="[position.lat, position.lng]"
          :icon="defaultIcon"
          @dragstart="dragging = true"
          @dragend="onDragEnd"
        >
          <l-tooltip v-if="allowTooltip" :content="tooltipContent" />
        </l-marker>
      </template>
    </l-map>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { LMap, LTileLayer, LMarker, LTooltip } from '@vue-leaflet/vue-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import 'leaflet-geosearch/dist/geosearch.css'
import { OpenStreetMapProvider, GeoSearchControl } from 'leaflet-geosearch'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'
import { reverseGeocode } from '@utils/geo-reverse'
import Constants from '@/constants'

// Fix for missing marker icons
import iconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png'
import iconUrl from 'leaflet/dist/images/marker-icon.png'
import shadowUrl from 'leaflet/dist/images/marker-shadow.png'

const defaultIcon = L.icon({
  iconRetinaUrl,
  iconUrl,
  shadowUrl,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  tooltipAnchor: [16, -28],
  shadowSize: [41, 41],
})

defineOptions({
  name: 'LeafletGeoMap',
})

const props = defineProps({
  coordinates: { type: Object, default: () => ({}) },
  allLocations: { type: Array, default: () => [] },
  allowLocationSelection: { type: Boolean, default: false },
  allowTooltip: { type: Boolean, default: true },
  tooltipData: { type: String, default: undefined },
  allowSearch: { type: Boolean, default: false },
  allowAssetDetailView: { type: Boolean, default: false },
})

const emit = defineEmits(['change', 'currentPosition'])
const router = useRouter()
const { t } = useI18n()
const modulesStore = useModulesStore()

const map = ref(null)
const zoom = ref(2)
const center = ref([0, 0])
const loading = ref(false)
const address = ref('')
const dragging = ref(false)
const position = ref({ ...props.coordinates })

const tileProvider = {
  attribution:
    '&copy; <a target="_blank" href="http://osm.org/copyright">OpenStreetMap</a> contributors',
  url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
}

// Tooltip content is rendered as raw HTML by Leaflet (innerHTML); escape any
// interpolated value to prevent HTML/script injection from asset data.
const escapeHtml = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  )

const tooltipContent = computed(() => {
  if (dragging.value) return '...'
  if (loading.value) return `${t('loading')}...`
  const addr = escapeHtml(address.value).replace(',', '<br/>')
  const { lat, lng } = position.value || {}
  return `<strong>${addr}</strong> <hr/><strong>${t('latitude')}:</strong> ${escapeHtml(lat)}<br/> <strong>${t('longitude')}:</strong> ${escapeHtml(lng)}`
})

watch(
  () => props.coordinates,
  (newVal) => {
    // Every call site passes `lat`/`lng`; only this watcher ever expected the
    // long spelling, so the prop was silently ignored and the map opened on the
    // default centre instead of the saved pin.
    const lat = parseFloat(newVal?.lat ?? newVal?.latitude)
    const lng = parseFloat(newVal?.lng ?? newVal?.longitude)
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      position.value = { lat, lng }
      center.value = [lat, lng]
      zoom.value = 13 // Zoom in when coordinates are provided
    }
  },
  { deep: true, immediate: true }
)

watch(
  position,
  async (newVal) => {
    if (!newVal || !newVal.lat || !newVal.lng) return
    // Coordinates are known the instant the pin drops; the address costs a
    // server round-trip. Emit both times so a consumer that only wants lat/lng
    // is never blocked on — or lost to — a slow or failing reverse-geocode.
    address.value = ''
    emit('change', { position: newVal, address: '' })
    const resolved = await getAddress()
    // A second pin dropped while this was in flight owns the state now.
    if (position.value !== newVal) return
    address.value = resolved
    emit('change', { position: newVal, address: resolved })
  },
  { deep: true }
)

const getAddress = async () => {
  loading.value = true
  let addr = ''
  try {
    const { lat, lng } = position.value
    addr = await reverseGeocode(lat, lng)
  } catch (e) {
    console.error(e)
  }
  loading.value = false
  return addr
}

const onMapClick = (e) => {
  if (!props.allowLocationSelection) return

  // e.latlng contains the clicked coordinates
  if (e.latlng) {
    position.value = {
      lat: e.latlng.lat,
      lng: e.latlng.lng,
    }
    emit('currentPosition', {
      ...position.value,
      address: address.value,
    })
  }
}

const onDragEnd = (e) => {
  dragging.value = false
  const { lat, lng } = e.target.getLatLng()
  position.value = { lat, lng }
}

const getUserPosition = () => {
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        // If no coordinates provided, center on user location
        if (!props.coordinates || !props.coordinates.latitude) {
          center.value = [pos.coords.latitude, pos.coords.longitude]
          zoom.value = 13
        }
      },
      (err) => {
        console.error(err)
      },
      { enableHighAccuracy: true }
    )
  }
}

const assettooltipContent = (marker) => {
  if (props.tooltipData) {
    return `<strong>${escapeHtml(props.tooltipData)}</strong>`
  }
  if (marker.assetId) {
    return `<strong>${t('asset_details')}</strong>
    <br/>
    <hr/>
    <strong>${t('asset_id')}:</strong> ${escapeHtml(marker.assetId)}<br/>
    <strong>${t('name')}:</strong> ${escapeHtml(marker.assetName)}<br/>
    ${marker.locationName ? `<strong>${t('asset_geolocation')}:</strong><br/> ${escapeHtml(marker.locationName)}` : ''}
    `
  }
  return ''
}

const navigateToAsset = (marker) => {
  if (props.allowAssetDetailView) {
    router.push(
      modulesStore.getModuleRoute('asset', 'view', {
        params: {
          id: marker.id,
          assetType: Constants.ASSET_HARDWARE,
        },
      })
    )
  }
}

const fitToLocations = (mapObject = map.value && map.value.leafletObject) => {
  if (!mapObject) return
  const points = (props.allLocations || [])
    .filter((m) => m.latLng && m.latLng.lat && m.latLng.lng)
    .map((m) => [m.latLng.lat, m.latLng.lng])
  if (points.length) {
    // Leaflet caches the container size at init. Inside a dialog that is still
    // sizing when the map reports ready, that cache is stale and fitBounds
    // centres against the wrong box, leaving the marker off in a corner.
    mapObject.invalidateSize()
    mapObject.fitBounds(points, { padding: [50, 50], maxZoom: 15 })
  }
}

const onMapReady = (mapObject) => {
  fitToLocations(mapObject)
  if (!props.allowSearch || !mapObject) return
  const searchControl = new GeoSearchControl({
    provider: new OpenStreetMapProvider(),
    showMarker: true,
    showPopup: true,
    marker: {
      icon: defaultIcon,
      draggable: false,
    },
    updateMap: true,
    keepResult: true,
    autoClose: true,
    maxMarkers: 1,
  })
  mapObject.addControl(searchControl)
  mapObject.on('geosearch/showlocation', (value) => {
    position.value = {
      lat: value.location.y,
      lng: value.location.x,
    }
    address.value = value.location.label // or value.address if available
  })
}

watch(() => props.allLocations, fitToLocations, { deep: true })

// Leaflet measures its container once and caches the result. This map is
// routinely mounted inside a dialog or drawer that is still sizing at that
// moment, so the cache is wrong and the view sits off-centre for good. Watching
// the container covers every host without each one remembering to tell us.
const containerRef = ref(null)
let resizeObserver = null

onMounted(() => {
  // Only geolocate the viewer in selection/search modes; the read-only
  // all-locations map fits its own markers instead of recentering on the user.
  if (props.allowLocationSelection || props.allowSearch) {
    getUserPosition()
  }
  if (typeof ResizeObserver === 'undefined' || !containerRef.value) {
    return
  }
  resizeObserver = new ResizeObserver(() => {
    const mapObject = map.value && map.value.leafletObject
    // Keeps the current centre, so a container that grows reveals more map
    // around the same point rather than shifting it.
    if (mapObject) {
      mapObject.invalidateSize()
    }
  })
  resizeObserver.observe(containerRef.value)
})

onBeforeUnmount(() => {
  if (resizeObserver) {
    resizeObserver.disconnect()
    resizeObserver = null
  }
})
</script>

<style>
/* Global styles for Leaflet controls if needed */
.leaflet-control-geosearch form {
  background: var(--dropdown-background);
  padding: 5px;
  border-radius: 4px;
  box-shadow: 0 1px 5px rgba(0, 0, 0, 0.4);
}
</style>
