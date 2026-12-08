<template>
  <div class="flex flex-col flex-1 px-4 pb-4 min-h-0">
    <!-- The button strip the relation tab uses, rather than a second tab row: the page
         already carries one above this, and two rows read as duplicates. -->
    <CustomTabs v-model="currentTab" :tabs="tabs" class="assign-tabs flex flex-col flex-1 min-h-0">
      <div v-if="currentTab === TECHNICIAN_TAB" class="flex flex-col h-full">
        <AccessScopeAddHolder
          :label="t('add_technician')"
          :exclude-ids="technicianIds"
          :disabled-reason="addDisabledReason"
          @submit="addTechnicians"
        />
        <!-- No gutter of its own: this form pads already, and the list should start where
             the Add link above it does. -->
        <UserList
          ref="technicianListRef"
          :use-padding="false"
          searchable
          selectable
          type="technician"
          has-actions
          :fetch-fn="fetchTechnicians"
          :delete-fn="removeTechnician"
          :hidden-columns="HIDDEN_TECHNICIAN_COLUMNS"
          :extra-columns="technicianColumns"
        >
          <template #bulk-actions="slotData">
            <AccessScopeBulkActions
              v-bind="slotData"
              item-type="technician"
              :remove-items="removeTechnicians"
            />
          </template>
          <template v-for="column in technicianColumns" :key="column.key" #[column.key]="{ item }">
            <td>
              <SelectedItemPills
                v-if="namesOf(item[column.key], namesByColumn[column.key]).length"
                :value="namesOf(item[column.key], namesByColumn[column.key])"
              />
              <span v-else>---</span>
            </td>
          </template>
        </UserList>
      </div>

      <div v-else class="flex flex-col h-full">
        <AccessScopeAddHolder
          :label="t('add_technician_group')"
          group
          :disabled-reason="addDisabledReason"
          @submit="addTechnicianGroups"
        />
        <UserGroupList
          ref="groupListRef"
          :use-padding="false"
          selectable
          type="technician"
          has-actions
          show-users
          :fetch-fn="fetchTechnicianGroups"
          :delete-fn="removeTechnicianGroup"
        >
          <template #bulk-actions="slotData">
            <AccessScopeBulkActions
              v-bind="slotData"
              item-type="technician_group"
              :remove-items="removeTechnicianGroups"
            />
          </template>
        </UserGroupList>
        <small class="block text-neutral-light mt-2">{{ t('group_scope_hint') }}</small>
      </div>
    </CustomTabs>
  </div>
</template>

<script setup>
import { ref, shallowRef, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { buildRelationalQualificationStructure } from '@/data/qualification'
import { getUsersSeatchByQualApi } from '@/modules/users/users-api'
import { getGroupsApi } from '@/modules/user-groups/user-groups-api'
import { getRolesApi } from '@/modules/roles/roles-api'
import { useAccessScopeMethods } from '@/state/access-scope/helpers'
import UserList from '@/components/item-selection-list/user-list.vue'
import UserGroupList from '@/components/item-selection-list/user-group-list.vue'
import CustomTabs from '@/components/custom-tabs/custom-tabs.vue'
import SelectedItemPills from '@/components/tree-picker/selected-item-pills.vue'
import AccessScopeAddHolder from './access-scope-add-holder.vue'
import AccessScopeBulkActions from './access-scope-bulk-actions.vue'

defineOptions({ name: 'AccessScopeAssignForm' })

const TECHNICIAN_TAB = 'technicians'
const GROUP_TAB = 'groups'
const HIDDEN_TECHNICIAN_COLUMNS = ['department', 'contactNo', 'location']

// { technicianIds, technicianGroupIds }, owned by the page: it saves them with the scope, and
// this tab unmounts when the user switches away.
const holders = defineModel({ type: Object, required: true })

const props = defineProps({
  // A disabled scope cannot be given out; its holders can still be removed.
  scopeDisabled: { type: Boolean, default: false },
})

const { t, tc } = useI18n()

const addDisabledReason = computed(() =>
  props.scopeDisabled ? t('access_scope_disabled_assign_hint') : ''
)

const currentTab = ref(TECHNICIAN_TAB)
const technicianListRef = ref(null)
const groupListRef = ref(null)
const technicianIds = computed(() => holders.value.technicianIds)
const technicianGroupIds = computed(() => holders.value.technicianGroupIds)

const tabs = [
  { key: TECHNICIAN_TAB, label: tc('technician', 2) },
  { key: GROUP_TAB, label: tc('technician_group', 2) },
]

// id -> name, so the rows don't each fetch. Labels match the Users list columns.
// ponytail: roles load once, capped at 1000; an id past that shows no pill.
const roleNames = shallowRef(new Map())
const scopeNames = shallowRef(new Map())
const toNameMap = ({ items }) => new Map((items || []).map((i) => [i.id, i.name]))
getRolesApi(null, 1000, 0, { fullobject: false }).then((page) => {
  roleNames.value = toNameMap(page)
})

const { resolveAccessScopesNow } = useAccessScopeMethods()
// Scope names come per page, for the ids its rows hold and not yet named, so no cap applies.
// Disabled scopes too, as the technician still holds them.
function loadScopeNames(page) {
  const ids = [...new Set((page?.items || []).flatMap((row) => row.accessScopes || []))].filter(
    (id) => !scopeNames.value.has(id)
  )
  if (ids.length) {
    resolveAccessScopesNow(ids).then((found) => {
      scopeNames.value = new Map([...scopeNames.value, ...toNameMap({ items: found })])
    })
  }
  return page
}

const technicianColumns = [
  { name: tc('access_scope'), key: 'accessScopes' },
  { name: tc('role', 2), key: 'roles' },
]
const namesByColumn = computed(() => ({ accessScopes: scopeNames.value, roles: roleNames.value }))

const namesOf = (ids, names) => (ids || []).map((id) => names.get(id)).filter(Boolean)

watch(technicianIds, () => technicianListRef.value?.refresh())
watch(technicianGroupIds, () => groupListRef.value?.refresh())

const emptyPage = () => Promise.resolve({ items: [], total: 0 })

// Nothing is saved here: the page sends the holders with the scope. Resolved promises because
// the lists and the bulk Remove wait on the result.
function setHolders(patch) {
  holders.value = { ...holders.value, ...patch }
  return Promise.resolve()
}

function addTechnicians(ids) {
  setHolders({ technicianIds: [...new Set([...technicianIds.value, ...ids])] })
}

function addTechnicianGroups(ids) {
  setHolders({ technicianGroupIds: [...new Set([...technicianGroupIds.value, ...ids])] })
}

function removeTechnicians(ids) {
  return setHolders({ technicianIds: technicianIds.value.filter((i) => !ids.includes(i)) })
}

function removeTechnicianGroups(ids) {
  return setHolders({
    technicianGroupIds: technicianGroupIds.value.filter((i) => !ids.includes(i)),
  })
}

const removeTechnician = (type, id) => removeTechnicians([id])
const removeTechnicianGroup = (type, id) => removeTechnicianGroups([id])

// An `in []` qualification would match every row, so an empty holder list short-circuits.
// The user-management search, because the lean /technician/search/byqual drops roles and
// accessScopes (TFS-43206).
function fetchTechnicians(type, searchCriterias, limit, offset) {
  if (!technicianIds.value.length) return emptyPage()
  const criterias = { ...searchCriterias, quals: [...(searchCriterias?.quals || [])] }
  criterias.quals.push(
    buildRelationalQualificationStructure('user.id', 'in', technicianIds.value, 'long')
  )
  return getUsersSeatchByQualApi(type, {}, criterias, limit, offset).then(loadScopeNames)
}

function fetchTechnicianGroups(type, limit, offset) {
  if (!technicianGroupIds.value.length) return emptyPage()
  return getGroupsApi(
    type,
    {
      quals: [
        buildRelationalQualificationStructure('id', 'in', technicianGroupIds.value, 'long', 'db'),
      ],
    },
    limit,
    offset
  )
}
</script>

<style lang="less" scoped>
.assign-tabs :deep(.tab-header .tab-label) {
  max-width: 200px;
}
</style>
