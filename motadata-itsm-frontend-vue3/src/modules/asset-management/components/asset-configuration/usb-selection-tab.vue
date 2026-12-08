<template>
  <div class="flex flex-col flex-1">
    <UsbConfigSelectedItemList
      searchable
      :selected-ids="(resource.usbConfigItems || []).map((i) => i.id)"
      :module-name="moduleName"
      :selectable="false"
      :show-no-data="true"
      :allow-add-or-create="false"
      :has-actions="false"
    />
  </div>
</template>

<script setup>
import UsbConfigSelectedItemList from './usb-configuration/usb-config-selected-item-list.vue'

defineOptions({ name: 'AssetConfigurationUsbComponentTab' })

defineProps({
  resourceId: { type: [String, Number], required: true },
  resource: { type: Object, default: () => ({}) },
  moduleName: { type: String, default: undefined },
})
</script>
