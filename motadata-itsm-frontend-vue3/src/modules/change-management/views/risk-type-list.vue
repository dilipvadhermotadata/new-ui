<template>
  <AdminPage>
    <MRow :gutter="0" class="px-4 flex-1">
      <MCol class="flex flex-col" :size="6">
        <FlotoCrudContainer
          ref="crudContainer"
          :default-item="{ color: '#a5bad0' }"
          :per-page="10000"
          :scrollable="false"
          :fetch-fn="getRiskTypes"
          :update-fn="updateRiskType"
          :create-fn="addRiskType"
          :delete-fn="deleteRiskType"
        >
          <template #form="{ submit, defaultItem }">
            <AddForm
              :default-value="defaultItem"
              :use-color="true"
              type="change_risk"
              :create-fn="addRiskType"
              :update-fn="updateRiskType"
              @submit="submit"
            >
              <template #heading>
                {{ t('add_change_risk') }}
              </template>
              <template #trigger>
                <a ref="addChangeRiskeRef" class="flex items-center mb-3">
                  <MIcon
                    id="add-change-risk"
                    name="plus-circle"
                    size="lg"
                    class="mx-1"
                    role="button"
                    tabindex="0"
                    :aria-label="`${t('add_change_type')}}`"
                    @keydown.enter.space.stop="() => addChangeRiskeRef.click()"
                  ></MIcon>
                  {{ t('add_change_risk') }}
                </a>
              </template>
            </AddForm>
          </template>
          <template #item="{ item, update, remove }">
            <SortableListItem disabled use-margin :use-seperator="false" use-bg>
              <Item
                :item="item"
                :use-color="true"
                hide-default-action
                type="change_risk"
                @update="update"
                @remove="remove(item)"
              />
            </SortableListItem>
          </template>
        </FlotoCrudContainer>
      </MCol>
    </MRow>
  </AdminPage>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useRiskTypeMethods } from '@/state/risk-type/helpers'
import SortableListItem from '@/components/sortable/sortable-list-item.vue'
import {
  getRiskTypesApi,
  createRiskTypeApi,
  removeRiskTypeApi,
  updateRiskTypeApi,
} from '../change-management-api'
import Item from '@/modules/organization/components/single-item.vue'
import AddForm from '@/modules/change-management/components/single-entry-form.vue'

defineOptions({ name: 'RiskTypeList' })

const { t, tc } = useI18n()
const { fetchRiskTypes } = useRiskTypeMethods()

const crudContainer = ref(null)
const addChangeRiskeRef = ref(null)

function getRiskTypes(pageSize, offset) {
  return getRiskTypesApi({}, pageSize, offset)
}

function deleteRiskType(item) {
  return removeRiskTypeApi(item).then((data) => {
    fetchRiskTypes({ force: true })
    return data
  })
}

function addRiskType(data) {
  return createRiskTypeApi(data).then((response) => {
    fetchRiskTypes({ force: true })
    return response
  })
}

function updateRiskType(data) {
  return updateRiskTypeApi(data).then((response) => {
    fetchRiskTypes({ force: true })
    return response
  })
}

function refresh() {
  crudContainer.value.refresh()
}
</script>
