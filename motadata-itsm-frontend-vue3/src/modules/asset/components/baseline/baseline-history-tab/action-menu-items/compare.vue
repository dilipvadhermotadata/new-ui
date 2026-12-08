<template>
  <FlotoDrawer :open="showDrawer" width="60%" @hide="showDrawer = false">
    <template v-slot:title>
      {{ t('compare_baseline') }}
    </template>
    <div class="inline-flex justify-end mb-2">
      <ExportButton
        :button-text="t('print')"
        class="mr-2"
        :header="`${t('print')}`"
        :options="formatOptions"
        @submit="handleExportBaselineCompare"
      />
    </div>
    <MRow class="flex-1">
      <MCol :size="12" class="left-shadow-only overflow-hidden">
        <MRow class="flex flex-1 h-100">
          <MCol class="flex flex-1 flex-col overflow-hidden">
            <FlotoCrudContainer
              as-table
              :fetch-fn="getCompareBaseline"
              prepend-new-item
              :columns="tableColumns"
            >
              <template v-slot:fieldName="{ item }">
                <td class="text-ellipsis">
                  {{ item.fieldName }}
                  <!-- {{
                    (
                      availableColumns.find(
                        (c) => c.key === item.fieldName
                      ) || {}
                    ).text
                  }} -->
                </td>
              </template>
              <template v-slot:baselineOneValue="{ item }">
                <td class="text-ellipsis">
                  <AttributeFieldElement
                    :class="item.different ? 'text-secondary-red' : ''"
                    disabled
                    :column="availableColumns.find((c) => c.key === item.fieldKey)"
                    :item="prepareItem(item, item.baselineOneValue)"
                  />
                </td>
              </template>
              <template v-slot:baselineTwoValue="{ item }">
                <td class="text-ellipsis">
                  <AttributeFieldElement
                    :class="item.different ? 'text-secondary-red' : ''"
                    disabled
                    :column="availableColumns.find((c) => c.key === item.fieldKey)"
                    :item="prepareItem(item, item.baselineTwoValue)"
                  />
                </td>
              </template>
            </FlotoCrudContainer>
          </MCol>
        </MRow>
      </MCol>
    </MRow>
    <template v-slot:actions="{ hide }">
      <MButton variant="default" @click="hide">
        {{ t('cancel') }}
      </MButton>
    </template>
  </FlotoDrawer>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthStore } from '@/state/auth/authStore'
import ExportButton from '@/modules/reports/components/export-button.vue'
import { getSupportedDataApi } from '@/modules/asset-management/api/manage-baseline-api'
import AttributeFieldElement from '@/components/baseline-attribute-component/baseline-attribute-field-element.vue'
import { transformRuleValue } from '@/data/baseline'
import { compareBaselienApi } from '@/modules/asset/asset-api'

const { t, tc } = useI18n()

const props = defineProps({
  selectedItems: { type: Array, required: true },
})

const emit = defineEmits(['trigger'])

const authStore = useAuthStore()
const accessToken = authStore.accessToken

const formatOptions = [
  { text: t('pdf'), value: 'pdf' },
  { text: t('excel'), value: 'excel' },
]

const showDrawer = ref(false)
const baselineOne = ref(props.selectedItems[0])
const baselineTwo = ref(props.selectedItems.slice(1))
const baseline = ref({})
const availableColumns = ref([])

const tableColumns = computed(() => {
  return [
    { name: `${tc('attribute', 2)}`, key: 'fieldName' },
    {
      name: `${baseline.value && baseline.value.baseline1Name}`,
      key: 'baselineOneValue',
    },
    {
      name: `${baseline.value && baseline.value.baseline2Name}`,
      key: 'baselineTwoValue',
    },
  ]
})

const selectedItemIds = computed(() => {
  return [baselineOne.value.id, ...baselineTwo.value.map(({ id }) => id)]
})

const prepareItem = (item, value) => {
  let itemData = {
    ...(availableColumns.value.find((c) => c.key === item.fieldKey) || {}),
    value: transformRuleValue(value, item.fieldKey),
  }
  return itemData
}

const getSupportData = () => {
  getSupportedDataApi().then((data) => {
    availableColumns.value = data.items
  })
}

const triggerAction = () => {
  emit('trigger')
  setTimeout(() => {
    if (props.selectedItems[0].id > 0 && props.selectedItems[1].id > 0) {
      showDrawer.value = true
    }
  }, 400)
}

defineExpose({
  open: () => {
    showDrawer.value = true
  },
})

const getCompareBaseline = () => {
  const baseline1Id = props.selectedItems[0].id
  const baseline2Id = props.selectedItems[1].id
  return compareBaselienApi(baseline1Id, baseline2Id).then((data) => {
    baseline.value = data.items[0]
    return data
  })
}

const handleExportBaselineCompare = (data) => {
  const baseline1Id = props.selectedItems[0].id
  const baseline2Id = props.selectedItems[1].id
  window.open(
    `/api/analytics/download/compare/baseline/print?baseline1=${baseline1Id}&baseline2=${baseline2Id}&exportFormat=${data.exportFormat}&mid=${accessToken}`,
    '__blank'
  )
}

onMounted(() => {
  getSupportData()
})
</script>
