<template>
  <!-- <FlotoAnchorLink
    :aria-label="`${t('used_by_history')}`"
    @click="triggerAction"
  >
    <slot name="trigger">
      <MIcon name="history" class="action-menu-icon" />
      <span class="action-menu-text">
        {{ t('used_by_history') }}
      </span>
    </slot> -->
  <FlotoDrawer :open="show" width="65%" @hide="hideDrawer">
    <template v-slot:title>
      {{ t('used_by_history') }}:
      {{ moduleName === 'cmdb' ? asset.ciName : asset.name }}
    </template>
    <FlotoCrudContainer
      as-table
      prepend-new-item
      :columns="tableColumns"
      :fetch-fn="getUsedByHistory"
    >
      <template v-slot:value="{ item }">
        <td class="text-ellipsis">
          <FlotoUserDrawer :user-id="item.value" />
        </td>
      </template>
      <template v-slot:startTime="{ item }">
        <td class="text-ellipsis">
          <span v-if="item.startTime">{{ datetime(item.startTime) }}</span>
          <span v-else>---</span>
        </td>
      </template>
      <template v-slot:endTime="{ item }">
        <td class="text-ellipsis">
          <span v-if="item.endTime">{{ datetime(item.endTime) }}</span>
          <span v-else>---</span>
        </td>
      </template>
      <template v-slot:approvalRequestDate="{ item }">
        <td class="text-ellipsis">
          <span v-if="item.approvalRequestDate">{{ datetime(item.approvalRequestDate) }}</span>
          <span v-else>---</span>
        </td>
      </template>
      <template v-slot:approvalResponseDate="{ item }">
        <td class="text-ellipsis">
          <span v-if="item.approvalResponseDate">{{ datetime(item.approvalResponseDate) }}</span>
          <span v-else>---</span>
        </td>
      </template>
      <template v-slot:approvalEndDate="{ item }">
        <td class="text-ellipsis">
          <span v-if="item.approvalEndDate">{{ datetime(item.approvalEndDate) }}</span>
          <span v-else>---</span>
        </td>
      </template>
      <template v-slot:approvalStatus="{ item }">
        <td class="text-ellipsis">
          <span v-if="item.approvalStatus">{{ tc(item.approvalStatus) }}</span>
          <span v-else>---</span>
        </td>
      </template>
      <template v-slot:duration="{ item }">
        <td class="text-ellipsis">
          {{ item.duration || '---' }}
        </td>
      </template>
      <template v-slot:remarks="{ item }">
        <td class="text-ellipsis">
          <ConversationViewDrawer v-if="item.conversationId" :conversation-id="item.conversationId">
            <template v-slot:title>
              <FlotoUserDrawer :user-id="item.value" /> {{ tc('remarks') }}
            </template>
          </ConversationViewDrawer>
          <span v-else>---</span>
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
import { ref, computed, getCurrentInstance } from 'vue'
import Constants from '@/constants'
import { getUsedByOrLocationApi } from '@modules/asset/asset-api'
import { useLicenseComputed } from '@/state/license/helpers'
import { useI18n } from '@/composables/useI18n'
import ConversationViewDrawer from '@components/conversation/components/conversation-view-drawer.vue'
import datetime from '@/filters/datetime'

defineOptions({
  name: 'UsedByHistoryDrawer',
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
    name: `${tc('used_by')}`,
    key: 'value',
  },
  {
    name: `${t('assignment_start_date')}`,
    key: 'startTime',
  },
  {
    name: `${t('assignment_end_date')}`,
    key: 'endTime',
  },
  {
    name: `${t('approval_request_date')}`,
    key: 'approvalRequestDate',
  },
  {
    name: `${t('approval_response_date')}`,
    key: 'approvalResponseDate',
  },
  {
    name: `${t('approval_end_date')}`,
    key: 'approvalEndDate',
  },
  {
    name: `${t('approval_status')}`,
    key: 'approvalStatus',
  },
  {
    name: `${tc('duration')}`,
    key: 'duration',
  },
  {
    name: `${tc('remarks')}`,
    key: 'remarks',
    minWidth: '200px',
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
  emit('update:show', false)
}

const getUsedByHistory = (limit, offset) => {
  const filter = {
    type: 'used_by',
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
</script>
