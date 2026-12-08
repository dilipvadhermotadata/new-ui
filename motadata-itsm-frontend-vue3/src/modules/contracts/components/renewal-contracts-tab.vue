<template>
  <div class="flex flex-col flex-1">
    <MRow v-if="hasRows">
      <MCol class="flex justify-end mb-2">
        <DetailTabDownloadButton
          :parent-model="constants.CONTRACT"
          :detail-tab="DETAIL_TAB_DOWNLOAD.CONTRACT_RENEWAL"
          :resource="resource"
          :tab-label="tc('renewal', 2)"
        />
      </MCol>
    </MRow>
    <ContractSelectionList
      ref="list"
      :disabled="disabled"
      :fetch-fn="fetchContractFn"
      :hidden-columns="[]"
      :searchable="false"
      :show-no-data="true"
      :has-actions="false"
      empty-icon="sync"
      :empty-title="t('no_renewals_yet')"
      :empty-subtitle="t('no_renewals_yet_subtitle')"
    />
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import ContractSelectionList from '@/components/item-selection-list/contract-list.vue'
import DetailTabDownloadButton from '@/components/export/detail-tab-download-button.vue'
import { DETAIL_TAB_DOWNLOAD } from '@/components/export/detail-tab-download-types'
import { useDetailTabRows } from '@/components/export/use-detail-tab-rows'
import { getRenewalContractsApi } from '@modules/contracts/contracts-api'
import constants from '@constants'

defineOptions({
  name: 'RenewalContactsTab',
  inheritAttrs: false,
})

// Props
const { t } = useI18n()

const props = defineProps({
  resourceId: { type: Number, required: true },
  resource: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
})

const { tc } = useI18n()

// Refs
const list = ref(null)
// This tab is not searchable, so every fetch is unfiltered.
const { hasRows, trackRows } = useDetailTabRows()

// Methods
function fetchContractFn(_, criterias, limit, offset) {
  return getRenewalContractsApi(props.resourceId, limit, offset).then((data) => trackRows(data))
}
</script>
