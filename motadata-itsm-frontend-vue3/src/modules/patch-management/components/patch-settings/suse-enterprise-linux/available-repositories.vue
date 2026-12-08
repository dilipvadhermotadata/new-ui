<template>
  <FlotoCrudContainer as-table :fetch-fn="fetchRepositories" :columns="tableColumns" class="mt-4">
    <template v-slot:url="{ item }">
      <td class="text-ellipsis">
        <a v-if="item.url" :href="item.url" target="_blank" class="text-blue-600 hover:underline">
          {{ item.url }}
        </a>
        <span v-else>---</span>
      </td>
    </template>
    <template v-slot:description="{ item }">
      <td class="text-ellipsis">
        {{ item.description || '---' }}
      </td>
    </template>
    <template v-slot:distroTarget="{ item }">
      <td class="text-ellipsis">
        {{ item.distroTarget || '---' }}
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { getSuseRepositoriesApi } from '../../../api/suse-enterprise-linux-api'

defineOptions({ name: 'AvailableRepositories' })

const { tc } = useI18n()

const tableColumns = [
  { name: tc('name'), key: 'name' },
  { name: tc('url'), key: 'url' },
  { name: tc('description'), key: 'description' },
  { name: tc('distro_target'), key: 'distroTarget' },
]

function fetchRepositories(limit, offset) {
  return getSuseRepositoriesApi(limit, offset)
}
</script>
