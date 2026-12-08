<template>
  <AdminPage :remove-scroll="true">
    <FlotoCrudContainer
      as-table
      :fetch-fn="getServices"
      :delete-fn="deleteService"
      :update-fn="updateServiceApi"
      :create-fn="createServiceApi"
      :columns="tableColumns"
    >
      <template v-slot:add-controls="{ refreshList, create }">
        <MRow :gutter="0" class="mx-2">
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
          <MCol :size="6" class="m-align-button">
            <MButton class="mb-2" @click="create">
              {{ t('create_business_service') }}
            </MButton>
          </MCol>
        </MRow>
      </template>
      <template v-slot:form-header="{ item }">
        {{ t('value_business', { value: t(item.id ? 'update' : 'create') }) }}
        {{ tc('service') }}
      </template>
      <template v-slot:form-items="{ item: service }">
        <FlotoFormItem
          id="name-input"
          v-model="service.name"
          :label="t('name')"
          rules="required|short_text"
          :placeholder="t('name')"
        />
        <FlotoFormItem
          id="description-input"
          v-model="service.description"
          rules="description"
          :label="t('description')"
          type="textarea"
          :placeholder="t('description')"
          :rows="5"
        />
      </template>
      <template v-slot:form-actions="{ submit, cancel, processing, item }">
        <MButton id="create-update-btn" :loading="processing" @click="submit">
          {{ t(item.id ? 'update' : 'create') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="cancel">
          {{ t('cancel') }}
        </MButton>
      </template>
      <template v-slot:name="{ item, edit }">
        <td class="resource-link">
          <FlotoAnchorLink @click="edit">
            {{ item.name }}
          </FlotoAnchorLink>
        </td>
      </template>
      <template v-slot:actions="{ item, remove, edit }">
        <td>
          <div class="flex items-center">
            <FlotoAnchorLink :aria-label="t('edit')" @click="edit(item)">
              <MTooltip>
                <template v-slot:trigger>
                  <MButton variant="transparent" class="small-icon-button cursor-pointer">
                    <MIcon name="pencil" size="lg" />
                  </MButton>
                </template>
                {{ t('edit') }}
              </MTooltip>
            </FlotoAnchorLink>
            <FlotoDeleteBtn
              only-icon
              size="lg"
              :message="
                t('confirm_delete_item', {
                  item: t('business_service'),
                })
              "
              @confirm="remove"
            />
          </div>
        </td>
      </template>
    </FlotoCrudContainer>
  </AdminPage>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useBusinessServiceMethods } from '@/state/business-service/helpers'
import {
  getBusinessServiceApi,
  deleteBusinessServiceApi,
  updateBusinessServiceApi,
  createBusinessServiceApi,
} from '../business-service-api'

defineOptions({ name: 'BusinessServiceList' })

const { t, tc } = useI18n()
const { fetchBusinessServices } = useBusinessServiceMethods()

const searchTerm = ref('')
const tableColumns = [
  { name: t('name'), key: 'name' },
  { name: t('description'), key: 'description' },
  {
    name: tc('action', 2),
    key: 'actions',
    width: '120px',
  },
]

function getServices(limit, offset) {
  return getBusinessServiceApi(
    {
      filter: searchTerm.value,
    },
    limit,
    offset
  )
}

function deleteService({ id }) {
  return deleteBusinessServiceApi(id).then((d) => {
    fetchBusinessServices({ force: true })
    return d
  })
}

function createServiceApi(data) {
  return createBusinessServiceApi(data).then((d) => {
    fetchBusinessServices({ force: true })
    return d
  })
}

function updateServiceApi(data) {
  return updateBusinessServiceApi(data).then((d) => {
    fetchBusinessServices({ force: true })
    return d
  })
}
</script>
