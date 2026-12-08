<template>
  <tr
    :key="item.id"
    :data-index="index"
    :class="{
      'active-item': selectedItemIds.indexOf(item.id) >= 0 || (activeItem || {}).id === item.id,
    }"
    @click="onRowClick(item)"
  >
    <td v-if="selectable" class="checkbox" style="z-index: 0">
      <MCheckbox
        :checked="selectedItemIds.indexOf(item.id) >= 0"
        @click.stop="(e) => e"
        @change="toggleSelectItem(item)"
      />
    </td>
    <td
      v-for="(column, columnIndex) in columns"
      :key="column.key"
      class="text-ellipsis"
      :class="column.class"
      :align="column.align"
      :style="columnWidths[columnIndex] ? { width: `${columnWidths[columnIndex]}px` } : {}"
    >
      <template v-if="column.key === 'name'">
        <FlotoLink
          v-if="!item.archived && item.anonymizeStatus !== 'completed'"
          :to="
            getModuleRoute('users', 'edit', {
              params: {
                id: item.id,
                userType: moduleName,
              },
            })
          "
        >
          <FlotoUserAvatar
            size="small"
            style="min-width: 24px"
            class="mx-1"
            :avatar="item.avatar"
          />
          <span v-if="moduleName === 'technician'" class="text-ellipsis">
            <TechnicianAvailabilityStatus
              :key="item.id"
              :user-id="item.id"
              :user-name="item.name"
              :logged-in-technicians="loggedInTechnicians"
            />
          </span>
          <span v-else class="text-ellipsis mx-1">
            {{ item.name }}
          </span>
        </FlotoLink>
        <template v-else>
          <FlotoUserAvatar
            size="small"
            style="min-width: 24px"
            class="mr-2"
            :avatar="item.avatar"
          />
          <span class="text-ellipsis mx-1">{{ item.name }}</span>
        </template>
      </template>
      <template v-else-if="column.key === 'email'">
        {{ item.email || '---' }}
      </template>
      <template v-else-if="column.key === 'userLogOnName'">
        {{ item.userLogOnName || '---' }}
      </template>
      <template v-else-if="column.key === 'departmentId'">
        <FlotoDepartmentPicker
          :model-value="item.department"
          placeholder="---"
          disabled
          text-only
        />
      </template>
      <template v-else-if="column.key === 'companyId'">
        {{ companyName }}
      </template>
      <template v-else-if="column.key === 'contactNo'">
        <span class="ltr-value">{{ item.contactNo || '---' }}</span>
      </template>
      <template v-else-if="column.key === 'altContactNo1'">
        <span class="ltr-value">{{ item.altContactNo1 || '---' }}</span>
      </template>
      <template v-else-if="column.key === 'altContactNo2'">
        <span class="ltr-value">{{ item.altContactNo2 || '---' }}</span>
      </template>
      <template v-else-if="column.key === 'blockedReason'">
        {{ item.blockedReason || '---' }}
      </template>
      <template v-else-if="column.key === 'timezone'">
        <FlotoTimeZonePicker :model-value="item.timezone" text-only disabled />
      </template>
      <template v-else-if="column.key === 'managerId'">
        {{ managerName }}
      </template>
      <template v-else-if="column.key === 'roles'">
        <SelectedItemPills
          v-if="(rolesNames || []).length"
          :value="rolesNames"
          :use-popover="false"
          :closable="false"
        />
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'usertechgroup'">
        <FlotoTechnicianGroupPicker
          v-if="moduleName === 'technician'"
          as-tag
          :model-value="item.groups"
          multiple
          disabled
          placeholder="---"
        />
        <FlotoRequesterGroupPicker
          v-if="moduleName === 'requester'"
          :model-value="item.requesterGroupId"
          multiple
          disabled
          as-tag
          placeholder="---"
        />
      </template>
      <template v-else-if="column.key === 'accessScopes'">
        <AccessScopePicker
          v-if="moduleName === 'technician'"
          as-tag
          :model-value="item.accessScopes"
          :group-access-scopes="item.groupAccessScopes"
          multiple
          disabled
          placeholder="---"
          :options="customScopeOptions"
        />
      </template>
      <template v-else-if="column.key === 'usersupportLevel'">
        <FlotoSupportLevelPicker
          :model-value="item.supportLevel"
          placeholder="---"
          disabled
          multiple
          as-tag
        />
      </template>
      <template v-else-if="column.key === 'allowToLogin'">
        {{ item.allowToLogin ? tc('yes') : tc('no') }}
      </template>
      <template v-else-if="column.key === 'doNotDisturb'">
        {{ item.doNotDisturb ? tc('yes') : tc('no') }}
      </template>
      <template v-else-if="column.key === 'vip'">
        {{ item.vip ? tc('yes') : tc('no') }}
      </template>
      <template v-else-if="column.key === 'locationId'">
        {{ locatinaName }}
      </template>
      <template v-else-if="column.key === 'activationStartTime'">
        <span v-if="item.activationStartTime">
          {{ datetime(item.activationStartTime, undefined, false) }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'blocked'">
        {{ item.blocked ? tc('blocked') : tc('unblocked') }}
      </template>
      <template v-else-if="/^\d+$/.test(column.key)">
        <ListTableCustomFieldValue :module-name="moduleName" :column="column" :item="item" />
      </template>
      <template v-else-if="column.key === 'allowDelegateApprovalTeam'">
        {{ item.allowDelegateApprovalTeam ? tc('yes') : tc('no') }}
      </template>
      <template v-else-if="column.key === 'allowDelegateApproval'">
        {{ item.allowDelegateApproval ? tc('yes') : tc('no') }}
      </template>
      <template v-else-if="column.key === 'allowWorkDelegationForSelf'">
        {{ item.allowWorkDelegationForSelf ? tc('yes') : tc('no') }}
      </template>
      <template v-else-if="column.key === 'allowWorkDelegationForTeam'">
        {{ item.allowWorkDelegationForTeam ? tc('yes') : tc('no') }}
      </template>
      <template v-else-if="column.key === 'licenseType'">
        {{ tc(item.licenseType) || '---' }}
      </template>
      <template v-else-if="column.key === 'ssoConfigId'">
        <span v-if="item.ssoConfigId" class="text-ellipsis">
          <SsoConfigPicker :model-value="item.ssoConfigId" disabled text-only />
        </span>
        <span v-else>---</span>
      </template>
      <template v-else> Column Slot Missing! </template>
    </td>
    <slot name="status" :item="item" />
    <slot name="actions" :item="item" />
  </tr>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import datetime from '@/filters/datetime'
import TechnicianAvailabilityStatus from '@components/technician-availability-status.vue'
import ListTableCustomFieldValue from '@components/table/list-table-custom-field-value.vue'
import SsoConfigPicker from '@components/data-picker/sso-config-picker.vue'
import SelectedItemPills from '@components/tree-picker/selected-item-pills.vue'
import AccessScopePicker from '@components/data-picker/access-scope-picker.vue'

defineOptions({ name: 'TableListRow', inheritAttrs: false })

const props = defineProps({
  index: { type: Number, required: true },
  selectable: { type: Boolean, required: true },
  columnWidths: { type: Array, required: true },
  moduleName: { type: String, required: true },
  item: { type: Object, required: true },
  selectedItemIds: { type: Array, required: true },
  activeItem: { type: Object, default: undefined },
  onRowClick: { type: Function, required: true },
  toggleSelectItem: { type: Function, required: true },
  update: { type: Function, required: true },
  view: { type: String, default: 'list' },
  columns: { type: Array, required: true },
  loggedInTechnicians: {
    type: Object,
    default() {
      return {}
    },
  },
  locationList: {
    type: Array,
    default() {
      return []
    },
  },
  managerList: {
    type: Array,
    default() {
      return []
    },
  },
  companyList: {
    type: Array,
    default() {
      return []
    },
  },
  roleList: {
    type: Array,
    default() {
      return []
    },
  },
  customScopeOptions: { type: Array, default: () => [] },
})

const { tc } = useI18n()
const { getModuleRoute } = useModules()

const locatinaName = computed(() => {
  if (props.item.location) {
    const location = props.locationList.find((v) => v.id === props.item.location)
    return location ? location.name : '---'
  }
  return '---'
})

const managerName = computed(() => {
  if (props.item.managerId) {
    const manager = props.managerList.find((v) => v.id === props.item.managerId)
    return manager ? manager.name : '---'
  }
  return '---'
})

const rolesNames = computed(() => {
  const roles = props.moduleName === 'requester' ? props.item.requesterRoles : props.item.roles
  if (roles) {
    const roleNames = []
    roles.forEach((id) => {
      const role = props.roleList.find((r) => r.id === id)
      if (role) {
        roleNames.push(role.name)
      }
    })
    return roleNames
  }
  return '---'
})

const companyName = computed(() => {
  if ((props.item.companyId || []).length) {
    const company = props.companyList.filter((v) => props.item.companyId.indexOf(v.id) >= 0)
    const companyNames = (company || []).map((i) => i.displayName) || []
    return (companyNames || []).length ? companyNames.join(', ') : '---'
  }
  return '---'
})
</script>

<style lang="less" scoped>
// stylelint-disable-next-line
tr {
  padding-left: 0.5rem;
  padding-right: 0.5rem;

  &.active-item {
    background-color: var(--user-selected-list-row);
  }
  // stylelint-disable-next-line
  td {
    // stylelint-disable-next-line
    .subject-title {
      color: var(--primary);
      margin-bottom: 0;
    }
    // stylelint-disable-next-line
    a.icon {
      font-size: var(--text-lg) !important;

      color: var(--neutral-darker);
      margin-left: 0.25rem;
      margin-right: 0.25rem;
      // stylelint-disable-next-line
      &:hover {
        color: var(--primary);
      }
    }
  }
}
</style>
