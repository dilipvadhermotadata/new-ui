<template>
  <AdminPage :remove-scroll="true" class="h-full">
    <FlotoCrudContainer
      ref="crudContainerRef"
      as-table
      prepend-new-item
      :fetch-fn="fetchAccessScopes"
      :delete-fn="deleteAccessScope"
      :columns="tableColumns"
    >
      <template #add-controls="{ refreshList }">
        <MRow :gutter="0" class="mb-2 mx-2 !flex !items-stretch">
          <div class="flex items-stretch">
            <MInput
              v-model="searchTerm"
              class="search-box"
              :placeholder="t('search')"
              @enterKey="refreshList"
            >
              <template #prefix>
                <MIcon name="search" />
              </template>
            </MInput>
            <FlotoDropdownPicker
              :options="filterOptions"
              :model-value="filterType"
              class="mx-2"
              @update:model-value="handleFilterChange($event, refreshList)"
            >
              <template #trigger>
                <MButton
                  id="all-btn"
                  variant="neutral-lighter"
                  :shadow="false"
                  class="pr-1 !flex !h-full"
                >
                  <div class="px-1">
                    {{ filterType ? t(filterType) : t('all') }}
                  </div>
                  <MIcon name="filter" size="lg" class="px-1" />
                </MButton>
              </template>
            </FlotoDropdownPicker>
          </div>
          <div class="ml-auto">
            <FlotoLink
              id="add-access-scope-btn"
              :to="getModuleRoute('access-scope', 'create')"
              as-button
              class="!h-full"
            >
              {{ t('add_access_scope') }}
            </FlotoLink>
          </div>
        </MRow>
      </template>
      <template #name="{ item }">
        <td class="text-ellipsis">
          <FlotoLink :to="editRoute(item)">{{ item.name }}</FlotoLink>
        </td>
      </template>
      <template #description="{ item }">
        <td class="text-ellipsis">{{ item.description || '---' }}</td>
      </template>
      <template #modulesCovered="{ item }">
        <td class="text-ellipsis" :title="coveredModuleNames(item)">
          {{ coveredModuleNames(item) || '---' }}
        </td>
      </template>
      <template #heldBy="{ item }">
        <td class="text-ellipsis">{{ heldByText(item) }}</td>
      </template>
      <template #defaultScope="{ item }">
        <td>
          <!-- Same as Roles: the default is moved, never switched off, so its switch is locked
               and the server clears the previous default. -->
          <MTooltip :disabled="item.defaultScope">
            <template #trigger>
              <MSwitch
                :checked="item.defaultScope"
                :disabled="item.defaultScope"
                size="small"
                @change="setDefault(item)"
              />
            </template>
            {{ t('set_as_default') }}
          </MTooltip>
        </td>
      </template>
      <template #enabled="{ item }">
        <td>
          <MSwitch :checked="item.enabled" size="small" @change="toggleEnabled(item, $event)" />
        </td>
      </template>
      <template #createdTime="{ item }">
        <td class="text-ellipsis">{{ item.createdTime ? datetime(item.createdTime) : '---' }}</td>
      </template>
      <template #actions="{ item, remove }">
        <td>
          <div class="flex items-center">
            <FlotoLink
              :to="
                getModuleRoute('access-scope', 'create', {
                  state: { cloningId: item.id },
                })
              "
            >
              <MTooltip>
                <template #trigger>
                  <MButton variant="transparent" class="small-icon-button cursor-pointer">
                    <MIcon name="copy" size="lg" />
                  </MButton>
                </template>
                {{ t('duplicate') }}
              </MTooltip>
            </FlotoLink>
            <FlotoLink :to="editRoute(item)">
              <MTooltip>
                <template #trigger>
                  <MButton variant="transparent" class="small-icon-button cursor-pointer">
                    <MIcon name="pencil" size="lg" />
                  </MButton>
                </template>
                {{ t('edit') }}
              </MTooltip>
            </FlotoLink>
            <FlotoDeleteBtn
              v-if="item.canDelete"
              only-icon
              size="lg"
              :message="
                t('confirm_delete_access_scope', {
                  technicians: item.technicianCount,
                  groups: item.groupCount,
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
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import datetime from '@/filters/datetime'
import {
  getAccessScopesApi,
  setAccessScopeEnabledApi,
  setAccessScopeDefaultApi,
  deleteAccessScopeApi,
} from '../access-scope-api.js'

defineOptions({ name: 'AccessScopeList' })

const { t, tc } = useI18n()
const { getModuleRoute } = useModules()

const filterOptions = [
  { text: tc('all'), key: 'all' },
  { text: tc('enabled'), key: 'enabled' },
  { text: tc('disabled'), key: 'disabled' },
]

const tableColumns = [
  { name: tc('name'), key: 'name', minWidth: '260px' },
  { name: tc('description'), key: 'description' },
  { name: t('modules_covered'), key: 'modulesCovered', minWidth: '220px' },
  { name: t('held_by'), key: 'heldBy' },
  { name: t('default'), key: 'defaultScope', width: '100px' },
  { name: tc('enabled'), key: 'enabled', width: '100px' },
  { name: tc('created_date'), key: 'createdTime', width: '190px' },
  { name: tc('action', 2), key: 'actions', width: '120px' },
]

const searchTerm = ref('')
const filterType = ref(undefined)
const crudContainerRef = ref(null)

// Enter searches; clearing the box brings the whole list back without it.
watch(searchTerm, (term) => {
  if (!term) refresh()
})

const editRoute = (item) => getModuleRoute('access-scope', 'edit', { params: { id: item.id } })

// Module names arrive as keys (request, asset_hardware…); show what the tenant calls them.
const coveredModuleNames = (item) => item.coveredModules.map((module) => tc(module)).join(', ')

// Only the halves that hold something: "0 Technician Group" is noise on a scope given
// to technicians directly, and the column is read at a glance.
const heldByText = (item) => {
  const parts = []
  if (item.technicianCount) parts.push(tc('technician_count', item.technicianCount))
  if (item.groupCount) parts.push(tc('technician_group_count', item.groupCount))
  return parts.join(', ') || '---'
}

function fetchAccessScopes(limit, offset) {
  return getAccessScopesApi(
    { name: searchTerm.value || undefined, filterType: filterType.value },
    limit,
    offset
  )
}

function deleteAccessScope(item) {
  return deleteAccessScopeApi(item.id)
}

function handleFilterChange(key, refreshList) {
  filterType.value = key === 'all' ? undefined : key
  refreshList()
}

// The server refuses to disable a scope that technicians or groups still hold.
function toggleEnabled(item, enabled) {
  setAccessScopeEnabledApi(item.id, enabled).then(refresh)
}

function setDefault(item) {
  setAccessScopeDefaultApi(item.id, true).then(refresh)
}

function refresh() {
  crudContainerRef.value.refresh()
}
</script>
