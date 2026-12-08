<template>
  <FlotoCrudContainer
    as-table
    :columns="columns"
    :fetch-fn="getProviders"
    :create-fn="createProvider"
    :update-fn="updateProvider"
    :delete-fn="deleteProvider"
    :show-no-data="false"
    :immediate="true"
    default-sort="name"
    class="!h-full resource-list-table-layout"
  >
    <template #add-controls="{ create, refreshList }">
      <div class="py-2 flex items-center justify-between gap-2 overflow-visible">
        <div class="flex-1">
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
        </div>
        <div class="flex items-center gap-2">
          <MButton
            variant="neutral-lighter"
            shape="circle"
            :shadow="false"
            :aria-label="t('help')"
            @click="openHelp"
          >
            <MTooltip>
              <template #trigger>
                <MIcon name="info-circle" size="md" />
              </template>
              {{ t('help') }}
            </MTooltip>
          </MButton>
          <MButton
            variant="neutral-lighter"
            shape="circle"
            :shadow="false"
            :aria-label="t('refresh')"
            @click="refreshList"
          >
            <MTooltip>
              <template #trigger>
                <MIcon name="sync" size="md" @click="refreshList" />
              </template>
              {{ t('refresh') }}
            </MTooltip>
          </MButton>
          <MButton variant="primary" @click="create">
            {{ t('add_provider') }}
          </MButton>
        </div>
      </div>
    </template>

    <template #list-items="listSlotData">
      <div class="w-full flex flex-col flex-1">
        <MRow class="min-h-0 flex-no-wrap flex-1" :gutter="0">
          <MCol v-bind="{ size: 0 }" class="flex flex-col overflow-hidden">
            <FlotoFixedView :no-height="listSlotData.items.length !== 0">
              <FlotoScrollView class="h-full">
                <div
                  class="flex flex-col min-w-0"
                  :class="{
                    'flex-1 h-full': listSlotData.items.length === 0,
                  }"
                >
                  <ListTable
                    v-if="listSlotData.items.length >= 0"
                    :key="`${columns.length}`"
                    :shrink-table="false"
                    :selectable="false"
                    :resource-name="t('digital_signature_provider')"
                    :columns="columns"
                    view="list"
                    show-no-data
                    v-bind="listSlotData"
                    @update="listSlotData.update"
                    @item-click="listSlotData.activateItem"
                  >
                    <template #row="rowSlotData">
                      <ProviderListTableRow v-bind="rowSlotData" :show-clone="false" />
                    </template>
                  </ListTable>
                </div>
              </FlotoScrollView>
            </FlotoFixedView>
          </MCol>
        </MRow>
      </div>
    </template>

    <template #form="{ editingItem, submit, cancel }">
      <DigitalSignatureProviderDrawer
        :open="!!editingItem"
        :edit-item="editingItem"
        :loading="providerSaving"
        @close="cancel"
        @save="(data) => handleProviderSave(data, submit)"
      />
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref } from 'vue'
import emitter from '@utils/emitter'
import { useI18n } from '@/composables/useI18n'
import { buildFlatQualificationStructure, buildNameFilterQuery } from '@/data/qualification'
import ListTable from '@/components/table/list-table.vue'
import ProviderListTableRow from '../components/provider-list-table-row.vue'
import DigitalSignatureProviderDrawer from '../components/digital-signature-provider-drawer.vue'
import {
  searchProvidersApi,
  saveProviderApi,
  updateProviderApi,
  deleteProviderApi,
} from '../digital-signature-api'

const emit = defineEmits(['open-help'])

const openHelp = () => {
  emit('open-help')
  emitter.emit('digital-signature:help:open')
}

const { t } = useI18n()
const searchTerm = ref('')
const providerSaving = ref(false)

const handleProviderSave = async (data, submit) => {
  providerSaving.value = true
  try {
    await submit(data)
  } finally {
    providerSaving.value = false
  }
}

const columns = ref([
  { key: 'name', name: t('name'), sortable: true, width: 200, resizable: true },
  {
    key: 'description',
    name: t('description'),
    sortable: false,
    width: 300,
    resizable: true,
  },
  {
    key: 'provider',
    name: t('provider'),
    sortable: true,
    width: 150,
    resizable: true,
  },
  {
    key: 'enabled',
    name: t('enabled'),
    sortable: true,
    width: 100,
    resizable: true,
  },
  {
    key: 'action',
    name: t('action'),
    sortable: false,
    width: 100,
    align: 'left',
  },
])

const getProviders = (limit, offset, sortedColumn) => {
  const trimmedSearch = searchTerm.value.trim()
  const qualifications = buildFlatQualificationStructure(
    trimmedSearch ? [buildNameFilterQuery(trimmedSearch)] : []
  )
  return searchProvidersApi(qualifications, limit, offset, sortedColumn)
}

const createProvider = (data) => {
  return saveProviderApi(data)
}

const updateProvider = (data) => {
  return updateProviderApi(data)
}

const deleteProvider = (item) => {
  return deleteProviderApi(item.id)
}
</script>

<style scoped>
.resource-list-table-layout {
  height: 100%;
}
</style>
