<template>
  <AdminPage remove-scroll>
    <FlotoCrudContainer
      as-table
      prepend-new-item
      :fetch-fn="getProductTypes"
      :delete-fn="deleteProductType"
      :create-fn="addProductType"
      :update-fn="updateProductType"
      :columns="tableColumns"
    >
      <template #add-controls="{ create, refreshList }">
        <MRow class="my-4" :gutter="0">
          <MCol :size="6">
            <MInput
              v-model="searchTerm"
              class="search-box"
              :placeholder="tc('search')"
              @enterKey="refreshList"
            >
              <template #prefix>
                <MIcon name="search" />
              </template>
            </MInput>
          </MCol>
          <MCol :size="6" class="!flex justify-end">
            <MButton variant="primary" @click="create">
              {{ t('add_product_type') }}
            </MButton>
          </MCol>
        </MRow>
      </template>
      <template #form-header="{ item }">
        {{ t('value_product_type', { value: t(item.id ? 'edit' : 'add') }) }}
      </template>
      <template #form-items="{ item: productType }">
        <ProductTypeForm :form-data="productType" />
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
          <FlotoAnchorLink @click="edit">
            {{ item.name }}
          </FlotoAnchorLink>
        </td>
      </template>
      <template #type="{ item }">
        <td class="text-ellipsis">
          {{ tc(item.type) }}
        </td>
      </template>
      <template #category="{ item }">
        <td class="text-ellipsis">
          {{ tc(item.category) }}
        </td>
      </template>
      <template #actions="{ item, remove, edit }">
        <td class="text-ellipsis">
          <MTooltip>
            <template #trigger>
              <MIcon name="pencil" class="cursor-pointer text-primary" @click="edit" />
            </template>
            {{ t('edit') }}
          </MTooltip>

          <FlotoDeleteBtn
            only-icon
            class="mx-2"
            :class="{ invisible: !item.canDelete }"
            :message="t('confirm_delete_item', { item: tc('product_type') })"
            @confirm="remove"
          />
        </td>
      </template>
    </FlotoCrudContainer>
  </AdminPage>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useProductTypeMethods } from '@/state/product-type/helpers'
import ProductTypeForm from '../components/product-type-form.vue'
import {
  getProductTypesApi,
  deleteProductTypeApi,
  updateProductTypeApi,
  createProductTypeApi,
} from '../api/product-type-api'

defineOptions({
  name: 'ProductTypeList',
})

const { t, tc } = useI18n()
const { fetchProductTypes } = useProductTypeMethods()

const searchTerm = ref('')

const tableColumns = computed(() => [
  { name: t('name'), key: 'name' },
  {
    name: tc('type'),
    key: 'type',
  },
  {
    name: tc('category'),
    key: 'category',
  },
  {
    name: t('description'),
    key: 'description',
  },
  {
    name: tc('action', 2),
    key: 'actions',
    width: '120px',
  },
])

const getProductTypes = (limit, offset) => {
  return getProductTypesApi({ name: searchTerm.value }, limit, offset)
}

const deleteProductType = ({ id }) => {
  return deleteProductTypeApi(id).then((d) => {
    fetchProductTypes({ force: true })
    return d
  })
}

const updateProductType = (data) => {
  return updateProductTypeApi(data).then((d) => {
    fetchProductTypes({ force: true })
    return d
  })
}

const addProductType = (data) => {
  const requestData = { ...data, enabled: true }
  return createProductTypeApi(requestData).then((d) => {
    fetchProductTypes({ force: true })
    return d
  })
}
</script>
