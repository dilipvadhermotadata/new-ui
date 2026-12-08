<template>
  <div class="my-4">
    <MRow class="mb-4" :gutter="0">
      <MCol :size="6" class="flex">
        <MIcon name="square-m" size="lg" class="mx-1" />
        {{ t('for_master_and') }}
        <MIcon name="square-s" size="lg" class="mx-1" />
        {{ t('for_slave') }}
      </MCol>
      <MCol :size="6" class="!flex justify-end items-center">
        <MTooltip>
          <template v-slot:trigger>
            <MButton
              class="mx-1"
              variant="neutral-lighter"
              shape="circle"
              :shadow="false"
              :aria-label="t('refresh')"
              @click="refresh"
            >
              <MIcon name="sync" />
            </MButton>
          </template>
          {{ tc('refresh') }}
        </MTooltip>
        <MSwitch
          id="history"
          :checked="showHistory"
          @change="showHistory = $event"
          size="small"
          class="mx-1"
        />
        {{ t('history') }}
      </MCol>
    </MRow>
    <FlotoCrudContainer
      :key="renderCount"
      ref="listRef"
      :fetch-fn="getApplicationStabilityMonitoring"
      :columns="tableColumns"
      :per-page="showHistory ? undefined : 1"
      :scrollable="false"
      as-table
    >
      <template v-slot:form><span /></template>
      <template v-slot:add-controls="{ refreshList }"> </template>

      <template v-slot:id="{ item }">
        <td class="text-ellipsis">
          {{ item.id || '---' }}
        </td>
      </template>

      <template v-slot:serverType="{ item }">
        <td class="text-ellipsis">
          {{ item.serverType || '---' }}
        </td>
      </template>
      <template v-slot:createdAt="{ item }">
        <td class="text-ellipsis">
          {{ datetime(item.createdAt) }} <br />
          <small>({{ timeago(item.createdAt) }})</small>
        </td>
      </template>

      <template v-slot:status="{ item }">
        <td class="text-ellipsis">
          <div class="flex">
            <div class="flex flex-col flex-end mx-1">
              <div class="justify-end flex">{{ `${tc('clustering')}:` }}</div>
              <div class="justify-end flex">{{ tc('connectivity_enabled') }}:</div>
              <div class="justify-end flex">
                {{ `${tc('replication_state')}:` }}
              </div>
              <div class="justify-end flex">
                {{ `${tc('record_sync_status')}:` }}
              </div>
              <div class="justify-end flex">
                {{ `${tc('file_sync_status')}:` }}
              </div>
            </div>
            <div class="flex flex-col">
              <div>
                <span v-if="item.dbClustering">
                  <FlotoDot class="mx-1" :bg="colors.success" />
                  {{ tc('enabled') }}
                </span>
                <span v-else>
                  <FlotoDot class="mx-1" :bg="colors['neutral-light']" />
                  {{ tc('disabled') }}
                </span>
              </div>
              <div>
                <span v-if="item.connectivity">
                  <FlotoDot class="mx-1" :bg="colors.success" />
                  {{ tc('enabled') }}
                </span>
                <span v-else>
                  <FlotoDot class="mx-1" :bg="colors['neutral-light']" />
                  {{ tc('disabled') }}
                </span>
              </div>
              <div>
                <span v-if="item.replicationStatus === 'active'">
                  <FlotoDot class="mx-1" :bg="colors.success" />
                  {{ tc('active') }}
                </span>
                <span v-else>
                  <FlotoDot class="mx-1" :bg="colors['neutral-light']" />
                  {{ tc('in_active') }}
                </span>
              </div>
              <div>
                <span v-if="item.alertTriggered">
                  <FlotoDot class="mx-1" :bg="colors.error" />
                  {{ tc('error') }}
                </span>
                <span v-else>
                  <FlotoDot class="mx-1" :bg="colors.success" />
                  {{ tc('success') }}
                </span>
              </div>
              <div>
                <span v-if="item.master?.fileSyncCronEnabled">
                  <FlotoDot class="mx-1" :bg="colors.success" />
                  {{ tc('active') }}
                </span>
                <span v-else>
                  <FlotoDot class="mx-1" :bg="colors['neutral-light']" />
                  {{ tc('in_active') }}
                </span>
              </div>
            </div>
          </div>
        </td>
      </template>

      <template v-slot:clientIp="{ item }">
        <td class="text-ellipsis">
          <div class="flex flex-col">
            <div class="text-ellipsis flex items-center">
              <MIcon name="square-m" size="lg" class="mx-1" />
              {{ item.master.clientIp || '---' }}
            </div>
            <div class="text-ellipsis flex items-center">
              <MIcon name="square-s" size="lg" class="mx-1" />
              {{ item.slave.clientIp || '---' }}
            </div>
          </div>
        </td>
      </template>

      <template v-slot:writeLag="{ item }">
        <td class="text-ellipsis">
          <div class="flex flex-col">
            <div class="text-ellipsis flex items-center">
              <MIcon name="square-m" size="lg" class="mx-1" />
              {{ item.master.writeLag || '---' }}
            </div>
            <div class="text-ellipsis flex items-center">
              <MIcon name="square-s" size="lg" class="mx-1" />
              {{ item.slave.writeLag || '---' }}
            </div>
          </div>
        </td>
      </template>

      <template v-slot:state="{ item }">
        <td class="text-ellipsis">
          <div class="flex flex-col">
            <div class="text-ellipsis flex items-center">
              <MIcon name="square-m" size="lg" class="mx-1" />
              {{ item.master.state || '---' }}
            </div>
            <div class="text-ellipsis flex items-center">
              <MIcon name="square-s" size="lg" class="mx-1" />
              {{ item.slave.state || '---' }}
            </div>
          </div>
        </td>
      </template>

      <template v-slot:syncState="{ item }">
        <td class="text-ellipsis">
          <div class="flex flex-col">
            <div class="text-ellipsis flex items-center">
              <MIcon name="square-m" size="lg" class="mx-1" />
              {{ item.master.syncState || '---' }}
            </div>
            <div class="text-ellipsis flex items-center">
              <MIcon name="square-s" size="lg" class="mx-1" />
              {{ item.slave.syncState || '---' }}
            </div>
          </div>
        </td>
      </template>
      <template v-slot:action="{ item }">
        <td class="text-ellipsis">
          <MButton variant="default" @click="viewingResource = item">
            {{ t('database_health') }}
          </MButton>
        </td>
      </template>
    </FlotoCrudContainer>
    <DatabaseHealthDrawer :resource="viewingResource" @hide="viewingResource = null" />
  </div>
</template>
<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { colors } from '@utils/color'
import datetime from '@/filters/datetime'
import timeago from '@/filters/timeago'
import DatabaseHealthDrawer from '../database-health-drawer.vue'
import { getApplicationStabilityMonitoringApi } from '../../api/application-stability-monitoring'

defineOptions({ name: 'DCDRTab' })

const { t, tc } = useI18n()

const props = defineProps({
  type: { type: String, required: true },
})

const viewingResource = ref(null)
const showHistory = ref(false)
const renderCount = ref(1)
const listRef = ref(null)

const tableColumns = computed(() => [
  {
    name: tc('status'),
    key: 'status',
  },
  {
    name: tc('client_ip'),
    key: 'clientIp',
  },
  {
    name: tc('state'),
    key: 'state',
  },
  {
    name: tc('sync_state'),
    key: 'syncState',
  },
  {
    name: tc('write_lag'),
    key: 'writeLag',
  },
  {
    name: tc('created_time'),
    key: 'createdAt',
  },
  {
    name: tc('action'),
    key: 'action',
  },
])

watch(showHistory, () => {
  setTimeout(() => {
    renderCount.value++
  }, 500)
})

function getApplicationStabilityMonitoring(limit, offset) {
  return getApplicationStabilityMonitoringApi(props.type, showHistory.value ? limit : 1, offset)
}

function refresh() {
  listRef.value.refresh()
}
</script>
