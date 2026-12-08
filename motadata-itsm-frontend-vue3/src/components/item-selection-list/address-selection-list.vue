<template>
  <FlotoCrudContainer
    as-table
    :fetch-fn="getAddress"
    :delete-fn="deleteFn"
    :create-fn="createFn"
    :update-fn="updateFn"
    :columns="tableColumns"
    :selectable="selectable"
    :max-allowed-selection="1"
    v-bind="$attrs"
    @selection-change="$emit('selection-change', $event)"
  >
    <template #add-controls="{ create, refreshList }">
      <slot name="control"></slot>
    </template>
    <template #form>
      <span></span>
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
        <span v-if="item.streetLine">
          {{ item.streetLine }}
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template #city="{ item }">
      <td class="text-ellipsis">
        <span v-if="item.city">
          {{ item.city }}
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template #state="{ item }">
      <td class="text-ellipsis">
        <span v-if="item.state">
          {{ item.state }}
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template #country="{ item }">
      <td class="text-ellipsis">
        <span v-if="item.country">
          {{ item.country }}
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template #actions="{ item, remove }"> </template>
    <template #default="slotData">
      <slot v-bind="slotData"></slot>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { computed, ref, getCurrentInstance } from 'vue'
import { getAddressApi } from '@/modules/purchase-management/api/address-api.js'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'AddressSelectionList' })

const props = defineProps({
  selectable: { type: Boolean, default: false },
  parentModule: { type: String, default: undefined },
  createFn: { type: Function, default: undefined },
  updateFn: { type: Function, default: undefined },
  deleteFn: { type: Function, default: undefined },
})

const emit = defineEmits(['selection-change'])

const { t, tc } = useI18n()

const searchTerm = ref('')

const tableColumns = computed(() => {
  return [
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
  ]
})

const getAddress = (limit, offset, sort) => {
  return getAddressApi({}, limit, offset, sort)
}
</script>
