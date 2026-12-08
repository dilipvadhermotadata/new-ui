<template>
  <FlotoCrudContainer
    as-table
    prepend-new-item
    :scrollable="false"
    :fetch-fn="getSummaryBaselines"
    :columns="tableColumns"
    :show-no-data="false"
    selectable
    :max-allowed-selection="1"
    @selection-change="$emit('selection-change', $event)"
  >
    <template v-slot:add-controls="{ refreshList }">
      <MRow :gutter="0" class="my-2">
        <MCol :size="6">
          <MInput
            v-model="searchTerm"
            class="search-box"
            :placeholder="t('search')"
            @enterKey="refreshList"
          >
            <template v-slot:prefix>
              <MIcon name="search" />
            </template>
          </MInput>
        </MCol>
      </MRow>
    </template>
    <template v-slot:createdById="{ item }">
      <td class="text-ellipsis">
        <FlotoTechnicianPicker :model-value="item.createdById" disabled />
      </td>
    </template>
    <template v-slot:createdTime="{ item }">
      <td class="text-ellipsis">
        <span v-if="item.createdTime">
          {{ datetime(item.createdTime) }}
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template v-slot:publishedDate="{ item }">
      <td class="text-ellipsis">
        <span v-if="item.publishedDate">
          {{ datetime(item.publishedDate) }}
        </span>
        <span v-else>---</span>
      </td>
    </template>
  </FlotoCrudContainer>
</template>
<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import {
  buildFlatQualificationStructure,
  buildRelationalQualificationStructure,
  transformBatchQualForServer,
} from '@data/qualification'
import { getSummaryBaselinesApi } from '../../../asset-api'

defineOptions({ name: 'AddBaselineForm' })

const props = defineProps({
  resource: { type: Object, required: true },
  baselineData: { type: Object, default: undefined },
})

const emit = defineEmits(['selection-change'])
const { t, tc } = useI18n()

const searchTerm = ref('')

const tableColumns = computed(() => [
  { name: `${tc('id')}`, key: 'name' },
  { name: `${tc('name')}`, key: 'displayName' },
  { name: `${tc('description')}`, key: 'description' },
  { name: `${tc('created_by')}`, key: 'createdById' },
  { name: `${tc('created_date')}`, key: 'createdTime' },
  { name: `${t('published_on')}`, key: 'publishedDate' },
])

function getSummaryBaselines() {
  return getSummaryBaselinesApi(props.resource.assetTypeId, {
    qualDetails: buildFlatQualificationStructure([
      buildRelationalQualificationStructure('status', 'equal', 'published', 'enum', 'db'),
      ...(searchTerm.value
        ? [
            transformBatchQualForServer(
              [
                buildRelationalQualificationStructure(
                  'name',
                  'contains',
                  searchTerm.value,
                  'string',
                  'db'
                ),
                buildRelationalQualificationStructure(
                  'displayName',
                  'contains',
                  searchTerm.value,
                  'string',
                  'db'
                ),
              ],
              'or'
            ),
          ]
        : []),
      ...(props.baselineData && props.baselineData.baselineId
        ? [
            buildRelationalQualificationStructure(
              'id',
              'not_equal',
              props.baselineData.baselineId,
              'long',
              'db'
            ),
          ]
        : []),
    ]),
  })
}
</script>
