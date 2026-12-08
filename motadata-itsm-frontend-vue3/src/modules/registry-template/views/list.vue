<template>
  <AdminPage remove-scroll>
    <FlotoCrudContainer
      as-table
      prepend-new-item
      :fetch-fn="getRegistryTemplate"
      :delete-fn="deleteRegistryTemplate"
      :columns="tableColumns"
      class="h-full"
    >
      <template v-slot:add-controls="{ create, refreshList }">
        <MRow class="mb-4 px-4" :gutter="0">
          <MCol :size="6">
            <MInput
              id="search-box"
              v-model="searchTerm"
              class="search-box"
              :placeholder="tc('search')"
              @change="refreshList"
            >
              <template v-slot:prefix>
                <MIcon name="search" />
              </template>
            </MInput>
          </MCol>
          <MCol :size="6" class="m-align-button">
            <FlotoLink
              id="add-registry-template-btn"
              as-button
              :to="getModuleRoute('registry-template', 'create')"
            >
              {{ tc('add_registry_template') }}
            </FlotoLink>
          </MCol>
        </MRow>
      </template>
      <template v-slot:form> <span /> </template>
      <template v-slot:name="{ item }">
        <td class="resource-link">
          <FlotoLink :to="getModuleRoute('registry-template', 'edit', { params: { id: item.id } })">
            {{ item.name }}
          </FlotoLink>
        </td>
      </template>
      <template v-slot:actions="{ item, remove }">
        <td class="text-ellipsis">
          <div class="flex flex-1">
            <FlotoLink
              :to="getModuleRoute('registry-template', 'edit', { params: { id: item.id } })"
            >
              <MTooltip>
                <template v-slot:trigger>
                  <MButton variant="transparent" :shadow="false" class="small-icon-button">
                    <MIcon name="pencil" size="lg" />
                  </MButton>
                </template>
                {{ t('edit') }}
              </MTooltip>
            </FlotoLink>
            <FlotoDeleteBtn
              only-icon
              size="lg"
              :class="{ invisible: !item.canDelete }"
              :message="t('confirm_delete_item', { item: tc('registry_template') })"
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
import { useModules } from '@/composables/useModules'
import { registryTemplateSearchByApi, deleteRegistryTemplateApi } from '../registry-template-api'

defineOptions({ name: 'RegistryTemplateList' })

const { t, tc } = useI18n()
const { getModuleRoute } = useModules()

const searchTerm = ref('')

const tableColumns = [
  { name: t('name'), key: 'name' },
  {
    name: t('description'),
    key: 'description',
  },
  {
    name: tc('action', 2),
    key: 'actions',
    width: '120px',
  },
]

function getRegistryTemplate(limit, offset) {
  return registryTemplateSearchByApi({ name: searchTerm.value }, limit, offset)
}

function deleteRegistryTemplate({ id }) {
  return deleteRegistryTemplateApi(id)
}
</script>
