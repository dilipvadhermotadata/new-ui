<template>
  <MRow :gutter="0" class="">
    <MCol :size="12">
      <h6>{{ assetUpdateData.entityModel ? tc(assetUpdateData.entityModel) : '' }}</h6>
    </MCol>
    <MCol :size="12">
      <FlotoCrudContainer
        ref="list"
        as-table
        :columns="columns"
        :scrollable="false"
        :fetch-fn="getApprovalAssetUpdateData"
        :per-page="1000"
        class="h-100 flex flex-1"
      >
        <template v-slot:form>
          <span />
        </template>
        <template v-slot:currentValue="{ item }">
          <td class="text-ellipsis">
            <MTooltip v-if="item.currentValue !== '---'">
              <template v-slot:trigger>
                {{ item.currentValue }}
              </template>
              {{ item.currentValue }}
            </MTooltip>
            <span v-else>---</span>
          </td>
        </template>
      </FlotoCrudContainer>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref } from 'vue'
import { generateId } from '@/utils/id'
import { getMakercheckerUpdateDataApi } from '../approval-api'
import { useI18n } from '@/composables/useI18n'

const { t, tc } = useI18n()

// Define props
const props = defineProps({
  stageId: {
    type: Number,
    required: true,
  },
})

// Reactive state
const assetUpdateData = ref({})

// Table columns
const columns = [
  {
    name: `${t('field')}`,
    key: 'key',
  },
  {
    name: `${t('old_value')}`,
    key: 'oldValue',
  },
  {
    name: `${t('new_value')}`,
    key: 'newValue',
  },
  {
    name: `${tc('comment', 2)}`,
    key: 'currentValue',
  },
]

// Fetch data function
const getApprovalAssetUpdateData = async () => {
  const data = await getMakercheckerUpdateDataApi(props.stageId)
  assetUpdateData.value = { ...data }
  return {
    items: (data.makerCheckerUpdateData || []).map((i) => ({
      ...i,
      id: generateId(),
    })),
    total: (data.makerCheckerUpdateData || []).length,
  }
}
</script>
