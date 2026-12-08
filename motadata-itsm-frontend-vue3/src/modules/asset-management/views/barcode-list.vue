<template>
  <AdminPage remove-scroll>
    <FlotoCrudContainer
      as-table
      :fetch-fn="getBarcodes"
      :columns="tableColumns"
      prepend-new-item
      default-sort="createdTime"
    >
      <template #add-controls>
        <MRow class="mb-4" :gutter="0">
          <MCol :size="6"> </MCol>
          <MCol :size="6" class="!flex justify-end">
            <BarcodeConfigurationDrawer style="display: inline-flex" class="mr-2" />
          </MCol>
        </MRow>
      </template>
      <template #actions="{ item }">
        <td>
          <div class="flex justify-left items-center">
            <ReprintBarcode :default-data="item" />
          </div>
        </td>
      </template>
    </FlotoCrudContainer>
  </AdminPage>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import BarcodeConfigurationDrawer from '../components/barcode-configuration-drawer.vue'
import ReprintBarcode from './reprint-barcode.vue'
import { getBarcodesApi } from '../api/barcode-api'

defineOptions({ name: 'BarcodeList' })

const { t, tc, __t } = useI18n()

const tableColumns = [
  {
    name: __t('auto_generation_strategy'),
    key: 'autoGenerationStrategy',
    sortable: true,
  },
  { name: t('prefix'), key: 'prefix', sortable: true },
  { name: __t('started_from'), key: 'startedFrom' },
  {
    name: t('current_value'),
    key: 'currentValue',
  },
  {
    name: tc('action', 2),
    key: 'actions',
    width: '280px',
  },
]

function getBarcodes(limit, offset, sort) {
  return getBarcodesApi({}, limit, offset, sort)
}
</script>
