<template>
  <FlotoCrudContainer
    ref="listRef"
    as-table
    prepend-new-item
    :fetch-fn="getVmDetails"
    :columns="tableColumns"
  >
    <template v-slot:form> <span></span></template>
    <template v-slot:cpuLimit="{ item }">
      <td v-if="item.cpuLimit === -1" class="resource-link">
        {{ tc('unlimited') }}
      </td>
      <td v-else class="resource-link">{{ item.cpuLimit }}</td>
    </template>
    <template v-slot:assetName="{ item }">
      <td>
        <a :href="getHref(item)" target="_blank">{{ item.assetName }}</a>
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useRouter } from 'vue-router'
import { useModulesStore } from '@/state/modulesStore'
import constants from '@/constants'
import { getVmDetailsApi } from '@modules/asset/asset-api'

defineOptions({ name: 'CPUAllocation' })

const props = defineProps({
  resourceId: { type: Number, required: true },
  moduleName: { type: String, required: true },
})

const { t, tc } = useI18n()
const router = useRouter()
const modulesStore = useModulesStore()

const listRef = ref(null)

const tableColumns = ref([
  { name: `${tc('vm_id')}`, key: 'assetName' },
  { name: `${tc('vm_name')}`, key: 'assetDispalyName' },
  { name: `${t('limit_in_mhz')}`, key: 'cpuLimit' },
  { name: `${t('reservation_in_mhz')}`, key: 'cpuReservation' },
  { name: `${tc('shares')}`, key: 'cpuShares' },
  { name: `${tc('shares_level')}`, key: 'cpuSharesLevel' },
])

function getVmDetails(limit, offset) {
  return getVmDetailsApi(
    props.resourceId,
    limit,
    offset,
    props.moduleName === constants.CMDB ? 'cmdb' : 'asset'
  )
}

function getHref(item) {
  try {
    const route = item['ci']
      ? modulesStore.getModuleRoute('cmdb', 'view', {
          params: { id: item.id, ciType: constants.CMDB },
        })
      : modulesStore.getModuleRoute('asset', 'view', {
          params: { id: item.id, assetType: constants.ASSET_HARDWARE },
        })
    return router.resolve(route).href
  } catch (e) {
    return '#'
  }
}
</script>
