<template>
  <!-- <FlotoAnchorLink
    :aria-label="`${t('location_history')}`"
    @click="triggerAction"
  >
    <MIcon name="history" class="action-menu-icon" />
    <span class="ml-1 action-menu-text">
      {{ t('location_history') }}
    </span> -->
  <FlotoDrawer :open="show" width="65%" @hide="hideDrawer">
    <template v-slot:title>
      {{ t('location_history') }}:
      {{ moduleName === 'cmdb' ? asset.ciName : asset.name }}
    </template>
    <FlotoCrudContainer
      as-table
      prepend-new-item
      :columns="tableColumns"
      :fetch-fn="getLocationHistory"
    >
      <template v-slot:value="{ item }">
        <td class="resource-link">
          <FlotoLocationPicker
            :model-value="item.value"
            placeholder="---"
            size="small"
            disabled
            text-only
          />
        </td>
      </template>
      <template v-slot:startTime="{ item }">
        <td class="resource-link">
          <span v-if="item.startTime">{{ datetime(item.startTime) }}</span>
          <span v-else>---</span>
        </td>
      </template>
      <template v-slot:endTime="{ item }">
        <td class="resource-link">
          <span v-if="item.endTime">{{ datetime(item.endTime) }}</span>
          <span v-else>---</span>
        </td>
      </template>
      <template v-slot:duration="{ item }">
        <td class="resource-link">
          {{ item.duration || '---' }}
        </td>
      </template>
    </FlotoCrudContainer>
    <template v-slot:actions="{ hide }">
      <MButton variant="default" @click="hide">
        {{ t('done') }}
      </MButton>
    </template>
  </FlotoDrawer>
  <!-- </FlotoAnchorLink> -->
</template>

<script setup>
import { ref, computed, getCurrentInstance, watch } from 'vue'
import { getUsedByOrLocationApi } from '@modules/asset/asset-api'
import { useLicenseComputed } from '@/state/license/helpers'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import Constants from '@/constants'

defineOptions({
  name: 'LocationHistoryDrawer',
})

const props = defineProps({
  asset: { type: Object, required: true },
  moduleName: { type: String, default: undefined },
  show: { type: Boolean, default: false },
})

const emit = defineEmits(['trigger', 'update:show'])

const instance = getCurrentInstance()

const { t, tc } = useI18n()
const { availableModules } = useLicenseComputed()

const showDrawer = ref(false)

const hasAssetModule = computed(() => {
  return (availableModules.value || []).indexOf(Constants.ASSET) >= 0
})

const hasCmdbModule = computed(() => {
  return (availableModules.value || []).indexOf(Constants.CMDB) >= 0
})

const tableColumns = computed(() => [
  {
    name: `${tc('location')}`,
    key: 'value',
  },
  { name: `${tc('start_date')}`, key: 'startTime' },
  {
    name: `${tc('end_date')}`,
    key: 'endTime',
  },
  {
    name: `${tc('duration')}`,
    key: 'duration',
  },
])

const triggerAction = () => {
  emit('trigger')
  // show modal after dropdown is hide
  setTimeout(() => {
    showDrawer.value = true
  }, 400)
}

const hideDrawer = () => {
  showDrawer.value = false
  emit('update:show', false)
}

const getLocationHistory = (limit, offset) => {
  const filter = {
    type: 'location',
    ids: props.asset.id,
  }
  if (props.moduleName === Constants.CMDB || props.moduleName === Constants.ASSET_HARDWARE) {
    filter.moduleNames = [
      ...(hasCmdbModule.value ? [Constants.CMDB] : []),
      ...(hasAssetModule.value ? [Constants.ASSET_HARDWARE] : []),
    ]
  } else {
    filter.moduleName = props.moduleName
  }
  return getUsedByOrLocationApi(filter, limit, offset)
}

// sync external show prop (Ticket-style control)
watch(
  () => props.show,
  (val) => {
    showDrawer.value = !!val
  },
  { immediate: true }
)
</script>
