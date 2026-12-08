<template>
  <FlotoCrudContainer
    as-table
    prepend-new-item
    :default-item="defaultItem"
    :fetch-fn="getGeoLocationHistoryPreference"
    :delete-fn="deleteGeoLocationHistoryPreference"
    :create-fn="createGeoLocationHistoryPreference"
    :update-fn="updateGeoLocationHistoryPreference"
    :columns="tableColumns"
  >
    <template #add-controls="{ create }">
      <MRow class="mb-4" :gutter="0">
        <MCol :size="12" class="!flex justify-end">
          <MButton variant="primary" @click="create">
            {{ t('add_preference') }}
          </MButton>
        </MCol>
      </MRow>
    </template>
    <template #form-header="{ item }">
      {{ t('value_preference', { value: t(item.id ? 'edit' : 'add') }) }}
    </template>
    <template #form-items="{ item: geolocationHistory }">
      <GeolocationHistoryPreferenceForm :form-data="geolocationHistory" />
    </template>
    <template #form-actions="{ submit, cancel, item, processing }">
      <MButton id="update-add-btn" :loading="processing" @click="submit">
        {{ t(item.id ? 'update' : 'add') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="cancel">
        {{ t('cancel') }}
      </MButton>
    </template>
    <template #name="{ item, edit }">
      <td class="resource-link">
        <FlotoAnchorLink @click="edit"> {{ item.name }}</FlotoAnchorLink>
      </td>
    </template>
    <template #assetTypeId="{ item }">
      <td class="text-ellipsis">
        <div class="flex">
          <AssetTypeIcon :asset-type-id="item.assetTypeId" size="md" class="mr-2" />
          <FlotoAssetTypePicker :model-value="item.assetTypeId" disabled placeholder="---" />
        </div>
      </td>
    </template>
    <template #loggingPref="{ item }">
      <td>
        <span v-for="i in item.loggingPref" :key="i">
          <MTag class="mr-1 mt-1" disabled :closable="false" variant="default">
            {{ tc(i) }}
          </MTag>
        </span>
      </td>
    </template>
    <template #intervalTime="{ item }">
      <td class="text-ellipsis">
        <span v-if="item.intervalTime && item.intervalTimeUnit">
          {{ `${item.intervalTime} ${item.intervalTimeUnit}` }}
        </span>
        <span v-else> --- </span>
      </td>
    </template>
    <template #loggingRange="{ item }">
      <td class="text-ellipsis">
        <span v-if="item.loggingRange && item.loggingRangeUnit">
          {{ `${item.loggingRange} ${item.loggingRangeUnit}` }}
        </span>
        <span v-else> --- </span>
      </td>
    </template>
    <template #actions="{ item, remove, edit }">
      <td>
        <span class="flex items-center">
          <MTooltip v-if="item.updatebleOob === true">
            <template #trigger>
              <MButton
                variant="transparent"
                :shadow="false"
                class="small-icon-button"
                @click="edit"
              >
                <MIcon name="pencil" size="lg" />
              </MButton>
            </template>
            {{ t('edit') }}
          </MTooltip>
          <FlotoDeleteBtn
            v-if="item.deleteableOob === true"
            size="lg"
            only-icon
            :message="t('confirm_remove_item', { item: t('geolocation_history') })"
            @confirm="remove"
          />
        </span>
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import AssetTypeIcon from '@/components/custom-icon/asset-type-icon.vue'
import {
  getGeolocationHistoryPreferencesApi,
  updateGeolocationHistoryPreferencesApi,
  createGeolocationHistoryPreferencesApi,
  deleteGeolocationHistoryPreferencesApi,
} from '../../api/geolocation-api.js'
import GeolocationHistoryPreferenceForm from './geolocation-history-preference-form.vue'

defineOptions({ name: 'GeolocationHistoryPreference' })

const { t, tc } = useI18n()

const defaultItem = {
  intervalTimeUnit: 'hours',
  loggingRangeUnit: 'km',
}

const tableColumns = [
  { name: tc('asset_type'), key: 'assetTypeId' },
  { name: tc('logging_preference'), key: 'loggingPref' },
  {
    name: tc('logging_interval'),
    key: 'intervalTime',
  },
  {
    name: tc('logging_distance'),
    key: 'loggingRange',
  },
  {
    name: `${tc('action', 2)}`,
    key: 'actions',
    width: '150px',
  },
]

const getGeoLocationHistoryPreference = (limit, offset) => {
  return getGeolocationHistoryPreferencesApi(limit, offset)
}

const deleteGeoLocationHistoryPreference = ({ id }) => {
  return deleteGeolocationHistoryPreferencesApi(id)
}

const updateGeoLocationHistoryPreference = (item) => {
  const geoLocationHistoryPreferenceData = {
    ...item,
    intervalTime: item.loggingPref.indexOf('time_based_logging') === -1 ? 0 : item.intervalTime,
    loggingRange: item.loggingPref.indexOf('distance_based_logging') === -1 ? 0 : item.loggingRange,
  }
  return updateGeolocationHistoryPreferencesApi(
    geoLocationHistoryPreferenceData,
    geoLocationHistoryPreferenceData.id
  )
}

const createGeoLocationHistoryPreference = (data) => {
  return createGeolocationHistoryPreferencesApi(data)
}
</script>
