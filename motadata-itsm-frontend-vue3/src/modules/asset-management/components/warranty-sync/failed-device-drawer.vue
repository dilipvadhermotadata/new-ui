<template>
  <FlotoAnchorLink :aria-label="tc('failed_devices')" @click="triggerDrawer">
    <slot name="trigger">
      {{ devices }}
    </slot>
    <FlotoDrawer width="55%" :open="isDrawerOpen" class="flex" @hide="handleHide">
      <template #title>
        {{ tc('failed_devices') }}
      </template>
      <template #trigger>
        <span />
      </template>
      <FlotoCrudContainer
        ref="list"
        as-table
        prepend-new-item
        :fetch-fn="fetchFn"
        :columns="tableColumns"
      >
        <template #deviceName="{ item }">
          <td class="text-ellipsis">
            {{ item.deviceName || '---' }}
          </td>
        </template>
        <template #errorMessage="{ item }">
          <td class="text-ellipsis">
            <MTooltip>
              <template #trigger>
                {{ item.errorMessage || '---' }}
              </template>
              {{ item.errorMessage || '---' }}
            </MTooltip>
          </td>
        </template>
      </FlotoCrudContainer>
    </FlotoDrawer>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getWarrantySyncFailedDevicesApi } from '../../api/warranty-sync-api'

defineOptions({
  name: 'FailedDeviceDetailDrawer',
})

const props = defineProps({
  resource: { type: Object, required: true },
  devices: { type: Number, default: undefined },
})

const { tc } = useI18n()

const isDrawerOpen = ref(false)

const tableColumns = computed(() => [
  {
    name: tc('device_name'),
    key: 'deviceName',
    minWidth: '150px',
  },
  {
    name: `${tc('error_message')}`,
    key: 'errorMessage',
    minWidth: '300px',
  },
])

const fetchFn = (limit, offset) => {
  return getWarrantySyncFailedDevicesApi(props.resource.id, limit, offset)
}

const triggerDrawer = () => {
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 100)
}

const handleHide = () => {
  setTimeout(() => {
    isDrawerOpen.value = false
  }, 400)
}
</script>
