<template>
  <AdminPage>
    <MRow :gutter="0" class="px-4 flex-1">
      <MCol class="flex flex-col" :size="6">
        <FlotoCrudContainer
          ref="crudContainerRef"
          :default-item="{ color: '#a5bad0' }"
          :per-page="10000"
          :scrollable="false"
          :fetch-fn="getSoftwareTypes"
          :update-fn="updateSoftwareType"
          :create-fn="addSoftwareType"
          :delete-fn="deleteSoftwareType"
        >
          <template #form="{ submit }">
            <AddForm
              type="software_type"
              :create-fn="addSoftwareType"
              :update-fn="updateSoftwareType"
              @submit="submit"
            >
              <template #heading>
                {{ t('add_software_type') }}
              </template>
              <template #trigger>
                <a class="flex items-center mb-3">
                  <MTooltip>
                    <template #trigger>
                      <MIcon name="plus-circle" size="lg" class="mr-1"></MIcon>
                      {{ t('add_software_type') }}
                    </template>
                    {{ t('add_software_type') }}
                  </MTooltip>
                </a>
              </template>
            </AddForm>
          </template>
          <template #item="{ item, edit, update, remove }">
            <SortableListItem disabled use-margin :use-seperator="false" use-bg>
              <Item
                :item="item"
                hide-default-action
                type="name"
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
import { useSoftwareTypeMethods } from '@/state/software-type/helpers'
import SortableListItem from '@/components/sortable/sortable-list-item.vue'
import {
  getSoftwareTypesApi,
  createSoftwareTypeApi,
  updateSoftwareTypeApi,
  removeSoftwareTypeApi,
} from '../api/software-type-api'
import Item from '@/modules/organization/components/single-item.vue'
import AddForm from '@/modules/change-management/components/single-entry-form.vue'

defineOptions({ name: 'SoftwareTypeList' })

const { t } = useI18n()
const { fetchSoftwareType } = useSoftwareTypeMethods()
const crudContainerRef = ref(null)

function getSoftwareTypes(pageSize, offset) {
  return getSoftwareTypesApi({}, pageSize, offset)
}

function deleteSoftwareType(item) {
  return removeSoftwareTypeApi(item).then((d) => {
    fetchSoftwareType({ force: true })
    return d
  })
}

function addSoftwareType(data) {
  return createSoftwareTypeApi(data).then((d) => {
    fetchSoftwareType({ force: true })
    return d
  })
}

function updateSoftwareType(data) {
  return updateSoftwareTypeApi(data).then((d) => {
    fetchSoftwareType({ force: true })
    return d
  })
}

function refresh() {
  crudContainerRef.value.refresh()
}
</script>
