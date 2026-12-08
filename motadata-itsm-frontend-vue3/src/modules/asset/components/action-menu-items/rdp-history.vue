<template>
  <FlotoDrawer :open="show" width="65%" @hide="hideDrawer">
    <template v-slot:title>
      {{ __tc('rdp_history') }}
    </template>
    <FlotoCrudContainer as-table prepend-new-item :columns="tableColumns" :fetch-fn="getRdpHistory">
      <template v-slot:rdpUserIds="{ item }">
        <td class="resource-link">
          <FlotoRequesterPicker :model-value="item.rdpUserIds" disabled as-tag multiple />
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
      <template v-slot:reason="{ item }">
        <td class="resource-link">
          {{ item.reason || '---' }}
        </td>
      </template>
    </FlotoCrudContainer>
    <template v-slot:actions="{ hide }">
      <MButton variant="default" @click="hide">
        {{ t('cancel') }}
      </MButton>
    </template>
  </FlotoDrawer>
</template>
<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import { getRdpHistoryApi } from '@modules/asset/asset-api'

const props = defineProps({
  resourceId: { type: Number, required: true },
  asset: { type: Object, required: true },
  show: { type: Boolean, default: false },
})

const emit = defineEmits(['trigger', 'update:show'])

const { t, tc, __tc } = useI18n()

const showDrawer = ref(false)

const tableColumns = [
  {
    name: `${tc('user')}`,
    key: 'rdpUserIds',
  },
  { name: `${tc('start_date')}`, key: 'startTime' },
  {
    name: `${tc('end_date')}`,
    key: 'endTime',
  },
  {
    name: `${tc('reason')}`,
    key: 'reason',
  },
  {
    name: `${tc('duration')}`,
    key: 'duration',
  },
]

const triggerAction = () => {
  emit('trigger')
  // show modal after dropdown is hide
  setTimeout(() => {
    showDrawer.value = true
  }, 400)
}

const hideDrawer = () => {
  emit('update:show', false)
  showDrawer.value = false
}

const getRdpHistory = (limit, offset) => {
  return getRdpHistoryApi(limit, offset, { asset_name: props.asset.name })
}
</script>
