<template>
  <div class="flex flex-col flex-1 min-h-0 min-w-0 h-full">
    <FlotoCrudContainer
      ref="list"
      class="min-h-0"
      as-table
      :columns="columns"
      :fetch-fn="fetchMyTeam"
      :module-name="moduleName"
      :per-page="25"
      v-bind="$attrs"
      @selection-change="emit('selection-change', $event)"
    >
      <template v-slot:add-controls="{ refreshList }">
        <FlotoPageHeader>
          <template v-slot:title>
            {{ t('my_team') }}
          </template>
        </FlotoPageHeader>
        <MRow>
          <MCol class="mx-2">
            <slot name="search" :refresh-list="refreshList">
              <FlotoSearchBar
                v-if="isFormLoaded"
                :allow-keywords="false"
                :persist-criteria="false"
                :allow-save-search="false"
                :module-name="Constants.USER"
                :exclude-search-params="myTeamExcludeSearchParams"
                @change="applyCriteria($event, refreshList)"
              />
            </slot>
          </MCol>
        </MRow>
      </template>
      <template v-slot:form>
        <span />
      </template>
      <template v-slot:name="{ item }">
        <td class="text-ellipsis">
          <div class="flex items-center">
            <div class="mx-1">
              <FlotoUserAvatar size="small" style="min-width: 20px" :user-id="item.id" />
            </div>
            {{ item.name }}
          </div>
        </td>
      </template>
      <template v-slot:email="{ item }">
        <td class="text-ellipsis">
          {{ item.email || '---' }}
        </td>
      </template>
      <template v-slot:contactNo="{ item }">
        <td class="text-ellipsis">
          <span class="ltr-value">{{ item.contactNo || '---' }}</span>
        </td>
      </template>
      <template v-slot:actions="{ item, edit }">
        <td class="text-ellipsis">
          <div class="flex">
            <DelegateApprovalDrawer :item="item">
              <template v-slot:trigger>
                <MTooltip>
                  <template v-slot:trigger>
                    <MButton variant="transparent" class="small-icon-button">
                      <MIcon id="delegate-approval-icon" name="user-plus" size="lg" />
                    </MButton>
                  </template>
                  {{ t('delegate_approval') }}
                </MTooltip>
              </template>
            </DelegateApprovalDrawer>
            <MTooltip v-if="item.userType === 'technician'">
              <template v-slot:trigger>
                <MButton
                  variant="transparent"
                  class="small-icon-button"
                  @click="() => (markLeaveDrawerInfo = { technicianId: item.id })"
                >
                  <MIcon id="leave-icon" name="calendar" size="lg" />
                </MButton>
              </template>
              {{ t('mark_leave') }}
            </MTooltip>
          </div>
        </td>
      </template>
      <template v-slot="slotData">
        <slot v-bind="slotData"></slot>
      </template>
    </FlotoCrudContainer>
    <MarkLeaveDrawer
      v-if="markLeaveDrawerInfo"
      technician-is-disabled
      :mark-leave-drawer-info="markLeaveDrawerInfo"
      @cancel="markLeaveDrawerInfo = null"
      @refresh="refresh"
    />
  </div>
</template>

<script setup>
// AIDEV-NOTE: Migrated from Vue 2 - 2025-09-25
// Original: /vue2-code/src/modules/my-team/views/list.vue
// Changes: Composition API, Pinia helpers, constants composable, template refs
// Verified: Functionality parity (columns, search, fetch, actions, refresh)

import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import CloneDeep from 'lodash/cloneDeep'
import { useAuthComputed } from '@state/auth/helpers'
import { usePreferenceComputed } from '@state/preference/helpers'
import { useFormStore } from '@state/form/formStore'
import Constants from '@/constants'
import { getTeamUsersApi } from '../my-team-api.js'
import DelegateApprovalDrawer from '../components/delegate-approval-drawer.vue'
import { myTeamExcludeSearchParams as excludeParams } from '@components/search/sources'
import MarkLeaveDrawer from '@modules/calendar/components/mark-leave-drawer.vue'

defineOptions({ name: 'MyTeam' })

const emit = defineEmits(['selection-change'])

const router = useRouter()
const { t } = useI18n()

// Stores
const formStore = useFormStore()
const { user } = useAuthComputed()
const { myAllowedModules } = usePreferenceComputed()

// Refs
const list = ref(null)
const markLeaveDrawerInfo = ref(null)
const searchCriterias = ref({ quals: [] })
const isFormLoaded = ref(false)

// Expose constants in template
const moduleName = Constants.MY_TEAM
const myTeamExcludeSearchParams = excludeParams

// Permissions
const getAllUsers = computed(() => {
  const modules = myAllowedModules?.value || []
  const superAdmin = user?.value?.superAdminRole
  return modules.indexOf('admin.users') >= 0 || !!superAdmin
})

// Columns
const columns = computed(() => [
  { name: t('name'), key: 'name', minWidth: '200px', class: 'resource-link' },
  { name: t('email'), key: 'email', width: '200px', minWidth: '100px' },
  { name: t('contact_no'), key: 'contactNo', width: '200px', minWidth: '100px' },
  { name: t('action'), key: 'actions', width: '200px', minWidth: '100px' },
])

// Lifecycle: guard access and load form data
onMounted(async () => {
  const canAccess =
    user?.value?.superAdminRole ||
    (myAllowedModules?.value || []).indexOf('admin.users') >= 0 ||
    user?.value?.allowDelegateApprovalTeam
  if (!canAccess) {
    router.replace({ name: '404' })
    return
  }

  // Load form data for USER module to enable custom fields in search
  // Following the same pattern as ticket list view
  await formStore.fetch(Constants.USER)
  isFormLoaded.value = true
})

// Handlers
function applyCriteria(criteria, refreshList) {
  searchCriterias.value = criteria
  refreshList()
}

function fetchMyTeam(limit, offset) {
  const criterias = CloneDeep(searchCriterias.value)
  let filters = {}
  if (user?.value) {
    filters.id = user.value.id
  }
  return getTeamUsersApi(getAllUsers.value ? {} : filters, criterias, limit, offset)
}

function refresh() {
  list.value && list.value.refresh && list.value.refresh()
}

// Expose for template usage
// markLeaveDrawerInfo, applyCriteria, fetchMyTeam, columns, moduleName, myTeamExcludeSearchParams, constants, refresh
</script>
