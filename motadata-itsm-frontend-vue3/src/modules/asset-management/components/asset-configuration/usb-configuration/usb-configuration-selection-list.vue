<template>
  <FlotoCrudContainer
    ref="list"
    as-table
    :scrollable="scrollable"
    :module-name="moduleName"
    :fetch-fn="fetchUsbConfiguration"
    :delete-fn="deleteUsbConfiguration"
    :update-fn="updateUsbConfiguration"
    :columns="tableColumns"
    :selectable="selectable"
    v-bind="$attrs"
    @selection-change="$emit('selection-change', $event)"
  >
    <template v-if="searchable" #add-controls="{ refreshList }">
      <MRow :gutter="0" class="items-center">
        <MCol :size="12" class="flex items-center mb-4">
          <div class="flex-1">
            <FlotoSearchBar
              ref="searchBar"
              :allow-keywords="false"
              :allow-save-search="false"
              :persist-criteria="false"
              :module-name="constants.USB_CONFIGURATION"
              @change="applyCriteria($event, refreshList)"
            />
          </div>
        </MCol>
      </MRow>
    </template>
    <template #name="{ item }">
      <td class="text-ellipsis">
        {{ item.name || '---' }}
      </td>
    </template>
    <template #usbConfigType="{ item }">
      <td class="text-ellipsis">
        <UsbConfigurationTypePicker
          disabled
          :as-input="false"
          :value="item.usbConfigType"
          placeholder="---"
          :options="getUsbConfigTypeOptions(item.platform)"
        />
      </td>
    </template>
    <template #configApplicableOn="{ item }">
      <td class="text-ellipsis">
        {{ tc(item.configApplicableOn) || '---' }}
      </td>
    </template>
    <template #platform="{ item }">
      <td class="text-ellipsis">
        {{ tc(item.platform) || '---' }}
      </td>
    </template>
    <template #usbConfigAction="{ item }">
      <td class="text-ellipsis">
        {{ tc(item.usbConfigAction) || '---' }}
      </td>
    </template>
    <template #description="{ item }">
      <td class="text-ellipsis">
        {{ item.description || '---' }}
      </td>
    </template>
    <template #actions="{ item, remove }">
      <td class="text-ellipsis">
        <FlotoDeleteBtn
          only-icon
          size="lg"
          :class="{ invisible: disabled }"
          :message="t('confirm_delete_item', { item: tc('usb_configuration') })"
          @confirm="remove"
        />
      </td>
    </template>
    <template #default="slotData">
      <slot v-bind="slotData"></slot>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import UsbConfigurationTypePicker from '@/components/data-picker/usb-configuration-type-picker.vue'
import {
  getUsbConfigurationApi,
  deleteUsbConfigurationApi,
  updateUsbConfigurationApi,
  getUsbConfigurationSupportedDataApi,
} from '../../../api/usb-configuration-api.js'

defineOptions({ name: 'UsbConfigurationSelectionList' })

const { t, tc } = useI18n()

const props = defineProps({
  fetchFn: { type: Function, default: undefined },
  hasActions: { type: Boolean, default: false },
  searchable: { type: Boolean, default: false },
  scrollable: { type: Boolean, default: false },
  selectable: { type: Boolean, default: false },
  hoverableActions: { type: Boolean, default: false },
  excludedIds: { type: Array, default: undefined },
  ids: { type: Array, default: undefined },
  type: { type: String, default: undefined },
  disabled: { type: Boolean, default: false },
})

defineEmits(['selection-change'])

const moduleName = constants.ASSET_CONFIGURATION
const list = ref(null)
const usbConfigTypeOptions = ref({})
const searchCriterias = ref({ quals: [] })

const tableColumns = [
  { name: `${tc('name')}`, key: 'name' },
  {
    name: `${tc('usb_configuration_type')}`,
    key: 'usbConfigType',
  },
  { name: `${tc('config_applicable_on')}`, key: 'configApplicableOn' },
  { name: `${tc('platform')}`, key: 'platform' },
  {
    name: `${tc('usb')} ${tc('configuration')} ${tc('action')}`,
    key: 'usbConfigAction',
  },
  { name: `${tc('description')}`, key: 'description' },
  { name: `${tc('action', 2)}`, key: 'actions', width: '120px' },
]

onMounted(() => {
  getUsbConfigurationSupportedDataApi().then((data) => {
    usbConfigTypeOptions.value = data
  })
})

const applyCriteria = (searchCriteria, refreshList) => {
  searchCriterias.value = searchCriteria
  refreshList()
}

const fetchUsbConfiguration = (limit, offset) => {
  let filters = {}
  if (props.excludedIds) {
    filters.excludedIds = props.excludedIds
  }
  return getUsbConfigurationApi(filters, searchCriterias.value, limit, offset)
}

const deleteUsbConfiguration = ({ id }) => {
  return deleteUsbConfigurationApi(id)
}

const updateUsbConfiguration = (data) => {
  return updateUsbConfigurationApi(data)
}

const refresh = () => {
  list.value.refresh()
}

const getUsbConfigTypeOptions = (platform) => {
  return ((usbConfigTypeOptions.value || {})[platform] || []).map((t_) => ({
    text: `${tc(t_)}`,
    key: t_,
  }))
}

defineExpose({ refresh })
</script>
