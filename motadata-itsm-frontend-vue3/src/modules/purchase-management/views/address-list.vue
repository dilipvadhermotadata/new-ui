<template>
  <AdminPage remove-scroll>
    <FlotoCrudContainer
      as-table
      :fetch-fn="getAddress"
      :delete-fn="deleteAddress"
      :create-fn="createAddress"
      :update-fn="updateAddress"
      :columns="tableColumns"
      :selectable="selectable"
      :max-allowed-selection="1"
      v-bind="$attrs"
      @selection-change="emit('selection-change', $event)"
    >
      <template #add-controls="{ create, refreshList }">
        <MRow class="mb-4 px-4" :gutter="0">
          <MCol :size="6">
            <MInput
              id="search-box"
              v-model="searchTerm"
              class="search-box"
              :placeholder="t('search')"
              @enterKey="refreshList"
            >
              <template #prefix>
                <MIcon name="search" />
              </template>
            </MInput>
          </MCol>
          <MCol :size="6" class="m-align-button">
            <MButton id="create-cost-center" variant="primary" @click="create">
              {{ t('add_address') }}
            </MButton>
          </MCol>
        </MRow>
      </template>
      <template #form-header="{ item }">
        {{ t('value_address', { value: t(item.id ? 'edit' : 'create') }) }}
      </template>
      <template #form-items="{ item }">
        <FlotoFormItem
          id="name-input"
          v-model="item.name"
          auto-focus
          :placeholder="tc('name')"
          rules="required|short_text"
          :label="tc('name')"
        />
        <FlotoFormItem
          id="street-input"
          v-model="item.streetLine"
          :placeholder="tc('street')"
          rules="required|short_text"
          :label="tc('street')"
        />
        <FlotoFormItem
          id="landmark-picker"
          v-model="item.landmark"
          rules="short_text"
          :label="t('landmark')"
          :placeholder="tc('landmark')"
        />
        <MRow :gutter="0">
          <MCol :size="6" class="pr-1">
            <FlotoFormItem
              id="city-picker"
              v-model="item.city"
              rules="required|short_text"
              :label="t('city')"
              :placeholder="tc('city')"
            />
          </MCol>
          <MCol :size="6" class="pl-1">
            <FlotoFormItem
              id="pincode-picker"
              v-model="item.zipCode"
              :label="t('pincode')"
              :placeholder="tc('pincode')"
              :rules="{
                numeric: true,
                max: 6,
              }"
            />
          </MCol>
        </MRow>
        <MRow :gutter="0">
          <MCol :size="6" class="pr-1">
            <FlotoFormItem
              id="state-picker"
              v-model="item.state"
              rules="required|short_text"
              :label="t('state')"
              :placeholder="tc('state')"
            />
          </MCol>
          <MCol :size="6" class="pl-1">
            <FlotoFormItem
              id="country-picker"
              v-model="item.country"
              rules="required|short_text"
              :label="t('country')"
              :placeholder="tc('country')"
            />
          </MCol>
        </MRow>
      </template>
      <template #form-actions="{ submit, cancel, item, processing }">
        <MButton id="create-update-btn" :loading="processing" @click="submit">
          {{ t(item.id ? 'update' : 'create') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="cancel">
          {{ t('cancel') }}
        </MButton>
      </template>
      <template #name="{ item, edit }">
        <td class="resource-link">
          <FlotoAnchorLink v-if="item.canEdit" @click="edit">
            {{ item.name }}
          </FlotoAnchorLink>
          <span v-else>{{ item.name }}</span>
        </td>
      </template>
      <template #streetLine="{ item }">
        <td class="text-ellipsis">
          <span v-if="item.streetLine">{{ item.streetLine }}</span>
          <span v-else>---</span>
        </td>
      </template>
      <template #city="{ item }">
        <td class="text-ellipsis">
          <span v-if="item.city">{{ item.city }}</span>
          <span v-else>---</span>
        </td>
      </template>
      <template #state="{ item }">
        <td class="text-ellipsis">
          <span v-if="item.state">{{ item.state }}</span>
          <span v-else>---</span>
        </td>
      </template>
      <template #country="{ item }">
        <td class="text-ellipsis">
          <span v-if="item.country">{{ item.country }}</span>
          <span v-else>---</span>
        </td>
      </template>
      <template #actions="{ item, remove, edit }">
        <td class="text-right">
          <div class="flex flex-1 justify-end">
            <MTooltip>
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
              :message="
                t('confirm_delete_item', {
                  item: tc('address'),
                })
              "
              @confirm="remove"
            />
          </div>
        </td>
      </template>
      <template #default="slotData">
        <slot v-bind="slotData" />
      </template>
    </FlotoCrudContainer>
  </AdminPage>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import {
  getAddressApi,
  deleteAddressApi,
  updateAddressApi,
  createAddressApi,
} from '../api/address-api'

defineOptions({ name: 'AddressList' })

const props = defineProps({
  selectable: { type: Boolean, default: false },
  parentModule: { type: String, default: undefined },
})

const emit = defineEmits(['selection-change'])

const { t, tc } = useI18n()

const searchTerm = ref('')

const tableColumns = computed(() => [
  {
    name: t('name'),
    key: 'name',
  },
  {
    name: tc('street'),
    key: 'streetLine',
  },
  {
    name: t('city'),
    key: 'city',
  },
  {
    name: tc('state'),
    key: 'state',
  },
  {
    name: t('country'),
    key: 'country',
  },
  {
    name: tc('action', 2),
    key: 'actions',
    resizable: false,
    width: '100px',
    align: 'right',
  },
])

function getAddress(limit, offset, sort) {
  return getAddressApi({ name: searchTerm.value }, limit, offset, sort)
}

function deleteAddress({ id }) {
  return deleteAddressApi(id)
}

function updateAddress(data) {
  return updateAddressApi(data)
}

function createAddress(data) {
  return createAddressApi(data)
}
</script>
