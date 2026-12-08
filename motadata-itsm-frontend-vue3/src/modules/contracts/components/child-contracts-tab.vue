<template>
  <div class="flex flex-col flex-1">
    <MRow v-if="hasRows">
      <MCol class="flex justify-end mb-2">
        <DetailTabDownloadButton
          :parent-model="constants.CONTRACT"
          :detail-tab="DETAIL_TAB_DOWNLOAD.CONTRACT_CHILD"
          :resource="resource"
          :tab-label="tc('child_contract', 2)"
        />
      </MCol>
    </MRow>
    <ContractSelectionList
      ref="list"
      disabled
      :fetch-fn="fetchContractFn"
      :searchable="false"
      :show-no-data="true"
      :has-actions="false"
      empty-icon="lucide-copy"
      :empty-title="t('no_child_contracts_yet')"
      :empty-subtitle="t('no_child_contracts_yet_subtitle')"
    />
  </div>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import ContractSelectionList from '@/components/item-selection-list/contract-list.vue'
import DetailTabDownloadButton from '@/components/export/detail-tab-download-button.vue'
import { DETAIL_TAB_DOWNLOAD } from '@/components/export/detail-tab-download-types'
import { useDetailTabRows } from '@/components/export/use-detail-tab-rows'
import { getChildContractsApi } from '@/modules/contracts/contracts-api'
import constants from '@constants'

defineOptions({ name: 'ChildContractsTab' })

const { t } = useI18n()

const props = defineProps({
  resourceId: { type: Number, required: true },
  resource: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
})

const { tc } = useI18n()

// This tab is not searchable, so every fetch is unfiltered.
const { hasRows, trackRows } = useDetailTabRows()

function fetchContractFn(_, criterias, limit, offset) {
  return getChildContractsApi(props.resourceId, limit, offset).then((data) => trackRows(data))
}
</script>
