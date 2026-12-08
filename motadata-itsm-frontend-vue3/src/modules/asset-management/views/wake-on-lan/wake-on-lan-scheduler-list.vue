<template>
  <AdminPage :remove-scroll="true">
    <FlotoCrudContainer
      as-table
      prepend-new-item
      :fetch-fn="getWOLSchedulers"
      :update-fn="updateWOLScheduler"
      :delete-fn="deleteWOLScheduler"
      :columns="tableColumns"
    >
      <template #add-controls="{ create, refreshList }">
        <MRow class="mb-4 mr-2" :gutter="0">
          <MCol :size="12" class="justify-end !flex">
            <FlotoLink
              id="add-wol-scheduler-btn"
              class="mx-1"
              as-button
              :to="getModuleRoute('asset-management', 'wol-scheduler-create')"
            >
              {{ t('create_wol_schedule') }}
            </FlotoLink>
            <WakeOnLanSettingsDrawer />
          </MCol>
        </MRow>
      </template>
      <template #name="{ item }">
        <td class="text-ellipsis">
          <FlotoLink
            :to="
              getModuleRoute('asset-management', 'wol-scheduler-edit', {
                params: { id: item.id },
              })
            "
            class="mr-2"
          >
            {{ item.name }}
          </FlotoLink>
        </td>
      </template>
      <template #scheduleType="{ item }">
        <td class="text-ellipsis">
          {{ tc(item.flotoSchedule.frequency) || '---' }}
        </td>
      </template>
      <template #nextFireTime="{ item }">
        <td class="text-ellipsis">
          {{ !item.nextFireTime ? '---' : datetime(item.nextFireTime) }}
        </td>
      </template>
      <template #lastFiredTime="{ item }">
        <td class="text-ellipsis">
          {{ !item.lastFiredTime ? '---' : datetime(item.lastFiredTime) }}
        </td>
      </template>
      <template #enabled="{ item, update }">
        <td class="text-ellipsis">
          <MSwitch
            size="small"
            :checked="item.enabled"
            @change="update({ ...item, disabled: !$event })"
          />
        </td>
      </template>
      <template #actions="{ item, remove }">
        <td>
          <span class="flex items-center">
            <FlotoLink
              :to="
                getModuleRoute('asset-management', 'wol-scheduler-edit', {
                  params: { id: item.id },
                })
              "
            >
              <MTooltip>
                <template #trigger>
                  <MButton variant="transparent" :shadow="false" class="small-icon-button">
                    <MIcon id="edit-wol-scheduler" name="pencil" size="lg" />
                  </MButton>
                </template>
                {{ t('edit') }}
              </MTooltip>
            </FlotoLink>
            <FlotoDeleteBtn
              only-icon
              size="lg"
              :message="t('confirm_delete_item', { item: tc('wol_schedule') })"
              @confirm="remove"
            />
          </span>
        </td>
      </template>
    </FlotoCrudContainer>
  </AdminPage>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import datetime from '@/filters/datetime'
import {
  getWOLSchedulersApi,
  toggleEnableApi,
  deleteWOLSchedulerApi,
} from '../../api/wake-on-lan-api.js'
import WakeOnLanSettingsDrawer from '../../components/wake-on-lan/wake-on-lan-settings-drawer.vue'

defineOptions({ name: 'WakeOnLanSchedulerList' })

const { t, tc } = useI18n()
const { getModuleRoute } = useModules()

const tableColumns = [
  {
    name: `${tc('name')}`,
    key: 'name',
    width: '150px',
    minWidth: '150px',
  },
  {
    name: t('schedule_type'),
    key: 'scheduleType',
    width: '150px',
    minWidth: '150px',
  },
  {
    name: `${tc('next_execution_time')}`,
    key: 'nextFireTime',
    width: '150px',
    minWidth: '150px',
  },
  {
    name: `${tc('last_execution_time')}`,
    key: 'lastFiredTime',
    width: '150px',
    minWidth: '150px',
  },
  {
    name: `${t('enabled')}`,
    key: 'enabled',
    width: '150px',
    minWidth: '150px',
  },
  {
    name: `${tc('action', 2)}`,
    key: 'actions',
    width: '150px',
    minWidth: '150px',
  },
]

const getWOLSchedulers = (limit, offset) => {
  return getWOLSchedulersApi(limit, offset)
}

const updateWOLScheduler = (item) => {
  return toggleEnableApi(item.id, { disabled: item.disabled })
}

const deleteWOLScheduler = ({ id }) => {
  return deleteWOLSchedulerApi(id)
}
</script>
