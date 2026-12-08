<template>
  <AdminPage :remove-scroll="true">
    <FlotoCrudContainer
      as-table
      prepend-new-item
      :fetch-fn="getVendorCatalog"
      :delete-fn="deleteVendorCatalog"
      :create-fn="addVendorCatalog"
      :update-fn="updateVendorCatalog"
      :columns="tableColumns"
      :default-item="vendorDefaultItem"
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
              class="mx-2"
              variant="default"
              as-button
              :to="
                modulesStore.getModuleRoute('import-csv-batch', '', {
                  params: {
                    moduleName: 'vendor',
                  },
                })
              "
            >
              {{ t('import_vendor') }}
            </FlotoLink>
            <MButton id="add-vendor-btn" variant="primary" @click="create">
              {{ t('add_vendor') }}
            </MButton>
          </MCol>
        </MRow>
      </template>
      <template #form-header="{ item }">
        {{ t('value_vendor', { value: t(item.id ? 'edit' : 'add') }) }}
      </template>
      <template #form-items="{ item: vendorCatalog }">
        <VendorCatalogForm :form-data="vendorCatalog" />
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
      <template #email="{ item, edit }">
        <td class="resource-link">
          <FlotoAnchorLink @click="edit"> {{ item.email }}</FlotoAnchorLink>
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
              <template #title> {{ item.displayName }}: {{ tc('manage_product', 2) }} </template>
              <template #trigger>
                <MButton
                  variant="default"
                  size="small"
                  class="mr-1"
                  @click="currentSelectedItemId = item.id"
                >
                  {{ tc('manage_product', 2) }}
                </MButton>
              </template>
              <ProductVendorList
                type="product"
                :vendor-id="item.id"
                :default-item="{ vendorId: item.id }"
              />
              <template #actions="{ hide }">
                <MButton id="done-btn" variant="default" @click="hide">
                  {{ t('done') }}
                </MButton>
              </template>
            </FlotoDrawer>

            <MTooltip :class="{ invisible: !item.canEdit }">
              <template #trigger>
                <MButton
                  variant="transparent"
                  :shadow="false"
                  class="small-icon-button"
                  @click="edit"
                >
                  <MIcon name="pencil" size="lg" />
                </MButton>
              </template>
              {{ t('edit') }}
            </MTooltip>

            <FlotoDeleteBtn
              only-icon
              size="lg"
              :class="{ invisible: !item.canDelete }"
              :message="t('confirm_delete_item', { item: tc('vendor') })"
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
import VendorCatalogForm from '../components/vendor-catalog-form.vue'
import ProductVendorList from '../components/manage-product-vendor.vue/product-vendor-list.vue'
import {
  getVendorCatalogsApi,
  deleteVendorCatalogApi,
  updateVendorCatalogApi,
  createVendorCatalogApi,
} from '../api/vendor-catalog-api'

defineOptions({
  name: 'VendorCatalogList',
})

const { t, tc } = useI18n()
const modulesStore = useModulesStore()

const currentSelectedItemId = ref(null)
const searchTerm = ref('')
const vendorDefaultItem = { address: {} }

const tableColumns = computed(() => [
  { name: t('id'), key: 'name' },
  { name: t('name'), key: 'displayName' },
  { name: tc('email'), key: 'email' },
  {
    name: t('description'),
    key: 'description',
  },
  {
    name: tc('action', 2),
    key: 'actions',
    width: '280px',
  },
])

const getVendorCatalog = (limit, offset) => {
  return getVendorCatalogsApi({ displayName: searchTerm.value }, limit, offset)
}

const deleteVendorCatalog = ({ id }) => {
  return deleteVendorCatalogApi(id)
}

const updateVendorCatalog = (data) => {
  return updateVendorCatalogApi(data)
}

const addVendorCatalog = (data) => {
  const requestData = { ...data, enabled: true }
  return createVendorCatalogApi(requestData)
}
</script>
