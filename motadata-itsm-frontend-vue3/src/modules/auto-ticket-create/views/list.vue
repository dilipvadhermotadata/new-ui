<template>
  <AdminPage remove-scroll>
    <FlotoCrudContainer
      as-table
      :fetch-fn="getAutoTicketCreate"
      :delete-fn="deleteAutoTicketCreate"
      :update-fn="updateAutoTicketCreate"
      :columns="tableColumns"
      class="h-full"
    >
      <template #add-controls>
        <MRow class="mb-4 px-4" :gutter="0">
          <MCol :size="6">
            <!-- search placeholder -->
          </MCol>
          <MCol :size="6" class="m-align-button">
            <FlotoLink
              id="create-incident-schedule-btn"
              as-button
              :to="modulesStore.getModuleRoute('auto-ticket-create', 'create')"
            >
              {{ t('create_incident_schedule') }}
            </FlotoLink>
          </MCol>
        </MRow>
      </template>
      <template #name="{ item }">
        <td class="resource-link">
          <FlotoLink
            :to="
              modulesStore.getModuleRoute('auto-ticket-create', 'edit', {
                params: { id: item.id },
              })
            "
          >
            {{ item.name }}
          </FlotoLink>
        </td>
      </template>
      <template #subject="{ item }">
        <td class="resource-link">
          {{ item.subject }}
        </td>
      </template>
      <template #frequency="{ item }">
        <td class="text-ellipsis">
          {{ tc(item.frequency) }}
        </td>
      </template>
      <template #nextFireTime="{ item }">
        <td class="text-ellipsis">
          <span v-if="item.nextFireTime">
            {{ datetime(item.nextFireTime) }}
          </span>
          <span v-else>---</span>
        </td>
      </template>
      <template #lastFiredTime="{ item }">
        <td class="text-ellipsis">
          <span v-if="item.lastFiredTime">
            {{ datetime(item.lastFiredTime) }}
          </span>
          <span v-else>---</span>
        </td>
      </template>
      <template #enabled="{ item, update }">
        <td class="text-ellipsis" align="center">
          <MSwitch
            :checked="item.enabled"
            size="small"
            class="mr-2"
            @change="update({ ...item, disabled: !$event })"
          />
        </td>
      </template>
      <template #actions="{ item, remove }">
        <td align="right">
          <span class="flex items-center justify-end">
            <FlotoLink
              :to="
                modulesStore.getModuleRoute('auto-ticket-create', 'edit', {
                  params: { id: item.id },
                })
              "
            >
              <MTooltip>
                <template #trigger>
                  <MButton variant="transparent" class="small-icon-button">
                    <MIcon name="pencil" size="lg" />
                  </MButton>
                </template>
                {{ t('edit') }}
              </MTooltip>
            </FlotoLink>
            <FlotoDeleteBtn
              only-icon
              size="lg"
              class="mx-1"
              :message="t('confirm_delete_item', { item: tc('incident_scheduler') })"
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
import { useModulesStore } from '@/state/modulesStore'
import datetime from '@/filters/datetime'
import {
  getAutoTicketCreatesApi,
  deleteAutoTicketCreateApi,
  toggleEnableApi,
} from '../auto-ticket-create-api'

defineOptions({ name: 'AutoTicketCreateList' })

const { t, tc, __t } = useI18n()
const modulesStore = useModulesStore()

const tableColumns = [
  { name: t('name'), key: 'name' },
  { name: t('subject'), key: 'subject' },
  { name: t('schedule_type'), key: 'frequency' },
  {
    name: __t('next_execution_time'),
    key: 'nextFireTime',
  },
  {
    name: __t('last_execution_time'),
    key: 'lastFiredTime',
  },
  { name: t('enabled'), key: 'enabled', width: '80px' },
  {
    name: tc('action', 2),
    key: 'actions',
    width: '120px',
    align: 'right',
  },
]

function getAutoTicketCreate(limit, offset) {
  return getAutoTicketCreatesApi(limit, offset)
}

function deleteAutoTicketCreate({ id }) {
  return deleteAutoTicketCreateApi(id)
}

function updateAutoTicketCreate(item) {
  return toggleEnableApi(item.id, { disabled: item.disabled })
}
</script>
