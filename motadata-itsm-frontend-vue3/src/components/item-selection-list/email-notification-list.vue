<template>
  <FlotoCrudContainer
    :scrollable="scrollable"
    as-table
    :fetch-fn="getNotifications"
    :columns="tableColumns"
    :selectable="true"
    :use-padding="false"
    @selection-change="$emit('selection-change', $event)"
  >
    <template #name="{ item }">
      <td class="resource-link">
        {{ item.name }}
      </td>
    </template>
    <template #enabled="{ item, update }">
      <td align="center">
        <MSwitch
          :checked="item.enabled"
          disabled
          size="small"
          class="mr-2"
          @change="update({ ...item, disabled: !$event })"
        />
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
defineOptions({ name: 'EmailNotificationList' })

import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { getServiceCatalogEmailNotificationApi } from '@modules/email-notification/email-notification-api'

const props = defineProps({
  scrollable: { type: Boolean, default: false },
  parentResourceId: { type: Number, default: undefined },
})

defineEmits(['selection-change'])

const { t } = useI18n()
const moduleName = Constants.REQUEST
const tableColumns = [
  { name: t('name'), key: 'name' },
  { name: t('enabled'), key: 'enabled', width: '80px' },
]

function getNotifications(limit, offset) {
  return getServiceCatalogEmailNotificationApi(moduleName, props.parentResourceId, limit, offset)
}
</script>
