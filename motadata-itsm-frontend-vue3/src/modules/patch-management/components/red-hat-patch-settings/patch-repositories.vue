<template>
  <FlotoCrudContainer
    as-table
    scrollable
    :use-padding="false"
    prepend-new-item
    :fetch-fn="getAgentNomination"
    :columns="tableColumns"
  >
    <template v-slot:name="{ item }"
      ><td class="text-ellipsis">{{ item.name || '---' }}</td></template
    >
    <template v-slot:majorVersion="{ item }"
      ><td class="text-ellipsis">{{ item.majorVersion || '---' }}</td></template
    >
    <template v-slot:minorVersion="{ item }"
      ><td class="text-ellipsis">{{ item.minorVersion || '---' }}</td></template
    >
    <template v-slot:fullPath="{ item }"
      ><td class="text-ellipsis">{{ tc(item.fullPath) || '---' }}</td></template
    >
    <template v-slot:lastSyncTime="{ item }"
      ><td class="text-ellipsis">
        {{ !item.lastSyncTime ? '---' : datetime(item.lastSyncTime) }}
      </td></template
    >
  </FlotoCrudContainer>
</template>
<script setup>
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime.js'
import { getRedhatReposApi } from '../../api/red-hat-patch-settings-api'

defineOptions({ name: 'PatchRepositoriesList' })

const { tc } = useI18n()

const tableColumns = [
  { name: tc('name'), key: 'name' },
  { name: tc('major_version'), key: 'majorVersion' },
  { name: tc('minor_version'), key: 'minorVersion' },
  { name: tc('url'), key: 'fullPath' },
  { name: tc('last_sync_time'), key: 'lastSyncTime' },
]

function getAgentNomination(limit, offset) {
  return getRedhatReposApi(limit, offset)
}
</script>
