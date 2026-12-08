<template>
  <div class="my-4 flex flex-col min-h-0 min-w-0">
    <MRow class="mb-4" :gutter="0">
      <MCol :size="12" class="!flex justify-end items-center">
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
      </MCol>
    </MRow>
    <div class="flex flex-1 min-w-0 min-h-0">
      <FlotoCrudContainer
        ref="listRef"
        :fetch-fn="getCacheInfo"
        :columns="tableColumns"
        :scrollable="false"
        as-table
      >
        <template v-slot:form><span /></template>
        <template v-slot:add-controls="{ refreshList }"> </template>
        <template v-slot:name="{ item }">
          <td class="text-ellipsis">
            {{ item.name || '---' }}
          </td>
        </template>
        <template v-slot:memoryCostInKb="{ item }">
          <td class="text-ellipsis">
            {{ (item.memoryCostInKb || 0) + ' KB' }}
          </td>
        </template>
        <template v-slot:action="{ item }">
          <td>
            <div class="flex">
              <MButton @click="() => updateCacheInfo(item)">
                {{ t('clear_cache') }}
              </MButton>
              <MButton class="mx-2" variant="default" @click="viewingResource = item">
                {{ t('view_stats') }}
              </MButton>
            </div>
          </td>
        </template>
      </FlotoCrudContainer>
    </div>
    <ViewStatsDrawer :resource="viewingResource" @hide="viewingResource = null" />
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { clearCacheInfoApi, getCacheInfoApi } from '../../api/application-stability-monitoring'
import ViewStatsDrawer from './view-stats-drawer.vue'

defineOptions({ name: 'CacheInfoTab' })

defineProps({
  type: { type: String, required: true },
})

const { t, tc } = useI18n()

const viewingResource = ref(null)
const listRef = ref(null)

const tableColumns = computed(() => {
  return [
    {
      name: t('name'),
      key: 'name',
    },
    {
      name: t('memory_cost'),
      key: 'memoryCostInKb',
    },
    {
      name: t('count'),
      key: 'count',
    },
    {
      name: tc('action'),
      key: 'action',
      width: '250px',
    },
  ]
})

function updateCacheInfo(item) {
  return clearCacheInfoApi(item.name).then(() => {
    refresh()
  })
}

function getCacheInfo() {
  return getCacheInfoApi()
}

function refresh() {
  listRef.value?.refresh()
}
</script>
