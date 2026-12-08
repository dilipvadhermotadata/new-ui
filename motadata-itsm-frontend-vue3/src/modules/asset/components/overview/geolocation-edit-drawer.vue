<template>
  <FlotoDrawer :open="open" width="40%" @hide="handleCancel">
    <template v-slot:title>
      <div class="flex items-center">
        <MIcon name="map-marker-alt" class="mr-2" />
        {{ tc('edit_geolocation') }}
      </div>
    </template>

    <FlotoForm ref="formRef" layout="vertical" @submit="handleSubmit">
      <FlotoFormItem
        id="enable-geolocation"
        v-model="formData.geoLocationEnable"
        :label="tc('enable_geolocation')"
        rules="required"
      >
        <MRadioGroup
          v-model="formData.geoLocationEnable"
          :options="enableGeolocationOptionsData"
          :disabled="disabled"
        />
      </FlotoFormItem>

      <template v-if="formData.geoLocationEnable">
        <FlotoFormItem
          id="geolocation-preference"
          v-model="formData.geoLocationPreferenceType"
          :label="tc('geolocation_preference')"
          rules="required"
        >
          <MRadioGroup
            v-model="formData.geoLocationPreferenceType"
            :options="locationPreferenceOptionsData"
            :disabled="disabled"
          />
        </FlotoFormItem>

        <MRow :gutter="16">
          <MCol :size="6">
            <FlotoFormItem
              id="default-asset-latitude"
              v-model="formData.defaultLatitude"
              :label="`${tc('latitude')}`"
              :placeholder="`${tc('latitude')}`"
              rules="latitude"
              :disabled="disabled"
            />
          </MCol>
          <MCol :size="6">
            <FlotoFormItem
              id="default-asset-longitude"
              v-model="formData.defaultLongitude"
              :label="`${tc('longitude')}`"
              :placeholder="`${tc('longitude')}`"
              rules="longitude"
              :disabled="disabled"
            />
          </MCol>
        </MRow>

        <FlotoFormItem id="locate-on-map" :label="tc('locate_on_map')">
          <MButton
            shape="circle"
            variant="transparent"
            :shadow="false"
            :disabled="disabled"
            :aria-label="tc('locate_on_map')"
            @click="openMap"
          >
            <MIcon name="map-marker-alt" size="md" />
          </MButton>
        </FlotoFormItem>
      </template>

      <template v-slot:submit>
        <span />
      </template>
    </FlotoForm>

    <template v-slot:actions>
      <MButton id="update-btn" :loading="processing" :disabled="disabled" @click="triggerSubmit">
        {{ t('update') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="handleCancel">
        {{ t('cancel') }}
      </MButton>
    </template>

    <!-- Modal, not the shared GeolocationDrawer: this picker is opened from
         inside a drawer, and a second drawer sliding over the first buries the
         form the user is editing. -->
    <MModal
      :open="mapOpen"
      :closable="true"
      :width="900"
      overlay-class-name="dialog-v2"
      @cancel="mapOpen = false"
    >
      <template #title>{{ tc('locate_on_map') }}</template>
      <LeafletGeoMap
        v-if="mapOpen"
        :all-locations="[]"
        :coordinates="pickedCoordinates"
        style="width: 100%; height: 520px"
        allow-location-selection
        allow-tooltip
        allow-search
        @change="pickedPosition = $event"
      />
      <template #footer>
        <MButton id="map-done-btn" @click="applyPickedPosition">{{ t('done') }}</MButton>
        <MButton id="map-cancel-btn" variant="default" @click="mapOpen = false">
          {{ t('cancel') }}
        </MButton>
      </template>
    </MModal>
  </FlotoDrawer>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { reverseGeocode } from '@utils/geo-reverse'
import LeafletGeoMap from '@/components/map/leaflet-geo-map.vue'
import { updateApi } from '../../asset-api'
import { enableGeolocationOptions, locationPreferenceOptions } from '../../helpers/option-map'

defineOptions({ name: 'GeolocationEditDrawer' })

const props = defineProps({
  open: { type: Boolean, default: false },
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:open', 'refresh'])

const { t, tc } = useI18n()

const formRef = ref(null)
const processing = ref(false)
const mapOpen = ref(false)
const pickedPosition = ref(null)
const enableGeolocationOptionsData = enableGeolocationOptions()
const locationPreferenceOptionsData = locationPreferenceOptions()

const buildFormData = () => ({
  defaultLatitude: props.resource.defaultLatitude || '',
  defaultLongitude: props.resource.defaultLongitude || '',
  defaultLocationName: props.resource.defaultLocationName || '',
  geoLocationPreferenceType: props.resource.geoLocationPreferenceType || 'default',
  geoLocationEnable: props.resource.geoLocationEnable,
})

const formData = reactive(buildFormData())

// The drawer is kept mounted, so reset on each open rather than on close —
// otherwise a cancelled edit would still be sitting there next time.
watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      Object.assign(formData, buildFormData())
    }
  }
)

const pickedCoordinates = computed(() =>
  formData.defaultLatitude && formData.defaultLongitude
    ? { lat: formData.defaultLatitude, lng: formData.defaultLongitude }
    : {}
)

const triggerSubmit = () => {
  if (!processing.value) {
    formRef.value?.submit()
  }
}

const handleCancel = () => {
  processing.value = false
  emit('update:open', false)
}

const handleSubmit = () => {
  processing.value = true
  return reverseGeocode(formData.defaultLatitude, formData.defaultLongitude)
    .then((locationName) =>
      updateApi(props.moduleName, {
        ...formData,
        id: props.resource.id,
        type: props.resource.type,
        defaultLocationName: locationName,
      }).then(() => {
        emit('refresh', ['geolocation'])
        emit('update:open', false)
      })
    )
    .catch((error) => {
      console.error('Geolocation error:', error)
    })
    .finally(() => {
      processing.value = false
    })
}

const openMap = () => {
  pickedPosition.value = null
  mapOpen.value = true
}

// Done only commits what the user actually dropped a pin on — closing without
// picking must leave the typed lat/lng alone.
const applyPickedPosition = () => {
  const position = pickedPosition.value?.position
  if (position) {
    Object.assign(formData, {
      defaultLatitude: position.lat,
      defaultLongitude: position.lng,
    })
  }
  mapOpen.value = false
}
</script>
