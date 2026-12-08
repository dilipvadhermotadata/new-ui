<template>
  <div class="flex flex-col flex-1 min-w-0 h-full">
    <div class="box-header flex justify-between items-center min-w-0">
      <div class="box-title flex pb-1">
        {{ tc('pending_approval', 2) }}
        <div class="total-count">
          {{ total }}
        </div>
      </div>
      <div class="cursor-pointer">
        <FlotoLink
          :aria-label="tc('pending_approval', 2)"
          :to="modulesStore.getRoute('my-approvals')"
        >
          <MIcon name="view-more" size="lg" class="text-light" />
        </FlotoLink>
      </div>
    </div>
    <MDivider class="!mt-1 !mb-2 !lightest" />
    <template v-if="!availablePendingApprovals.length">
      <div class="flex flex-1 items-center jutify-center">
        <FlotoNoData size="small" />
      </div>
    </template>
    <template v-else>
      <PendignApprovalItem
        v-for="approval in availablePendingApprovals"
        :key="approval.id"
        :item="approval"
        :approval-settings="approvalSettings"
        @refresh="getMyOpenPendignApprovals"
      />
    </template>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import CloneDeep from 'lodash/cloneDeep'
import { transformSearchCriteriasForServer, transformSearchCriteriaForServer } from '@data/search'
import { getMyApprovalsApi } from '@modules/my-approval/my-approval-api'
import { getApprovalSettingApi } from '@components/approval/approval-api'
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'
import Constants from '@constants'
import PendignApprovalItem from './pending-approval-item.vue'

defineOptions({
  name: 'PendignApprovals',
})

// Composables
const { tc } = useI18n()
const modulesStore = useModulesStore()
// Reactive data
const pendignApprovals = ref([])
const total = ref(0)
const approvalSettings = ref({})
const searchCriteria = ref(transformSearchCriteriasForServer(Constants.APPROVAL, []))

// Computed properties
const availablePendingApprovals = computed(() => {
  return pendignApprovals.value.slice(0, 3)
})

// Methods
const getApprovalSettings = () => {
  return getApprovalSettingApi().then((data) => {
    approvalSettings.value = data
  })
}

const getMyOpenPendignApprovals = () => {
  const criterias = CloneDeep(searchCriteria.value)
  const q = transformSearchCriteriaForServer(Constants.APPROVAL, {
    operator: { value: 'equal' },
    paramName: 'approverStatus',
    value: 'pending',
    valueType: 'enum',
  })
  criterias.quals.push(q)
  getMyApprovalsApi(true, criterias, 3, 0).then(({ items, total: totalCount }) => {
    pendignApprovals.value = items
    total.value = totalCount
  })
}

// Lifecycle
onMounted(() => {
  getMyOpenPendignApprovals()
  getApprovalSettings()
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
    color: var(--primary-alt);
    background-color: var(--primary-faded-bg);
    border-radius: 0.25rem;
    display: flex;
    align-items: center;
    padding-left: 0.5rem;
    padding-right: 0.5rem;
  }

  & .box-action {
    color: var(--primary);
  }
}
</style>
