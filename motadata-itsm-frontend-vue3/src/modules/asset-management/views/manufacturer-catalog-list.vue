<template>
  <AdminPage :remove-scroll="true">
    <FlotoCrudContainer
      as-table
      prepend-new-item
      :fetch-fn="getManufacturerCatalog"
      :delete-fn="deleteManufacturerCatalog"
      :create-fn="addManufacturerCatalog"
      :update-fn="updateManufacturerCatalog"
      :columns="tableColumns"
    >
      <template #add-controls="{ create, refreshList }">
        <MRow class="my-4" :gutter="0">
          <MCol :size="6">
            <MInput
              v-model="searchTerm"
              class="search-box"
              :placeholder="t('search_by_name')"
              @enterKey="refreshList"
            >
              <template #prefix>
                <MIcon name="search" />
              </template>
            </MInput>
          </MCol>
          <MCol :size="6" class="!flex justify-end">
            <FlotoLink
              class="!mx-2"
              variant="default"
              as-button
              :to="
                modulesStore.getModuleRoute('import-csv-batch', '', {
                  params: {
                    moduleName: 'manufacturer',
                  },
                })
              "
            >
              {{ t('import_manufacturer') }}
            </FlotoLink>
            <MButton variant="primary" @click="create">
              {{ t('add_manufacturer') }}
            </MButton>
          </MCol>
        </MRow>
      </template>
      <template #form-header="{ item }">
        {{ t('value_manufacturer', { value: t(item.id ? 'edit' : 'add') }) }}
      </template>
      <template #form-items="{ item: manufacturerCatalog }">
        <ManufacturerCatalogForm :form-data="manufacturerCatalog" />
      </template>
      <template #form-actions="{ submit, cancel, item, processing }">
        <MButton id="update-add-btn" :loading="processing" @click="submit">
          {{ t(item.id ? 'update' : 'add') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="cancel">
          {{ t('cancel') }}
        </MButton>
      </template>
      <template #name="{ item, edit }">
        <td class="resource-link">
          <FlotoAnchorLink @click="edit"> {{ item.name }}</FlotoAnchorLink>
        </td>
      </template>
      <template #displayName="{ item, edit }">
        <td class="resource-link">
          <FlotoAnchorLink @click="edit"> {{ item.displayName }}</FlotoAnchorLink>
        </td>
      </template>
      <template #description="{ item }">
        <td class="text-ellipsis">
          {{ item.description }}
        </td>
      </template>
      <template #actions="{ item, remove, edit }">
        <td>
          <div class="flex justify-left items-center">
            <FlotoDrawer
              :open="currentSelectedItemId === item.id"
              class="flex"
              @hide="currentSelectedItemId = null"
            >
              <template #title> {{ item.displayName }}: {{ t('view_product') }} </template>
              <template #trigger>
                <MButton
                  variant="default"
                  size="small"
                  class="mr-2"
                  @click="currentSelectedItemId = item.id"
                >
                  {{ t('view_product') }}
                </MButton>
              </template>
              <ProductCatalogList disabled :manufacturer-id="item.id" />
              <template #actions="{ hide }">
                <MButton id="done-btn" variant="default" @click="hide">
                  {{ t('done') }}
                </MButton>
              </template>
            </FlotoDrawer>
            <MTooltip :class="{ invisible: !item.canEdit }">
              <template #trigger>
                <MIcon name="pencil" class="mx-2 cursor-pointer text-primary" @click="edit" />
              </template>
              {{ t('edit') }}
            </MTooltip>
            <FlotoDeleteBtn
              only-icon
              :class="{ invisible: !item.canDelete }"
              :message="t('confirm_delete_item', { item: tc('manufacturer') })"
              @confirm="remove"
            />
          </div>
        </td>
      </template>
    </FlotoCrudContainer>
  </AdminPage>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'
import ManufacturerCatalogForm from '../components/manufacturer-catalog-form.vue'
import ProductCatalogList from './product-catalog-list.vue'
import {
  getManufacturerCatalogsApi,
  deleteManufacturerCatalogApi,
  updateManufacturerCatalogApi,
  createManufacturerCatalogApi,
} from '../api/manufacturer-catalog-api'

defineOptions({
  name: 'ManufacturerCatalogList',
})

const { t, tc } = useI18n()
const modulesStore = useModulesStore()

const currentSelectedItemId = ref(null)
const searchTerm = ref('')

const tableColumns = computed(() => [
  { name: t('id'), key: 'name' },
  { name: t('name'), key: 'displayName' },
  {
    name: t('description'),
    key: 'description',
  },
  {
    name: tc('action', 2),
    key: 'actions',
    width: '220px',
  },
])

const getManufacturerCatalog = (limit, offset) => {
  return getManufacturerCatalogsApi({ displayName: searchTerm.value }, limit, offset)
}

const deleteManufacturerCatalog = ({ id }) => {
  return deleteManufacturerCatalogApi(id)
}

const updateManufacturerCatalog = (data) => {
  return updateManufacturerCatalogApi(data)
}

const addManufacturerCatalog = (data) => {
  const requestData = { ...data, enabled: true }
  return createManufacturerCatalogApi(requestData)
}
</script>
