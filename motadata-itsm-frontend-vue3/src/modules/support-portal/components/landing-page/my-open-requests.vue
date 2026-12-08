<template>
  <div class="flex flex-col flex-1 min-w-0 h-full">
    <div class="box-header flex justify-between items-center">
      <div class="box-title flex pb-1">
        {{ tc('my_open_request', 2) }}
        <div class="total-count">
          {{ total }}
        </div>
      </div>
      <div class="cursor-pointer">
        <FlotoLink :aria-label="tc('my_request')" :to="{ name: 'support-portal.my-requests' }">
          <MIcon name="view-more" size="lg" class="text-light" />
        </FlotoLink>
      </div>
    </div>
    <MDivider class="!mt-1 !mb-2 !lightest" />
    <div v-if="!myRequests.length" class="flex flex-1 items-center jutify-center">
      <FlotoNoData size="small" />
    </div>
    <template v-else>
      <RequestItem
        v-for="request in myRequests"
        :key="request.id"
        :item="request"
        :module-name="moduleName"
      />
    </template>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import CloneDeep from 'lodash/cloneDeep'
import { transformSearchCriteriasForServer, transformSearchCriteriaForServer } from '@data/search'
import { useStatusComputed, useStatusMethods } from '@state/status/helpers'
import { useI18n } from '@/composables/useI18n'
import { useCurrentModule } from '@/composables/useCurrentModule'
import Constants from '@constants'
import { getMyRequestsApi } from '../../support-portal-api'
import RequestItem from './request-item.vue'

defineOptions({
  name: 'MyOpenRequests',
})

// Composables
const { tc } = useI18n()
const currentModule = useCurrentModule()
const { requestStatus } = useStatusComputed()
const { fetchRequestStatus } = useStatusMethods()

// Constants
const moduleName = Constants.REQUEST

// Reactive data
const searchCriteria = ref(transformSearchCriteriasForServer(moduleName, []))
const myRequests = ref([])
const total = ref(0)

// Computed properties
const openStatusId = computed(() => {
  const statuses = requestStatus.value
  if (statuses && statuses.length > 0) {
    const openStatus = statuses.find((status) => status.systemName === 'Open')
    return openStatus ? openStatus.key : undefined
  }
  return undefined
})

// Methods
const getMyOpenRequests = () => {
  if (openStatusId.value) {
    const criterias = CloneDeep(searchCriteria.value)
    const q = transformSearchCriteriaForServer(moduleName, {
      operator: { value: 'in' },
      paramName: 'statusId',
      value: openStatusId.value,
      valueType: 'long',
    })
    criterias.quals.push(q)
    getMyRequestsApi(criterias, 5, 0).then(({ items, total: totalCount }) => {
      myRequests.value = items
      total.value = totalCount
    })
  }
}

// Lifecycle
onMounted(async () => {
  await fetchRequestStatus(Constants.REQUEST).then(async () => {
    await getMyOpenRequests()
  })
})
</script>

<style lang="less" scoped>
.box-header {
  & .box-title {
    font-size: 0.898rem;
    font-weight: 500;
    color: var(--primary-alt);
  }

  & .total-count {
    margin: 0 0.418rem;
    font-size: 0.7rem;
    color: var(--primary);
    background-color: var(--primary-faded-bg);
    border-radius: 0.25rem;
    display: flex;
    align-items: center;
    padding-left: 0.5rem;
    padding-right: 0.5rem;
  }
}
</style>
