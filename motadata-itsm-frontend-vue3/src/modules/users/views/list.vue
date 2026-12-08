<template>
  <AdminPage :remove-scroll="true">
    <FlotoCrudContainer
      ref="userListRef"
      :fetch-fn="getUsers"
      :delete-fn="deleteUser"
      :update-fn="updateUser"
      :columns="tableColumns"
      :show-no-data="false"
      :immediate="false"
      :page="currentPage"
      class="h-100 resource-list-table-layout"
      @pageChange="bulkUpdateErrors = null"
      @items-received="handleNewItemsReceived"
    >
      <template v-slot:add-controls="{ refreshList, items }">
        <MRow :gutter="0" class="items-center mx-2">
          <MCol :size="6" class="!flex !items-stretch mb-2">
            <FlotoSearchSelector
              :module-name="moduleName"
              allow-pin
              persist-search
              icon-name="list"
              trigger-class="dropdown-button mr-2 py-1.5!"
              @change="refreshList"
            />
            <div id="search-box" class="flex-1">
              <FlotoSearchBar
                ref="searchBar"
                :allow-save-search="true"
                :persist-criteria="true"
                :module-name="moduleName"
                :default-value="currentSelectedSearch.qualifications"
                :exclude-search-params="excludedSearchParams"
                :is-requester="moduleName === 'requester'"
                @change="refreshList"
              />
            </div>
            <FlotoDropdownPicker
              :options="filterOptions"
              :model-value="filterType"
              class="ml-2 mr-2"
              @update:model-value="handleFilterChange($event, refreshList)"
            >
              <template v-slot:trigger>
                <div
                  id="all-btn"
                  ref="buttonRef"
                  tabindex="0"
                  class="pr-1 dropdown-button py-1! !flex items-center"
                  @keydown="handleKeyDown"
                >
                  {{ filterType ? t(filterType) : t('all') }}
                  <MIcon name="filter" size="lg" />
                </div>
              </template>
            </FlotoDropdownPicker>
          </MCol>
          <MCol class="!flex justify-end !h-auto" :size="6">
            <FlotoLink
              v-if="canCreate"
              id="add-user-btn"
              class="!h-full mx-1"
              as-button
              :to="
                getModuleRoute('users', 'create', {
                  params: { userType: moduleName },
                })
              "
            >
              {{ t('add_value', { value: tc(moduleName) }) }}
            </FlotoLink>
            <FlotoLink
              v-if="canCreateAndUpdate"
              id="import-btn"
              variant="default"
              :to="
                getModuleRoute('import-csv-batch', '', {
                  params: {
                    moduleName: moduleName === 'requester' ? 'requester' : 'technician',
                  },
                })
              "
            >
              <MTooltip>
                <template v-slot:trigger>
                  <MButton shape="circle" variant="neutral-lighter" class="mx-1" :shadow="false">
                    <MIcon name="file-import" size="md" />
                  </MButton>
                </template>
                {{ t('import') }}
              </MTooltip>
            </FlotoLink>
            <ExportDrawer
              v-if="(items || []).length > 0 && !isAnonymized"
              :module-name="moduleName"
              :default-selected-columns="defaultSelectedColumns"
              :create-fn="handleExportSubmit"
            >
              <template v-slot:trigger="{ open }">
                <MTooltip>
                  <template v-slot:trigger>
                    <MButton
                      shape="circle"
                      variant="neutral-lighter"
                      :shadow="false"
                      class="mx-1"
                      :aria-label="t('export')"
                      @click="open"
                    >
                      <MIcon name="file-export" size="md" />
                    </MButton>
                  </template>
                  {{ t('export') }}
                </MTooltip>
              </template>
            </ExportDrawer>
            <ExportButton
              v-if="(items || []).length > 0 && !isAnonymized"
              :button-text="t('download')"
              :header="`${t('download')}`"
              :file-name="tc(moduleName, 2)"
              :options="[
                { text: t('excel'), value: 'excel' },
                { text: t('csv'), value: 'csv' },
              ]"
              :default-data="{ exportFormat: 'excel' }"
              :download-fn="handleDownloadUserd"
            >
              <template v-slot:trigger>
                <MTooltip>
                  <template v-slot:trigger>
                    <MButton
                      shape="circle"
                      variant="neutral-lighter"
                      :aria-label="t('download')"
                      class="mx-1"
                      :shadow="false"
                    >
                      <MIcon name="download" size="md" />
                    </MButton>
                  </template>
                  {{ tc('download') }}
                </MTooltip>
              </template>
            </ExportButton>
            <MTooltip>
              <template v-slot:trigger>
                <MButton
                  id="refresh-btn"
                  shape="circle"
                  variant="neutral-lighter"
                  :shadow="false"
                  class="mx-1"
                  :aria-label="t('refresh')"
                  @click="refreshList"
                >
                  <MIcon name="sync" size="md" />
                </MButton>
              </template>
              {{ tc('refresh') }}
            </MTooltip>
            <ColumnSelector
              class="mx-1"
              :model-value="columns"
              :column-order="orderedColumns"
              :available-columns="allAvailableColumns"
              @change="($event) => updateColumnPreferences($event, refreshList)"
            />
          </MCol>
        </MRow>
      </template>
      <template v-slot:before-list>
        <MRow v-if="bulkUpdateErrors?.length" :gutter="0" class="!mb-4">
          <MCol :size="12">
            <MAlert type="error" banner :show-icon="false" class="bulk-update-alert">
              <span class="ml-3 text-secondary-red">
                {{ t('bulk_update_error', { resource: tc(moduleName, bulkUpdateErrors.length) }) }}
              </span>
              <BulkUpdateErrorDrawer :module-name="moduleName" :errors="bulkUpdateErrors">
                <b
                  class="text-underline ml-2 text-secondary-red inline-flex items-center whitespace-nowrap"
                  style="text-decoration: underline"
                >
                  <span>{{ t('view_error_details') }}</span>
                  <MIcon name="chevron-right" class="ml-1" />
                </b>
              </BulkUpdateErrorDrawer>
              <template #close-btn>
                <MIcon name="times" @click="bulkUpdateErrors = null" />
              </template>
            </MAlert>
          </MCol>
        </MRow>
      </template>
      <template v-slot:bulk-actions="slotData">
        <BulkActions
          :type="moduleName"
          :filter="filterType"
          v-bind="slotData"
          :can-archive-user="canArchiveUser"
          :can-restore-user="canRestoreUser"
          :can-block-unblock-user="canBlockUnblockUser"
          :can-unlock-user="canUnlockUser"
          :can-clear-user="canClearUser"
          :can-convert-user="canConvertUser"
          :can-edit-user="canEdit"
          @bulk-update-error="handleBulkUpdateErrors"
        />
      </template>
      <template v-slot:list-items="listSlotData">
        <div class="w-full flex flex-col flex-1">
          <MRow class="min-h-0 flex-no-wrap flex-1" :gutter="0">
            <MCol v-bind="{ size: 0 }" class="flex flex-col overflow-hidden">
              <FlotoFixedView :no-height="listSlotData.items.length !== 0">
                <FlotoScrollView class="h-full">
                  <div
                    class="flex flex-col min-w-0 h-full"
                    :class="{
                      'flex-1': listSlotData.items.length === 0,
                    }"
                  >
                    <ActiveTechniciansProvider :disabled="moduleName === 'requester'">
                      <ListTable
                        v-if="listSlotData.items.length >= 0"
                        :key="`${columns.length}`"
                        :shrink-table="false"
                        :selectable="!isAnonymized"
                        :resource-name="tc(moduleName)"
                        :columns="columns"
                        view="list"
                        show-no-data
                        :has-status="isAnonymized"
                        v-bind="listSlotData"
                        @update="listSlotData.update"
                        @item-click="listSlotData.activateItem"
                      >
                        <template v-slot:row="rowSlotData">
                          <TableRow
                            v-bind="rowSlotData"
                            :module-name="moduleName"
                            :logged-in-technicians="loggedInTechnicians"
                            :location-list="locationList"
                            :manager-list="managerList"
                            :company-list="companyList"
                            :role-list="roleList"
                            :custom-scope-options="customScopeOptions"
                          >
                            <template v-slot:actions="{ item }">
                              <td v-if="isAnonymized">
                                <AnonymizeBtn
                                  v-if="
                                    canAnonymizeUser &&
                                    item.archived &&
                                    (!item.anonymizeStatus || item.anonymizeStatus === 'failed')
                                  "
                                  :user="item"
                                  :type="moduleName"
                                  @refresh="listSlotData.reset()"
                                  @bulk-update-error="handleBulkUpdateErrors"
                                />
                                <span v-else> </span>
                              </td>
                              <td v-else @click="() => listSlotData.toggleSelectAll()">
                                <span class="flex items-center">
                                  <FlotoUserDrawer :user="item">
                                    <template v-slot="{ open }">
                                      <MTooltip>
                                        <template v-slot:trigger>
                                          <MButton
                                            :aria-label="t('view')"
                                            variant="transparent"
                                            :shadow="false"
                                            class="small-icon-button"
                                            @click="open"
                                          >
                                            <MIcon
                                              :id="`view-${moduleName}-${item.name}`"
                                              name="eye"
                                              size="lg"
                                            />
                                          </MButton>
                                        </template>
                                        {{ t('view') }}
                                      </MTooltip>
                                    </template>
                                  </FlotoUserDrawer>
                                  <FlotoDeleteBtn
                                    v-if="
                                      canConvertUser && isConvertUserEnable(item) && item.canDelete
                                    "
                                    only-icon
                                    max-width="400px"
                                    :message="
                                      t(
                                        item.userType === 'requester'
                                          ? 'confirm_convert_requester'
                                          : 'confirm_archive_technician',
                                        { item: tc(moduleName) }
                                      )
                                    "
                                    @confirm="convertUser(item, listSlotData.reset)"
                                  >
                                    <MTooltip>
                                      <template v-slot:trigger>
                                        <MButton
                                          variant="transparent"
                                          :shadow="false"
                                          class="small-icon-button"
                                        >
                                          <MIcon
                                            :id="`convert-${moduleName}-${item.name}`"
                                            :name="`${
                                              item.userType === 'requester' ? 'user-cog' : 'user'
                                            }`"
                                            size="lg"
                                          />
                                        </MButton>
                                      </template>
                                      {{ t('convert_to') }}{{ ' '
                                      }}{{
                                        tc(
                                          item.userType === 'requester' ? 'technician' : 'requester'
                                        )
                                      }}
                                    </MTooltip>
                                  </FlotoDeleteBtn>
                                  <MTooltip
                                    v-if="
                                      canVerifyUser &&
                                      !item.verified &&
                                      !item.archived &&
                                      item.email &&
                                      item.allowToLogin
                                    "
                                  >
                                    <template v-slot:trigger>
                                      <MButton
                                        variant="transparent"
                                        :shadow="false"
                                        :aria-label="t('send_an_email_to_verify')"
                                        class="small-icon-button"
                                        @click="verifyUser(item)"
                                      >
                                        <MIcon
                                          :id="`verify-${moduleName}-${item.name}`"
                                          name="envelope"
                                          size="lg"
                                        />
                                      </MButton>
                                    </template>
                                    {{ __t('send_an_email_to_verify') }}
                                  </MTooltip>
                                  <RequesterSetPasswordPopover
                                    v-if="canSetPassword && item.canSetPassword"
                                    class="mx-1"
                                    :update-fn="
                                      (change) =>
                                        updateAction(
                                          { id: item.id, ...change },
                                          listSlotData.reset,
                                          'setPassword'
                                        )
                                    "
                                  />
                                  <RestoreBtn
                                    v-if="canRestoreUser && item.archived"
                                    :user="item"
                                    :type="moduleName"
                                    @refresh="listSlotData.reset()"
                                    @bulk-update-error="handleBulkUpdateErrors"
                                  />
                                  <ClearDetails
                                    v-if="canClearUser && item.archived"
                                    :type="moduleName"
                                    :bulk-clear-details-items="
                                      ($event) => handleClearDetails($event, item.id)
                                    "
                                  >
                                    <template v-slot:trigger>
                                      <MTooltip>
                                        <template v-slot:trigger>
                                          <MButton
                                            variant="transparent"
                                            :shadow="false"
                                            class="small-icon-button"
                                          >
                                            <MIcon
                                              :id="`clear-details-${moduleName}-${item.name}`"
                                              name="eraser"
                                              size="lg"
                                            />
                                          </MButton>
                                        </template>
                                        {{ t('clear_details') }}
                                      </MTooltip>
                                    </template>
                                  </ClearDetails>
                                  <AnonymizeBtn
                                    v-if="
                                      canAnonymizeUser &&
                                      item.archived &&
                                      (!item.anonymizeStatus || item.anonymizeStatus === 'failed')
                                    "
                                    :user="item"
                                    :type="moduleName"
                                    @refresh="listSlotData.reset()"
                                    @bulk-update-error="handleBulkUpdateErrors"
                                  />
                                  <FlotoDeleteBtn
                                    v-if="canUnlockUser && !item.archived && item.locked"
                                    only-icon
                                    max-width="400px"
                                    :message="
                                      t('confirm_unlock', {
                                        item: tc(moduleName),
                                      })
                                    "
                                    @confirm="lockUser(item, listSlotData.reset)"
                                  >
                                    <MTooltip>
                                      <template v-slot:trigger>
                                        <MButton
                                          variant="transparent"
                                          :shadow="false"
                                          class="small-icon-button"
                                        >
                                          <MIcon name="user-lock" size="lg" />
                                        </MButton>
                                      </template>
                                      {{ __t('unlock') }}{{ ' '
                                      }}{{
                                        tc(
                                          item.userType === 'requester' ? 'requester' : 'technician'
                                        )
                                      }}
                                    </MTooltip>
                                  </FlotoDeleteBtn>
                                  <FlotoDeleteBtn
                                    v-if="
                                      canBlockUnblockUser &&
                                      !item.disabled &&
                                      item.canDelete &&
                                      !item.archived
                                    "
                                    only-icon
                                    max-width="400px"
                                    :message="
                                      t(
                                        item.blocked
                                          ? 'confirm_unblock_item'
                                          : 'confirm_block_item',
                                        {
                                          item: tc(item.userType),
                                        }
                                      )
                                    "
                                    @confirm="
                                      updateAction(
                                        { blocked: !item.blocked, id: item.id },
                                        listSlotData.reset,
                                        item.blocked ? 'unblockUser' : 'blockUser'
                                      )
                                    "
                                  >
                                    <MTooltip>
                                      <template v-slot:trigger>
                                        <MButton
                                          variant="transparent"
                                          :shadow="false"
                                          class="small-icon-button"
                                        >
                                          <MIcon
                                            v-if="item.blocked"
                                            :id="`unblock-${moduleName}-${item.name}`"
                                            name="ban"
                                            class="text-secondary-red"
                                            size="lg"
                                          />
                                          <MIcon
                                            v-else
                                            :id="`block-${moduleName}-${item.name}`"
                                            name="check-circle"
                                            class="text-secondary-green"
                                            size="lg"
                                          />
                                        </MButton>
                                      </template>
                                      {{ tc(item.blocked ? 'unblock' : 'block') }}
                                      {{ ' '
                                      }}{{
                                        tc(
                                          item.userType === 'requester' ? 'requester' : 'technician'
                                        )
                                      }}
                                    </MTooltip>
                                  </FlotoDeleteBtn>
                                  <FlotoLink
                                    v-if="canEdit && !item.archived"
                                    :to="
                                      getModuleRoute('users', 'edit', {
                                        params: {
                                          id: item.id,
                                          userType: moduleName,
                                        },
                                      })
                                    "
                                  >
                                    <MTooltip>
                                      <template v-slot:trigger>
                                        <MButton
                                          variant="transparent"
                                          :shadow="false"
                                          class="small-icon-button"
                                        >
                                          <MIcon
                                            :id="`edit-${moduleName}-${item.name}`"
                                            name="pencil"
                                            size="lg"
                                          />
                                        </MButton>
                                      </template>
                                      {{ t('edit') }}
                                    </MTooltip>
                                  </FlotoLink>
                                  <FlotoDeleteBtn
                                    v-if="canArchiveUser && !item.archived && item.canDelete"
                                    :id="`delete-${moduleName}-${item.name}`"
                                    only-icon
                                    size="lg"
                                    max-width="400px"
                                    :message="
                                      t(
                                        item.userType === 'requester'
                                          ? 'confirm_archive_item'
                                          : 'confirm_archive_technician',
                                        { item: tc(item.userType) }
                                      )
                                    "
                                    @confirm="() => listSlotData.remove(item)"
                                  />
                                  <ChangeAdminDrawer
                                    v-if="user.superAdminRole && item.isSuperAdmin"
                                    :id="item.id"
                                    @change="listSlotData.reset"
                                  >
                                    <template v-slot:trigger>
                                      <MTooltip v-if="item.isSuperAdmin">
                                        <template v-slot:trigger>
                                          <MButton
                                            variant="transparent"
                                            :shadow="false"
                                            class="small-icon-button"
                                          >
                                            <MIcon
                                              :id="`change super admin-${moduleName}-${item.name}`"
                                              name="user-edit"
                                              size="lg"
                                            />
                                          </MButton>
                                        </template>
                                        {{ t('change_super_admin') }}
                                      </MTooltip>
                                    </template>
                                  </ChangeAdminDrawer>
                                </span>
                              </td>
                            </template>
                            <template v-if="isAnonymized" v-slot:status="{ item }">
                              <td>
                                {{ tc(item.anonymizeStatus) }}
                              </td>
                            </template>
                          </TableRow>
                        </template>
                      </ListTable>
                    </ActiveTechniciansProvider>
                  </div>
                </FlotoScrollView>
              </FlotoFixedView>
            </MCol>
          </MRow>
        </div>
      </template>
    </FlotoCrudContainer>
  </AdminPage>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import Bus from '@utils/emitter'
import { transformSearchCriteriasForServer } from '@data/search'
import { flattenFields } from '@data/form'
import { useI18n } from '@/composables/useI18n'
import { restoredPageFrom } from '@utils/restored-page'
import { useModules } from '@/composables/useModules'
import { usePersistedSearch } from '@/composables/usePersistedSearch'
import constants from '@/constants'
import { useAuthComputed } from '@/state/auth/helpers'
import { useFormComputed } from '@/state/form/helpers'
import { usePageComputed, usePageMethods } from '@/state/page/helpers'
import { usePreferenceComputed, usePreferenceMethods } from '@/state/preference/helpers'
import { useMspConfigComputed } from '@/state/msp-config/helpers'
import { useLicenseComputed } from '@/state/license/helpers'
import ExportDrawer from '@components/export/export-drawer.vue'
import ColumnSelector from '@components/crud/column-selector.vue'
import ExportButton from '@modules/reports/components/export-button.vue'
import ActiveTechniciansProvider from '@components/providers/active-technicians-provider.vue'
import ChangeAdminDrawer from '../components/action-menu-items/change-admin-drawer.vue'
import RequesterSetPasswordPopover from '../components/requester-set-password-popover.vue'
import BulkUpdateErrorDrawer from '../components/bulk-update-error-drawer.vue'
import BulkActions from '../components/bulk-actions.vue'
import ListTable from '../components/list-table.vue'
import TableRow from '../components/list-table-row.vue'
import ClearDetails from '../components/action-menu-items/clear-details.vue'
import RestoreBtn from '../components/restore-btn.vue'
import AnonymizeBtn from '../components/anonymize-btn.vue'
import { getAvailableColumnsForTable } from '../helpers/table-columns'
import {
  getUsersSeatchByQualApi,
  deleteUserApi,
  updateUserApi,
  sendVerificationEmailApi,
  restoreUsersApi,
  convertUserApi,
  exportUsersApi,
  unLockUserApi,
  getActiveTechniciansApi,
  bulkUpdateApi,
  downloadUsersApi,
} from '../users-api'
import { buildRelationalQualificationStructure } from '@data/qualification'
import { searchLocationsApi } from '@state/location/api'
import { getCompaniesApi } from '@modules/organization/company-api'
import { getRolesApi } from '@modules/roles/roles-api'
import { getEncryptedPassword } from '@utils/password'
import { keyEvents } from '@utils/keyevents'
import { assetCiTitle } from '@modules/asset-management/helpers/asset-ci-label'
import { useAccessScopeMethods } from '@/state/access-scope/helpers'

defineOptions({ name: 'UsersList' })

const route = useRoute()
const { t, tc, __t } = useI18n()
const { getModuleRoute } = useModules()

// Store helpers
const { user } = useAuthComputed()
const { userForm } = useFormComputed()
const {
  defaultListingColumns,
  userPreferences,
  attachmentPassword,
  myAllowedModules,
  enabledGdprCompliance,
} = usePreferenceComputed()
const { updateModulePreference } = usePreferenceMethods()
const pageComputed = usePageComputed()
const pageMethods = usePageMethods()
const { enableMsp } = useMspConfigComputed()
const { availableModules, hasProjectRequesterLicense } = useLicenseComputed()

// Reactive data
const userListRef = ref(null)
const searchBar = ref(null)
const buttonRef = ref(null)
const currentPage = ref(1)
const moduleName = ref(route.params.userType)
// Result unused: this page reads its search from the page store (its selector writes there too).
usePersistedSearch(moduleName.value, { savedSearches: true })
const allAvailableColumns = ref([])
const columns = ref([])
const orderedColumns = ref([])
const sortableColumnOptions = ref([])
const loggedInTechnicians = ref({})
const locationList = ref([])
const managerList = ref([])
const companyList = ref([])
const roleList = ref([])
const bulkUpdateErrors = ref(null)
const customScopeOptions = ref([])

const tableColumns = computed(() => [
  { name: `${t('name')}`, key: 'name', width: '30%' },
  { name: `${tc('email')}`, key: 'email', width: '30%' },
  { name: `${t('logon_name')}`, key: 'userLogOnName' },
  { name: `${tc('department')}`, key: 'department' },
  { name: `${tc('action', 2)}`, key: 'actions', width: '170px' },
])

// Computed
const hasAssetModule = computed(() => availableModules.value.indexOf(constants.ASSET) >= 0)
const hasCMDBModule = computed(() => availableModules.value.indexOf(constants.CMDB) >= 0)

const filterOptions = computed(() => [
  { text: t('all'), key: 'all' },
  { text: `${t('verified')}`, key: 'verified' },
  { text: `${t('unverified')}`, key: 'unverified' },
  { text: `${t('archived')}`, key: 'archived' },
  { text: `${tc('blocked')}`, key: 'blocked' },
  { text: `${tc('unblocked')}`, key: 'unblocked' },
  ...(enabledGdprCompliance.value ? [{ text: `${tc('anonymized')}`, key: 'anonymized' }] : []),
])

// Kept in the same pageStore entry as the search bar, so both survive list -> edit -> back and
// reset together. A stored option can disappear (GDPR turned off), so it is checked first.
const storedFilterType = pageComputed[`${moduleName.value}ListFilters`]()?.filterType
const filterType = ref(
  filterOptions.value.some((o) => o.key === storedFilterType) ? storedFilterType : undefined
)
watch(filterType, (value) =>
  pageMethods[`${moduleName.value}SetListFilters`]({ filterType: value })
)

const isAnonymized = computed(() => filterType.value === 'anonymized')

const canCreate = computed(() => myAllowedModules.value.indexOf('admin.user.create') >= 0)
const canEdit = computed(() => myAllowedModules.value.indexOf('admin.user.update') >= 0)
const canCreateAndUpdate = computed(
  () =>
    myAllowedModules.value.indexOf('admin.user.create') >= 0 &&
    myAllowedModules.value.indexOf('admin.user.update') >= 0
)
const canVerifyUser = computed(() => myAllowedModules.value.indexOf('admin.user.verify_user') >= 0)
const canBlockUnblockUser = computed(
  () => myAllowedModules.value.indexOf('admin.user.block_unblock_user') >= 0
)
const canUnlockUser = computed(() => myAllowedModules.value.indexOf('admin.user.unlock_user') >= 0)
const canConvertUser = computed(
  () => myAllowedModules.value.indexOf('admin.user.convert_user') >= 0
)
const canSetPassword = computed(
  () => myAllowedModules.value.indexOf('admin.user.set_password') >= 0
)
const canArchiveUser = computed(
  () => myAllowedModules.value.indexOf('admin.user.archive_user') >= 0
)
const canClearUser = computed(() => myAllowedModules.value.indexOf('admin.user.clear_user') >= 0)
const canRestoreUser = computed(
  () => myAllowedModules.value.indexOf('admin.user.restore_user') >= 0
)
const canAnonymizeUser = computed(
  () =>
    enabledGdprCompliance.value && myAllowedModules.value.indexOf('admin.user.anonymize_user') >= 0
)

const currentSelectedSearch = computed(
  () => pageComputed[`${moduleName.value}SelectedSearch`]() || {}
)

const searchCriterias = computed(() => pageComputed[`${moduleName.value}SearchCriterias`]())

const defaultSelectedColumns = computed(() => columns.value.map((c) => c.key))

const usersPageData = computed(() => pageComputed[`${moduleName.value}PageData`]() || {})

const excludedSearchParams = computed(() => {
  let excludedParams = !enableMsp.value ? ['companyIds'] : []
  if (moduleName.value === 'technician') {
    excludedParams.push('vip', 'ldapUser')
  } else {
    excludedParams.push(
      'doNotDisturb',
      'allowToLogin',
      'allowWorkDelegationForSelf',
      'allowWorkDelegationForTeam',
      ...(hasProjectRequesterLicense.value ? [] : ['roles']),
      'accessScopes'
    )
  }
  return excludedParams
})

// A scope now covers every module, so no column depends on the Asset or CMDB licence.
const getAccessViolatedColumns = computed(() => [])

// Watchers
watch(
  userForm,
  () => {
    prepareAvailableColumns()
    changeOrderedColumns()
  },
  { immediate: true }
)

watch(
  userPreferences,
  () => {
    changeOrderedColumns()
  },
  { immediate: true }
)

currentPage.value = restoredPageFrom(usersPageData.value)

// Socket event handler
const handleSocketConnected = () => {
  setTimeout(() => {
    getActiveTechnicians()
  }, 250)
}

onMounted(() => {
  Bus.on('socket_connected', handleSocketConnected)
})

onBeforeUnmount(() => {
  Bus.off('socket_connected', handleSocketConnected)
})

// Methods
const { resolveAccessScopesNow } = useAccessScopeMethods()
// Pages can change faster than the scope read answers; keep only the latest page's answer.
let scopeReadId = 0
function getCustomScopeData(ids) {
  const current = ++scopeReadId
  resolveAccessScopesNow(ids).then((data) => {
    if (current !== scopeReadId) return
    // The store resolves disabled scopes too; the list shows enabled ones only.
    customScopeOptions.value = data
      .filter((item) => item.enabled !== false)
      .map((item) => ({
        ...item,
        text: item.name,
        key: item.id,
      }))
  })
}

function handleNewItemsReceived(items) {
  const setListIds = pageMethods[`${moduleName.value}SetListIds`]
  if (setListIds) {
    setListIds(items.map(({ id }) => id))
  }
}

function refresh() {
  nextTick(() => {
    userListRef.value && userListRef.value.refresh()
  })
}

function updateColumnPreferences(value, refreshFn) {
  const cols = value.map((v) => v.key)
  const mName = moduleName.value
  updateModulePreference({
    moduleName: mName,
    columns: cols,
  }).then(() => refreshFn())
}

function changeOrderedColumns() {
  orderedColumns.value = Object.freeze(defaultListingColumns.value(moduleName.value))
  columns.value = orderedColumns.value
    .map((key) => allAvailableColumns.value.find((c) => c.key === key))
    .filter(Boolean)
}

function prepareAvailableColumns() {
  const allFields = flattenFields((userForm.value && userForm.value.fields) || [])
  const filteredFields = allFields.filter(
    (f) =>
      ['text', 'radio', 'dropdown', 'dependent', 'datetime', 'number', 'url', 'currency'].indexOf(
        f.type
      ) >= 0
  )
  const availableColumns = Object.freeze(
    getAvailableColumnsForTable(moduleName.value, filteredFields, getAccessViolatedColumns.value)
  )
  if (enableMsp.value === false) {
    allAvailableColumns.value = availableColumns.filter((column) => column.key !== 'companyId')
  } else {
    allAvailableColumns.value = availableColumns
  }

  if (moduleName.value === 'technician') {
    allAvailableColumns.value = allAvailableColumns.value.map((column) => {
      return column
    })
  }

  if (moduleName.value === 'requester' && !hasProjectRequesterLicense.value) {
    allAvailableColumns.value = allAvailableColumns.value.filter((c) => c.key !== 'roles')
  }

  sortableColumnOptions.value = Object.freeze(
    availableColumns.filter((c) => c.sortable).map((c) => ({ text: c.name, key: c.key }))
  )
}

function getActiveTechnicians() {
  if (moduleName.value === 'requester') {
    return
  }
  getActiveTechniciansApi().then((data) => {
    loggedInTechnicians.value = data
  })
}

function isConvertUserEnable(userItem) {
  if (userItem.userType === 'requester') {
    return !!(
      !userItem.archived &&
      moduleName.value === userItem.userType &&
      (userItem.email || userItem.userLogOnName)
    )
  }
  return !!(!userItem.archived && moduleName.value === userItem.userType)
}

function convertUser(userItem, refreshList) {
  const newType = userItem.userType === 'requester' ? 'technician' : 'requester'
  return convertUserApi(moduleName.value, {
    ...userItem,
    userType: newType,
  }).then(() => refreshList())
}

function lockUser(userItem, refreshList) {
  return unLockUserApi(userItem.id).then(() => refreshList())
}

function handleFilterChange(key, refreshList) {
  filterType.value = key === 'all' ? undefined : key
  refreshList()
}

function verifyUser(userItem) {
  sendVerificationEmailApi(userItem.id)
}

function getUsers(limit, offset) {
  const filter = {
    cxoUser: true,
  }
  if (filterType.value) {
    filter[filterType.value] = true
  }
  return getUsersSeatchByQualApi(
    moduleName.value,
    filter,
    transformSearchCriteriasForServer(constants.USER, searchCriterias.value),
    limit,
    offset,
    { fullObject: true }
  ).then((data) => {
    getActiveTechnicians()
    if (columns.value.find((c) => c.key === 'locationId')) {
      const locationIds = data.items.map((i) => i.location)
      if (locationIds.length) {
        getLocations(locationIds)
      }
    }
    if (columns.value.find((c) => c.key === 'roles')) {
      getRoles()
    }
    if (columns.value.find((c) => c.key === 'managerId')) {
      const managerIds = data.items.map((i) => i.managerId)
      if (managerIds.length) {
        getManagers(managerIds)
      }
    }
    if (columns.value.find((c) => c.key === 'companyId')) {
      let companyIds = []
      data.items.forEach((i) => {
        companyIds = companyIds.concat(i.companyId)
      })
      if (companyIds.length) {
        getCompanies(companyIds)
      }
    }
    if (columns.value.find((c) => c.key === 'accessScopes') && moduleName.value === 'technician') {
      // The row picker names group-given scopes from the same options as direct ones.
      const scopeIds = data.items.flatMap((i) => [
        ...(i.accessScopes || []),
        ...(i.groupAccessScopes || []).flatMap((g) => (g.scopes || []).map((s) => s.id)),
      ])
      if (scopeIds.length) {
        getCustomScopeData([...new Set(scopeIds)])
      }
    }
    const current = offset / limit + 1
    const setPageData = pageMethods[`${moduleName.value}SetPageData`]
    if (setPageData) {
      setPageData({ current })
    }
    return data
  })
}

function getLocations(ids) {
  searchLocationsApi(
    {
      quals: [buildRelationalQualificationStructure('id', 'in', ids, 'long', 'db')],
    },
    50,
    0,
    { archived: true }
  ).then((data) => {
    locationList.value = data.items
  })
}

function getManagers(ids) {
  getUsersSeatchByQualApi('requester', { ids }, {}, 50, 0, {
    archived: true,
  }).then((data) => {
    managerList.value = data.items
  })
}

function getRoles() {
  getRolesApi(null, 1000, 0, {
    fullobject: false,
    ...(moduleName.value === 'requester' ? { userType: 'requester' } : {}),
  }).then((data) => {
    roleList.value = data.items
  })
}

function getCompanies(ids) {
  getCompaniesApi({ ids }, 50, 0, { archived: true }).then((data) => {
    companyList.value = data.items
  })
}

function updateUser(data, refreshFn, message) {
  return updateUserApi(moduleName.value, data, message).then(() => {
    return refreshFn()
  })
}

function updateAction(data, refreshFn, action) {
  const message = t(data.blocked === false ? 'unblocked_successfully' : 'blocked_successfully', {
    resource: `${tc(moduleName.value)}`,
  })
  return updateUser(data, refreshFn, action !== 'setPassword' ? message : '')
}

function deleteUser({ id }) {
  return deleteUserApi(moduleName.value, id)
}

function handleKeyDown($event) {
  if ($event instanceof KeyboardEvent) {
    if ($event.key === keyEvents.SPACE) {
      $event.preventDefault()
      if (buttonRef.value) {
        buttonRef.value.click()
      }
    }
  }
}

function getAvailableAttachmentPassword(data) {
  const availableAttachmentPassword = data.protectedPassword
    ? getEncryptedPassword(data.protectedPassword)
    : getEncryptedPassword(attachmentPassword.value)
  return data.enabled ? availableAttachmentPassword : ''
}

function handleExportSubmit(data) {
  const requestData = {}
  requestData.model = moduleName.value
  requestData.exportFormat = data.exportFormat
  requestData.enabled = data.enabled
  requestData.attachmentPassword = getAvailableAttachmentPassword(data)
  const requestedColumns = []
  data.columns.forEach((c, i) => requestedColumns.push({ propKey: c, orderNumber: i + 1 }))
  requestData.columns = requestedColumns
  return exportUsersApi(
    filterType.value ? { [filterType.value]: true } : {},
    transformSearchCriteriasForServer(constants.USER, searchCriterias.value),
    requestData
  )
}

function handleBulkUpdateErrors(errors) {
  bulkUpdateErrors.value = errors
}

function handleClearDetails(fields, id) {
  if (fields && fields.length && id) {
    const data = {}
    fields.forEach((field) => {
      data[field] = ''
    })
    return bulkUpdateApi(moduleName.value, [id], data, true).then((response) => {
      handleFailedResponse(response.failed || [])
      refresh()
    })
  } else {
    return Promise.resolve()
  }
}

function handleFailedResponse(failed) {
  const items = failed
    .map((f) => {
      const i = (userListRef.value?.items || []).find((x) => x.id === f.id)
      if (i) {
        return {
          ...f,
          subject: i.displayName,
          name: i.name,
        }
      }
      return undefined
    })
    .filter(Boolean)
  handleBulkUpdateErrors(items)
}

function handleDownloadUserd(data) {
  const filter = {}
  if (filterType.value) {
    filter[filterType.value] = true
  }
  const requestData = {}
  requestData.model = moduleName.value
  requestData.exportFormat = data.exportFormat
  requestData.enabled = data.enabled
  requestData.attachmentPassword = getAvailableAttachmentPassword(data)
  const requestedColumns = []
  defaultSelectedColumns.value.forEach((c, i) =>
    requestedColumns.push({ propKey: c, orderNumber: i + 1 })
  )
  requestData.columns = requestedColumns
  requestData.qualification = transformSearchCriteriasForServer(
    constants.USER,
    searchCriterias.value
  )
  return downloadUsersApi(moduleName.value, filter, requestData)
}
</script>
