<template>
  <FlotoDrawerForm :open="open" width="70%" @cancel="emit('hide')" @submit="onSubmit">
    <template #header>
      <span v-if="location.id"> {{ t('edit_location') }} </span>
      <span v-if="parent">
        {{ t('add_sub_location_of', { location: parent.name }) }}
      </span>
      <span v-if="!location.id && !parent">{{ t('add_location') }}</span>
    </template>
    <FlotoFormItem
      id="name-input"
      v-model="location.name"
      auto-focus
      rules="required|short_text"
      :label="t('name')"
      :placeholder="t('name')"
    />
    <FlotoFormItem
      v-if="barcodeprefix"
      id="barcode-prefix-input"
      v-model="location.barCodePrefix"
      rules="min:2|max:4|short_text"
      :label="__t('barcode_prefix')"
      :placeholder="__t('barcode_prefix')"
    />
    <FlotoFormItem
      id="description-input"
      v-model="location.description"
      rules="description"
      :label="t('description')"
      :placeholder="t('description')"
      input-type="textarea"
    />
    <MRow>
      <MCol :size="6">
        <MRow>
          <MCol :size="6">
            <FlotoFormItem
              id="default-asset-latitude"
              v-model="location.latitude"
              type="text"
              :label="tc('latitude')"
              :placeholder="tc('latitude')"
              rules="latitude"
            />
          </MCol>
          <MCol :size="6">
            <FlotoFormItem
              id="default-asset-longitude"
              v-model="location.longitude"
              :label="tc('longitude')"
              :placeholder="tc('longitude')"
              type="text"
              rules="longitude"
            />
          </MCol>
        </MRow>
      </MCol>
      <MCol :size="6">
        <FlotoFormItem :label="tc('locate_on_map')">
          <MButton
            shape="circle"
            variant="neutral-lighter"
            :shadow="false"
            class="mx-2"
            @click="showGeolocationDrawer = true"
          >
            <MIcon name="map-marker-alt" />
          </MButton>
        </FlotoFormItem>
      </MCol>
    </MRow>
    <GeolocationDrawer
      :show="showGeolocationDrawer"
      allow-location-selection
      :allow-tooltip="true"
      :allow-search="true"
      :coordinates="getCoordinates"
      @update:show="showGeolocationDrawer = $event"
      @getGeolocationDetails="handleAppendGeolocationData"
    />
    <template #actions="{ submit }">
      <MButton id="save-update-btn" :loading="processing" @click="submit">
        {{ location.id ? t('update') : t('save') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="() => emit('hide')">
        {{ t('cancel') }}
      </MButton>
    </template>
  </FlotoDrawerForm>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import GeolocationDrawer from '@src/components/geolocation-drawer.vue'
import { createLocationsApi, updateLocationApi } from '../location-api'

defineOptions({ name: 'LocationDrawer' })

const { t, tc, __t } = useI18n()

const props = defineProps({
  open: { type: Boolean, default: false },
  barcodeprefix: { type: Boolean, default: false },
  parent: { type: Object, default: undefined },
  disabled: { type: Boolean, default: false },
  defaultValue: {
    type: Object,
    default() {
      return {}
    },
  },
  data: {
    type: Object,
    default() {
      return {}
    },
  },
})

const emit = defineEmits(['hide', 'add', 'update'])

const processing = ref(false)
const showGeolocationDrawer = ref(false)
const location = ref({ ...props.defaultValue })

const getCoordinates = computed(() => {
  const coordinates = {
    lat: location.value.latitude,
    lng: location.value.longitude,
  }
  return location.value.latitude && location.value.longitude ? coordinates : {}
})

const latitudeValidationRules = computed(() => {
  let rules = {}
  if (location.value.longitude && location.value.latitude === '') {
    rules.required = true
  }
  return rules
})

const longitudeValidationRules = computed(() => {
  let rules = {}
  if (location.value.latitude && location.value.longitude === '') {
    rules.required = true
  }
  return rules
})

watch(
  () => props.defaultValue,
  (newValue) => {
    location.value = { ...newValue }
  }
)

function onSubmit() {
  processing.value = true
  const fn = location.value.id ? updateLocationApi : createLocationsApi
  const data = { ...location.value }
  if (props.parent) {
    data.parentId = props.parent.id
  }
  fn(data)
    .then((response) => {
      emit(location.value.id ? 'update' : 'add', response, props.parent)
      emit('hide')
    })
    .finally(() => {
      processing.value = false
    })
}

function handleAppendGeolocationData(currentPosition) {
  const data = {
    ...location.value,
    longitude: currentPosition.longitude,
    latitude: currentPosition.latitude,
  }
  location.value = {
    ...data,
  }
}
</script>
