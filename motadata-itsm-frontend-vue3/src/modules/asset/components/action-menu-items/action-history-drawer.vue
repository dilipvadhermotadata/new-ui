<template>
  <FlotoDrawer :open="show" width="65%" @hide="hideDrawer">
    <template v-slot:title> {{ t('action_history') }}: {{ asset.name }} </template>
    <FlotoCrudContainer
      as-table
      prepend-new-item
      :columns="tableColumns"
      :fetch-fn="getActionHistory"
    >
      <template v-slot:actionType="{ item }">
        <td class="text-ellipsis">
          {{ tc(item.actionType) }}
        </td>
      </template>
      <template v-slot:createdBy="{ item }">
        <td class="text-ellipsis">
          <FlotoUserDrawer :user-id="item.createdBy" disabled />
        </td>
      </template>
      <template v-slot:createdAt="{ item }">
        <td class="text-ellipsis">
          <span v-if="item.createdAt">{{ datetime(item.createdAt) }}</span>
          <span v-else>---</span>
        </td>
      </template>
      <template v-slot:currentStatus="{ item }">
        <td class="text-ellipsis">
          <CommandStatePicker
            :model-value="item.currentStatus"
            :as-input="false"
            disabled
            :placeholder="'---'"
          />
        </td>
      </template>
      <template v-slot:updatedAt="{ item }">
        <td class="text-ellipsis">
          <span v-if="item.updatedAt">{{ datetime(item.updatedAt) }}</span>
          <span v-else>---</span>
        </td>
      </template>
      <template v-slot:result="{ item }">
        <td class="text-ellipsis">
          {{ item.result || '---' }}
        </td>
      </template>
    </FlotoCrudContainer>
    <template v-slot:actions="{ hide }">
      <MButton variant="default" @click="hide">
        {{ t('done') }}
      </MButton>
    </template>
  </FlotoDrawer>
</template>
<script setup>
import { ref, computed } from 'vue'
import { searchAssetSystemActionApi } from '@modules/asset/asset-api'
import CommandStatePicker from '@components/data-picker/command-state-picker.vue'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'

const { t, tc } = useI18n()

defineOptions({ name: 'LocationHistoryDrawer' })

const props = defineProps({
  asset: { type: Object, required: true },
  show: { type: Boolean, default: false },
})

const emit = defineEmits(['trigger', 'update:show'])

const showDrawer = ref(false)

const tableColumns = computed(() => [
  { name: `${tc('action_type')}`, key: 'actionType' },
  { name: `${tc('initiated_by')}`, key: 'createdBy' },
  { name: `${tc('initiated_time')}`, key: 'createdAt' },
  { name: `${tc('current_status')}`, key: 'currentStatus' },
  { name: `${tc('last_updated_time')}`, key: 'updatedAt' },
  { name: `${tc('remark')}`, key: 'result' },
])

function triggerAction() {
  emit('trigger')
  // show modal after dropdown is hide
  setTimeout(() => {
    showDrawer.value = true
  }, 400)
}

function hideDrawer() {
  showDrawer.value = false
  emit('update:show', false)
}

function getActionHistory(limit, offset) {
  return searchAssetSystemActionApi(props.asset.id, limit, offset)
}
</script>
