<template>
  <div class="flex flex-1 flex-col">
    <div class="tabs mb-4">
      <MTab v-model:activeKey="currentTab" class="affixed-tab" position="top">
        <MTabPane key="scalar_property" :tab="__tc('scalar_property', 2)" />
        <MTabPane key="table_property" :tab="__tc('table_property', 2)" />
      </MTab>
    </div>
    <div class="flex flex-col flex-1">
      <ScalarPropertyList v-if="currentTab === 'scalar_property'" :device-id="deviceId" />
      <TablePropertyList
        v-if="currentTab === 'table_property'"
        :device-id="deviceId"
        :type="currentTab"
      />
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import ScalarPropertyList from './scalar-property-list.vue'
import TablePropertyList from './table-property-list.vue'

defineOptions({ name: 'SnmpDevicePropertiesDrawer' })

const { __tc } = useI18n()

defineProps({
  deviceId: { type: Number, required: true },
})

const currentTab = ref('scalar_property')
</script>
