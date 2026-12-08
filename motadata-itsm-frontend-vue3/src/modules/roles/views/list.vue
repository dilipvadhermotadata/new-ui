<template>
  <AdminPage :remove-scroll="true">
    <template v-slot:title>
      {{
        isModuleRoles
          ? `${t('module_roles', { module: tc(route.query.moduleName) })} `
          : `${tc('role', 2)}`
      }}
    </template>
    <FlotoCrudContainer
      ref="crudContainer"
      as-table
      :fetch-fn="getRoles"
      :delete-fn="deleteRole"
      :update-fn="updateRole"
      :columns="tableColumns"
    >
      <template v-slot:add-controls="{ refreshList }">
        <MRow :gutter="0" class="!px-2 !flex !items-stretch mb-2">
          <MCol :size="6" class="!flex !items-stretch">
            <MInput
              v-model="searchTerm"
              class="search-box !mx-1"
              :placeholder="t('search')"
              @enterKey="refreshList"
            >
              <template v-slot:prefix>
                <MIcon name="search" />
              </template>
            </MInput>
            <FlotoDropdownPicker
              v-model="oobType"
              :options="roleFilterOptions"
              class="!h-full"
              @update:model-value="refreshList"
            >
              <template #trigger="{ toggle }">
                <MButton
                  id="role-type-filter-btn"
                  variant="neutral-lighter"
                  class="mx-1 p-1 !flex items-center !h-full"
                  :shadow="false"
                  @click="toggle"
                >
                  <span>{{ selectedFilter && selectedFilter.text }}</span>
                  <MIcon class="ml-1" name="filter" size="lg" />
                </MButton>
              </template>
            </FlotoDropdownPicker>
          </MCol>
          <MCol :size="6" class="m-align-button !h-auto">
            <FlotoLink
              class="!h-full"
              as-button
              :to="
                getModuleRoute(
                  'roles',
                  'create',
                  isModuleRoles
                    ? {
                        query: {
                          moduleName: route.query.moduleName,
                        },
                      }
                    : {}
                )
              "
            >
              {{ t('create_role') }}
            </FlotoLink>
          </MCol>
        </MRow>
      </template>
      <template v-slot:name="{ item }">
        <td class="resource-link">
          <FlotoLink
            :to="
              getModuleRoute('roles', 'edit', {
                params: { id: item.id },
                ...(isModuleRoles
                  ? {
                      query: {
                        moduleName: route.query.moduleName,
                      },
                    }
                  : {}),
              })
            "
          >
            {{ item.name }}
          </FlotoLink>
        </td>
      </template>
      <template v-slot:users="{ item }">
        <td>
          <span v-if="!item.userCount">
            {{ t(isModuleRoles ? 'no_user_assigned' : 'no_technician_assigned') }}
          </span>
          <span v-else>{{ item.userCount }}</span>
        </td>
      </template>
      <template v-slot:actions="{ item, remove, update }">
        <td>
          <span class="flex items-center">
            <FlotoLink
              :to="
                getModuleRoute('roles', 'edit', {
                  params: { id: item.id },
                  query: { moduleName: route.query.moduleName },
                })
              "
            >
              <MTooltip>
                <template v-slot:trigger>
                  <MButton
                    variant="transparent"
                    :shadow="false"
                    class="small-icon-button cursor-pointer"
                  >
                    <MIcon name="pencil" size="lg" />
                  </MButton>
                </template>
                {{ t('edit') }}
              </MTooltip>
            </FlotoLink>
            <MTooltip>
              <template v-slot:trigger>
                <MButton
                  id="duplicate-role-btn"
                  variant="transparent"
                  :shadow="false"
                  class="small-icon-button cursor-pointer mr-1"
                  @click="duplicateRole(item)"
                >
                  <MIcon name="copy" size="lg" />
                </MButton>
              </template>
              {{ t('duplicate') }}
            </MTooltip>
            <MTooltip v-if="!isModuleRoles">
              <template v-slot:trigger>
                <MSwitch
                  id="is-default"
                  :disabled="item.isDefault"
                  :checked="item.isDefault"
                  class="mx-1"
                  size="small"
                  @change="update({ ...item, isDefault: $event })"
                />
              </template>
              {{ t('set_as_default') }}
            </MTooltip>
            <FlotoDeleteBtn
              only-icon
              size="lg"
              :class="{ invisible: !item.canDelete || item.userCount > 0 }"
              :message="t('confirm_delete_item', { item: tc('role') })"
              @confirm="remove"
            />
          </span>
        </td>
      </template>
    </FlotoCrudContainer>
  </AdminPage>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import CloneDeep from 'lodash/cloneDeep'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { useModules } from '@/composables/useModules'
import { getRolesApi, deleteRoleApi, updateRoleApi } from '../roles-api'

defineOptions({ name: 'RoleList' })

const { t, tc } = useI18n()
const route = useRoute()
const router = useRouter()
const { getModuleRoute } = useModules()

// Duplicate: open the Create form prefilled from this row. The list payload
// already carries each role's permissions (transformRoleForList), so we hand the
// whole row through router history state instead of refetching it. cloneDeep
// yields a plain (non-reactive) object so history state stays structured-cloneable.
function duplicateRole(item) {
  router.push(
    getModuleRoute('roles', 'create', {
      ...(route.query.moduleName ? { query: { moduleName: route.query.moduleName } } : {}),
      state: { cloningRole: CloneDeep(item) },
    })
  )
}

const searchTerm = ref('')
const oobType = ref('all')
const crudContainer = ref(null)

const roleFilterOptions = computed(() => [
  { text: tc('all_roles'), key: 'all' },
  { text: tc('predefined_roles'), key: 'is_not_null' },
  { text: tc('custom_roles'), key: 'is_null' },
])

const selectedFilter = computed(() => roleFilterOptions.value.find((c) => c.key === oobType.value))

const isModuleRoles = computed(() => {
  return (
    route.query &&
    route.query.moduleName &&
    [constants.PROJECT].indexOf(route.query.moduleName) >= 0
  )
})

const tableColumns = computed(() => {
  return [
    { name: `${t('name')}`, key: 'name', width: '200px' },
    { name: `${t('description')}`, key: 'description', width: '300px' },
    {
      name: t('value_count', {
        value: tc(isModuleRoles.value ? 'user' : 'technician'),
      }),
      key: 'users',
      width: '400px',
    },
    {
      name: `${tc('action', 2)}`,
      key: 'actions',
      width: '120px',
    },
  ]
})

function getRoles(limit, offset) {
  return getRolesApi(
    route.query && route.query.moduleName ? route.query.moduleName : null,
    limit,
    offset,
    {},
    {
      name: searchTerm.value,
      oobType: oobType.value !== 'all' ? oobType.value : undefined,
    }
  )
}

function deleteRole({ id }) {
  return deleteRoleApi(id).then(() => {
    refresh()
  })
}

function updateRole(item) {
  return updateRoleApi(item).then((item) => {
    refresh()
    return item
  })
}

function refresh() {
  crudContainer.value.refresh()
}
</script>
