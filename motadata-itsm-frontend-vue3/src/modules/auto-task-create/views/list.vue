<template>
  <AdminPage remove-scroll="true">
    <FlotoCrudContainer
      as-table
      :fetch-fn="getAutoTaskCreate"
      :delete-fn="deleteAutoTaskCreate"
      :update-fn="updateAutoTaskCreate"
      :columns="tableColumns"
    >
      <template v-slot:add-controls>
        <MRow :gutter="0" class="mx-2">
          <MCol :size="12" class="m-align-button mb-2">
            <FlotoLink as-button :to="getModuleRoute('auto-task-create', 'create')">
              {{ t('create_module', { module: tc('task_schedule') }) }}
            </FlotoLink>
          </MCol>
        </MRow>
      </template>
      <template v-slot:name="{ item }">
        <td class="resource-link">
          <FlotoLink
            :to="
              getModuleRoute('auto-task-create', 'edit', {
                params: { id: item.id },
              })
            "
          >
            {{ item.name }}
          </FlotoLink>
        </td>
      </template>
      <template v-slot:subject="{ item }">
        <td class="resource-link">
          {{ item.subject }}
        </td>
      </template>
      <template v-slot:frequency="{ item }">
        <td class="text-ellipsis">
          {{ tc(item.frequency) }}
        </td>
      </template>
      <template v-slot:nextFireTime="{ item }">
        <td class="text-ellipsis">
          <span v-if="item.nextFireTime">
            {{ datetime(item.nextFireTime) }}
          </span>
          <span v-else>---</span>
        </td>
      </template>
      <template v-slot:lastFiredTime="{ item }">
        <td class="text-ellipsis">
          <span v-if="item.lastFiredTime">
            {{ datetime(item.lastFiredTime) }}
          </span>
          <span v-else>---</span>
        </td>
      </template>
      <template v-slot:enabled="{ item, update }">
        <td class="text-ellipsis" align="center">
          <MSwitch
            :checked="item.enabled"
            size="small"
            class="mr-2"
            @change="update({ ...item, disabled: !$event })"
          />
        </td>
      </template>
      <template v-slot:actions="{ item, remove }">
        <td align="right">
          <span class="flex items-center justify-end">
            <FlotoLink
              :to="
                getModuleRoute('auto-task-create', 'edit', {
                  params: { id: item.id },
                })
              "
            >
              <MTooltip>
                <template v-slot:trigger>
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
              :message="
                t('confirm_delete_item', {
                  item: tc('task_schedule'),
                })
              "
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
  getAutoTaskCreatesApi,
  deleteAutoTaskCreateApi,
  toggleEnableApi,
} from '../auto-task-create-api'

defineOptions({ name: 'AutoTaskCreateList' })

const { t, tc } = useI18n()
const { getModuleRoute } = useModules()

const tableColumns = [
  { name: `${t('name')}`, key: 'name' },
  { name: `${t('subject')}`, key: 'subject' },
  { name: `${t('schedule_type_frequency')}`, key: 'frequency' },
  {
    name: `${t('next_execution_time')}`,
    key: 'nextFireTime',
  },
  {
    name: `${t('last_execution_time')}`,
    key: 'lastFiredTime',
  },
  { name: `${t('enabled')}`, key: 'enabled', width: '80px' },
  {
    name: `${tc('action', 2)}`,
    key: 'actions',
    width: '120px',
    align: 'right',
  },
]

function getAutoTaskCreate(limit, offset) {
  return getAutoTaskCreatesApi(limit, offset)
}

function deleteAutoTaskCreate({ id }) {
  return deleteAutoTaskCreateApi(id)
}

function updateAutoTaskCreate(item) {
  return toggleEnableApi(item.id, { disabled: item.disabled })
}
</script>
