<template>
  <div class="flex flex-col flex-1" style="max-height: 250px; overflow-y: scroll">
    <FlotoCrudContainer
      ref="list"
      as-table
      :scrollable="scrollable"
      :default-item="defaultData.defaultUsbConfigData"
      :fetch-fn="getUsbConfigItems"
      :delete-fn="deleteUsbConfigItem"
      :create-fn="addUsbConfigItem"
      :columns="tableColumns"
      :show-no-data="true"
    >
      <template v-if="allowAddOrCreate" #add-controls="{ create }">
        <MRow class="mb-4 m-align-button" :gutter="0">
          <MButton
            id="create-usb-config-item-btn"
            variant="default"
            :disabled="disabled"
            class="mx-1"
            @click="create"
          >
            {{ t('create_usb_configuration') }}
          </MButton>
          <slot name="trigger">
            <MButton
              id="add-usb-config-item-btn"
              variant="default"
              :disabled="disabled"
              @click="isAddDrawerOpen = true"
            >
              {{ t('add_usb_configuration') }}
            </MButton>
          </slot>
        </MRow>
      </template>
      <template #form-header="{ item }">
        {{ t('value_usb_configuration', { value: t(item.id ? 'edit' : 'create') }) }}
      </template>
      <template #form-items="{ resetForm, item: usbConfigItem }">
        <UsbConfigurationForm
          :form-data="usbConfigItem"
          :reset-form="resetForm"
          :disabled="disabled"
        />
      </template>
      <template #form-actions="{ submit, cancel, item, processing }">
        <MButton id="add-update-btn" :loading="processing" :disabled="disabled" @click="submit">
          {{ t(item.id ? 'update' : 'add') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="cancel">
          {{ t('cancel') }}
        </MButton>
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
            :model-value="item.usbConfigType"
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
            :message="
              t('confirm_delete_item', {
                item: t('usb_configuration'),
              })
            "
            @confirm="remove"
          />
        </td>
      </template>
      <FlotoDrawer width="65%" :open="isAddDrawerOpen" class="flex" @hide="closeAddDrawer">
        <template #title>
          {{ t('add_usb_configuration') }}
        </template>
        <template #trigger>
          <span />
        </template>
        <UsbConfigurationSelectionList
          searchable
          selectable
          scrollable
          :excluded-ids="(modelValue || []).map((i) => i.id)"
          @selection-change="selectionChange"
        />
        <template #actions="{ hide }">
          <MButton
            id="add-btn"
            :disabled="!selectedItems.length"
            variant="primary"
            @click="handleAddSelectedItems"
          >
            {{ tc('add') }}
          </MButton>
          <MButton id="cancel-btn" variant="default" @click="hide">
            {{ tc('cancel') }}
          </MButton>
        </template>
      </FlotoDrawer>
    </FlotoCrudContainer>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import UsbConfigurationSelectionList from './usb-configuration-selection-list.vue'
import UsbConfigurationTypePicker from '@/components/data-picker/usb-configuration-type-picker.vue'
import UsbConfigurationForm from './usb-configuration-form.vue'
import {
  getUsbConfigurationApi,
  createUsbConfigurationApi,
  getUsbConfigurationSupportedDataApi,
} from '../../../api/usb-configuration-api.js'

defineOptions({ name: 'UsbConfigSelectedItemList' })

const { t, tc } = useI18n()

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  disabled: { type: Boolean, default: false },
  scrollable: { type: Boolean, default: false },
  selectable: { type: Boolean, default: false },
  allowAddOrCreate: { type: Boolean, default: true },
  fetchFn: { type: Function, default: undefined },
  selectedIds: { type: Array, default: undefined },
  hasActions: { type: Boolean, default: true },
})

const emit = defineEmits(['update:modelValue'])

const list = ref(null)
const isAddDrawerOpen = ref(false)
const selectedItems = ref([])
const usbConfigTypeOptions = ref({})

const defaultData = {
  defaultUsbConfigData: {
    usbConfigAction: 'block',
    configApplicableOn: 'current_user',
    platform: 'unix',
  },
}

const tableColumns = [
  { name: `${tc('name')}`, key: 'name' },
  { name: t('usb_configuration_type'), key: 'usbConfigType' },
  { name: `${tc('config_applicable_on')}`, key: 'configApplicableOn' },
  { name: `${tc('platform')}`, key: 'platform' },
  { name: t('usb_configuration_action'), key: 'usbConfigAction' },
  { name: `${tc('description')}`, key: 'description' },
  ...(props.hasActions ? [{ name: `${tc('action', 2)}`, key: 'actions', width: '120px' }] : []),
]

onMounted(() => {
  getUsbConfigurationSupportedDataApi().then((data) => (usbConfigTypeOptions.value = data))
})

const refresh = () => {
  list.value.refresh()
}

const getUsbConfigItems = (limit, offset) => {
  let filters = {}
  if (props.selectedIds) {
    filters.ids = props.selectedIds || []
  } else {
    filters.ids = (props.modelValue || []).map((i) => i.id)
  }
  if (props.fetchFn) {
    return props.fetchFn(filters, limit, offset)
  } else {
    return getUsbConfigurationApi(filters, { quals: [] }, limit, offset)
  }
}

const addUsbConfigItem = (data) => {
  return createUsbConfigurationApi(data)
    .then((response) => {
      const items = [...(props.modelValue || []), response]
      emit('update:modelValue', items)
    })
    .finally(() => refresh())
}

const deleteUsbConfigItem = (item) => {
  const items = (props.modelValue || []).filter((v) => v.id !== item.id)
  emit('update:modelValue', items)
  return Promise.resolve({ ...item }).then(() => {
    refresh()
  })
}

const handleAddSelectedItems = () => {
  refresh()
  const items = [...(props.modelValue || []), ...selectedItems.value]
  emit('update:modelValue', items)
  closeAddDrawer()
}

// The drawer destroys its list on close, so a kept selection would be invisible yet still added.
const closeAddDrawer = () => {
  isAddDrawerOpen.value = false
  selectedItems.value = []
}

const selectionChange = (items) => {
  selectedItems.value = items
}

const getUsbConfigTypeOptions = (platform) => {
  return ((usbConfigTypeOptions.value || {})[platform] || []).map((t_) => ({
    text: `${tc(t_)}`,
    key: t_,
  }))
}

defineExpose({ refresh })
</script>

<style lang="less" scoped>
.usb-selected-item-container {
  max-height: 300px;
  overflow-y: scroll;
}
</style>
