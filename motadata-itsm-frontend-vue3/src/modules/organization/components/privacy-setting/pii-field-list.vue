<template>
  <FlotoCrudContainer as-table :fetch-fn="getPiiFields" :columns="tableColumns">
    <template v-slot:add-controls="{ create, refreshList }">
      <MRow class="mb-4" :gutter="0">
        <MCol :size="6">
          <MInput
            id="search-box"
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
    <template v-slot:form> <span /></template>
    <template v-slot:moduleName="{ item }">
      <td class="text-ellipsis">
        {{ tc(item.moduleName) }}
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getPiiFieldsApi } from '../../privacy-setting-api'

defineOptions({ name: 'PiiFieldList' })

const { t, tc } = useI18n()

const searchTerm = ref('')

const tableColumns = [
  {
    name: t('field_name'),
    key: 'name',
  },
  {
    name: t('module'),
    key: 'moduleName',
  },
]

function getPiiFields(limit, offset) {
  return getPiiFieldsApi({ name: searchTerm.value }, limit, offset)
}
</script>
