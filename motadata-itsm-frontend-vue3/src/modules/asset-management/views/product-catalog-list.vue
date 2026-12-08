<template>
  <FlotoCrudContainer
    as-table
    prepend-new-item
    :fetch-fn="getProductCatalog"
    :delete-fn="deleteProductCatalog"
    :create-fn="addProductCatalog"
    :update-fn="updateProductCatalog"
    :columns="tableColumns"
  >
    <template #add-controls="{ create, refreshList }">
      <MRow class="mb-4 px-2" :gutter="0">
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
        <MCol v-if="!disabled" :size="6" class="!flex justify-end">
          <FlotoLink
            variant="default"
            as-button
            :to="
              modulesStore.getModuleRoute('import-csv-batch', '', {
                params: {
                  moduleName: Constants.PRODUCT,
                },
              })
            "
          >
            {{ t('import_product') }}
          </FlotoLink>
          <FlotoLink
            class="!mx-2"
            variant="default"
            as-button
            :to="
              modulesStore.getModuleRoute('import-csv-batch', '', {
                params: {
                  moduleName: Constants.PRODUCTVENDOR,
                },
              })
            "
          >
            {{ t('import_price_list') }}
          </FlotoLink>
          <MButton variant="primary" @click="create">
            {{ t('add_product') }}
          </MButton>
        </MCol>
      </MRow>
    </template>
    <template #form-header="{ item }">
      {{ t(item.id ? 'edit_product' : 'add_product') }}
    </template>
    <template #form-items="{ item: productCatalog }">
      <ProductCatalogForm :form-data="productCatalog" />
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
        <FlotoAnchorLink :disabled="disabled" @click="edit"> {{ item.name }}</FlotoAnchorLink>
      </td>
    </template>
    <template #displayName="{ item, edit }">
      <td class="resource-link">
        <FlotoAnchorLink :disabled="disabled" @click="edit">
          {{ item.displayName }}</FlotoAnchorLink
        >
      </td>
    </template>
    <template #productType="{ item }">
      <td class="text-ellipsis">
        <ProductTypePicker text-only placeholder="---" :model-value="item.productType" disabled />
      </td>
    </template>
    <template #manufacturer="{ item }">
      <td class="text-ellipsis">
        <ManufacturerPicker
          :key="item.manufacturer"
          text-only
          placeholder="---"
          :model-value="item.manufacturer"
          disabled
        />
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
            <template #title>
              {{ item.displayName }}:
              {{ tc(disabled ? 'view_vendor' : 'manage_vendor', 2) }}
            </template>
            <template #trigger>
              <MButton
                id="manage-vendor-btn"
                variant="default"
                size="small"
                @click="currentSelectedItemId = item.id"
              >
                {{ tc(disabled ? 'view_vendor' : 'manage_vendor', 2) }}
              </MButton>
            </template>
            <ProductVendorList
              type="vendor"
              :product-id="item.id"
              :disabled="disabled"
              :default-item="{ productId: item.id }"
            />
            <template #actions="{ hide }">
              <MButton id="done-btn" variant="default" @click="hide">
                {{ t('done') }}
              </MButton>
            </template>
          </FlotoDrawer>
          <ProductDepreciationDrawer
            v-if="!disabled && hasAssetModule"
            class="flex items-center"
            :product="item"
          >
            <MTooltip>
              <template #trigger>
                <MIcon name="cog" class="ml-2 cursor-pointer text-primary" />
              </template>
              {{ t('configure_depreciation') }}
            </MTooltip>
            <template #header> {{ item.displayName }}: {{ t('configure_depreciation') }} </template>
          </ProductDepreciationDrawer>

          <MTooltip v-if="!disabled" :class="{ invisible: !item.canEdit }">
            <template #trigger>
              <MIcon name="pencil" class="ml-2 cursor-pointer text-primary" @click="edit" />
            </template>
            {{ t('edit') }}
          </MTooltip>

          <FlotoDeleteBtn
            v-if="!disabled"
            only-icon
            class="mx-2"
            :class="{ invisible: !item.canDelete }"
            :message="t('confirm_delete_item', { item: tc('product') })"
            @confirm="remove"
          />
        </div>
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useLicenseStore } from '@/state/license/licenseStore'
import { useModulesStore } from '@/state/modulesStore'
import ProductCatalogForm from '../components/product-catalog-form.vue'
import ProductVendorList from '../components/manage-product-vendor.vue/product-vendor-list.vue'
import {
  getProductCatalogsApi,
  deleteProductCatalogApi,
  updateProductCatalogApi,
  createProductCatalogApi,
} from '../api/product-catalog-api'
import ProductTypePicker from '@/components/data-picker/product-type-picker.vue'
import ManufacturerPicker from '@/components/data-picker/manufacturer-picker.vue'
import ProductDepreciationDrawer from '../components/product-depreciation/product-depriciation-drawer.vue'

defineOptions({
  name: 'ProductCatalogList',
})

const props = defineProps({
  disabled: { type: Boolean, default: false },
  manufacturerId: { type: Number, default: undefined },
})

const { t, tc } = useI18n()
const licenseStore = useLicenseStore()
const modulesStore = useModulesStore()

const currentSelectedItemId = ref(null)
const searchTerm = ref('')

const tableColumns = computed(() => [
  { name: t('id'), key: 'name' },
  { name: t('name'), key: 'displayName' },
  { name: tc('product_type'), key: 'productType' },
  { name: tc('manufacturer'), key: 'manufacturer' },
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

const hasAssetModule = computed(() => {
  return licenseStore.availableModules.indexOf(Constants.ASSET) >= 0
})

// Methods
const getProductCatalog = (limit, offset) => {
  const filter = { displayName: searchTerm.value }
  if (props.manufacturerId) {
    filter.manufacturer = props.manufacturerId
  }
  return getProductCatalogsApi(filter, limit, offset)
}

const deleteProductCatalog = ({ id }) => {
  return deleteProductCatalogApi(id)
}

const updateProductCatalog = (data) => {
  return updateProductCatalogApi(data)
}

const addProductCatalog = (data) => {
  const requestData = { ...data, enabled: true }
  return createProductCatalogApi(requestData)
}
</script>
