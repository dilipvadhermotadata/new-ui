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
              type="project_risk"
              :create-fn="addRiskType"
              :update-fn="updateRiskType"
              @submit="submit"
            >
              <template #heading>
                {{ t('add_project_risk') }}
              </template>
              <template #trigger>
                <a class="flex items-center mb-3">
                  <MIcon id="add-project-risk" name="plus-circle" size="lg" class="mx-1" />
                  {{ t('add_project_risk') }}
                </a>
              </template>
            </AddForm>
          </template>
          <template #item="{ item, edit, update, remove }">
            <SortableListItem disabled use-margin :use-seperator="false" use-bg>
              <Item
                :item="item"
                :use-color="true"
                hide-default-action
                type="project_risk"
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
import { useProjectRiskTypeMethods } from '@/state/project-risk-type/helpers'
import {
  getRiskTypesApi,
  createRiskTypeApi,
  removeRiskTypeApi,
  updateRiskTypeApi,
} from '../project-management-api'
import SortableListItem from '@/components/sortable/sortable-list-item.vue'
import Item from '@/modules/organization/components/single-item.vue'
import AddForm from '@/modules/change-management/components/single-entry-form.vue'

defineOptions({ name: 'RiskTypeList' })

const { t } = useI18n()
const { fetchProjectRiskTypes } = useProjectRiskTypeMethods()

const crudContainer = ref(null)

function getRiskTypes(pageSize, offset) {
  return getRiskTypesApi({}, pageSize, offset)
}

function deleteRiskType(item) {
  return removeRiskTypeApi(item).then((d) => {
    fetchProjectRiskTypes({ force: true })
    return d
  })
}

function addRiskType(data) {
  return createRiskTypeApi(data).then((d) => {
    fetchProjectRiskTypes({ force: true })
    return d
  })
}

function updateRiskType(data) {
  return updateRiskTypeApi(data).then((d) => {
    fetchProjectRiskTypes({ force: true })
    return d
  })
}

function refresh() {
  crudContainer.value.refresh()
}
</script>
