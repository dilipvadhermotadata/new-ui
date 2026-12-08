<template>
  <div class="flex h-100 flex-col flex-1">
    <FlotoCrudContainer
      ref="listRef"
      :selectable="hasProjectRequesterLicense"
      :fetch-fn="getMembers"
      :scrollable="false"
      :delete-fn="removeMember"
      :columns="tableColumns"
      :show-no-data="true"
      as-table
      @pageChange="bulkUpdateErrors = null"
    >
      <template v-slot:add-controls>
        <Component
          :is="stickySearch ? 'MAffix' : 'div'"
          v-if="!disabled && (hasProjectRequesterLicense || canManageMembers)"
          :offset-top="offsetTop"
          @change="searchAffixed = $event"
        >
          <div :class="{ 'pt-2 -mt-1': searchAffixed }" class="sticky-tab-header">
            <MRow>
              <MCol class="flex items-center">
                <h6 class="px-1 font-semibold text-primary mb-0">
                  {{ tc('member', 2) }}
                </h6>
              </MCol>
              <MCol class="m-align-button">
                <MTooltip placement="topLeft">
                  <template v-slot:trigger>
                    <MButton
                      id="add-member-btn"
                      :aria-label="`${t('add_member')}`"
                      variant="neutral"
                      class="!flex justify-center button-primary rounded items-center p-2"
                      @click="showAddMemberForm = true"
                    >
                      <MIcon name="plus" size="lg" />
                    </MButton>
                  </template>
                  {{ t('add_member') }}
                </MTooltip>
              </MCol>
            </MRow>
            <MDivider />
          </div>
        </Component>
      </template>
      <template #no-data>
        <DetailEmptyState
          icon="lucide-users"
          :title="t('no_members_yet')"
          :subtitle="t('no_members_yet_subtitle', { module: tc(moduleName) })"
        />
      </template>
      <template v-slot:memberName="{ item }">
        <td>
          <div>
            {{ item.memberName }}
            <MTag
              v-if="item.isOwner"
              variant="neutral-lighter"
              size="sm"
              class="cursor-default mx-2"
              :closable="false"
            >
              {{ t('project_owner') }}
            </MTag>
          </div>
        </td>
      </template>
      <template v-slot:projectRole="{ item }">
        <td>
          <FlotoRolePicker
            as-input
            :model-value="item.roleId"
            :allow-clear="false"
            :get-popup-container="getPopupContainer"
            keep-unassigned
            :roles="requesterRoles"
            @update:modelValue="($event) => handleRoleChange(item, $event)"
          />
        </td>
      </template>
      <template v-slot:before-list>
        <MRow v-if="bulkUpdateErrors?.length">
          <MCol>
            <MAlert type="error" banner :show-icon="false" class="bulk-update-alert">
              <span class="ml-2 text-secondary-red">
                {{
                  t('bulk_update_error', {
                    resource: tc(moduleName, bulkUpdateErrors.length),
                  })
                }}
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
              <template v-slot:close-btn>
                <MIcon name="times" @click="bulkUpdateErrors = null" />
              </template>
            </MAlert>
          </MCol>
        </MRow>
      </template>
      <template v-slot:bulk-actions="slotData">
        <BulkActions
          :module-name="moduleName"
          v-bind="slotData"
          :resource-id="resourceId"
          @bulk-update-error="handleBulkUpdateErrors"
        />
      </template>
      <MemberForm
        v-if="showAddMemberForm"
        :create-fn="updateMember"
        :resource="resource"
        :resource-id="resourceId"
        :available-member-ids="availableMemberIds"
        @hide="showAddMemberForm = false"
      />
      <template v-slot:actions="{ item, edit, remove }">
        <td>
          <FlotoDeleteBtn
            size="lg"
            only-icon
            :disabled="
              hasProjectRequesterLicense ? item.isOwner : !canManageMembers || item.isOwner
            "
            :message="t('confirm_remove_item', { item: tc('member') })"
            @confirm="remove"
          />
        </td>
      </template>
    </FlotoCrudContainer>
    <NoteRules ref="noteDrawerRef" :create-fn="handleNoteAdded" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import BulkUpdateErrorDrawer from '@modules/project/components/bulk-update-error-drawer.vue'
import MemberForm from './member-container-form.vue'
import BulkActions from './bulk-actions.vue'
import { updateApi, getMembersApi, bulkUpdateMemberApi } from '../../project-api'
import NoteRules from '@components/note-rules/note-rules.vue'
import DetailEmptyState from '@/components/detail-empty-state/detail-empty-state.vue'
import { getRolesApi } from '@modules/roles/roles-api'
import { useAuthComputed } from '@/state/auth/helpers'
import { usePreferenceComputed } from '@/state/preference'
import { useCustomRulesComputed } from '@/state/custom-rules/helpers'
import { useLicenseComputed } from '@/state/license'

const { t, tc } = useI18n()

const props = defineProps({
  disabled: { type: Boolean, default: false },
  resourceId: { type: Number, required: true },
  moduleName: { type: String, required: true },
  stickySearch: { type: Boolean, default: false },
  offsetTop: { type: Number, default: 0 },
  resource: { type: Object, required: true },
})

// Refs
const listRef = ref(null)
const noteDrawerRef = ref(null)
const availableMemberIds = ref([])
const showAddMemberForm = ref(false)
const searchAffixed = ref(false)
const bulkUpdateErrors = ref(null)
const requesterRoles = ref([])
const pendingChanges = ref(null)
let resolveFn = null
let rejectFn = null

// Store composables
const { user } = useAuthComputed()
const { myAllowedModules } = usePreferenceComputed()
const { hasProjectRequesterLicense } = useLicenseComputed()
const customRulesComputed = useCustomRulesComputed()

// Computed
const canManageMembers = computed(() => {
  return myAllowedModules.value.indexOf('project.manage_members') >= 0
})

const tableColumns = computed(() => {
  return [
    { name: `${tc('name')}`, key: 'memberName' },
    ...(hasProjectRequesterLicense.value
      ? [
          {
            name: `${t('project_role')}`,
            key: 'projectRole',
            width: '220px',
          },
        ]
      : []),
    { name: `${tc('task', 2)}`, key: 'completedTask' },
    { name: `${tc('milestone', 2)}`, key: 'completedMilestone' },
    { name: tc('action', 2), key: 'actions', width: '5rem' },
  ]
})

// Methods
const getPopupContainer = () => {
  const element = listRef.value?.$el?.closest('.__panel')
  if (element) {
    return element
  }
  return document.body
}

const handleRoleChange = (item, value) => {
  const data = []
  data.push({
    memberId: item.id,
    roleId: value,
  })
  bulkUpdateMemberApi(props.resourceId, data).then((response) => {
    handleBulkUpdateErrors(response.failed || [])
    refresh()
  })
}

const refresh = () => {
  listRef.value?.refresh()
}

const getMembers = (limit, offset) => {
  return getMembersApi(props.resourceId, limit, offset).then((data) => {
    availableMemberIds.value = (data.items || []).map((d) => {
      return {
        memberId: d.id,
        roleId: d.roleId,
      }
    })
    return data
  })
}

const updateMember = (data) => {
  return updateApi({
    id: props.resourceId,
    ...data,
  }).then(() => {
    refresh()
  })
}

const removeMember = ({ id, notes }, forceUpdate = false) => {
  const updatedIds = availableMemberIds.value.filter((i) => i.memberId !== id)
  const noteRequiredFields =
    customRulesComputed[`${props.moduleName}NoteRequiredFields`]?.value || []
  if (noteRequiredFields.includes('member_removed') && forceUpdate === false) {
    noteDrawerRef.value?.openForm()
    return new Promise((resolve, reject) => {
      pendingChanges.value = id
      resolveFn = resolve
      rejectFn = reject
    })
  }
  return updateMember({
    id: props.resourceId,
    projectMemberDetails: updatedIds,
    notes: notes,
  })
}

const handleNoteAdded = (data) => {
  return removeMember(
    {
      ...data,
      id: pendingChanges.value,
    },
    true
  )
    .then((data) => {
      pendingChanges.value = null
      noteDrawerRef.value?.closeForm()
      resolveFn?.(data)
    })
    .finally(() => {
      noteDrawerRef.value?.closeForm()
    })
}

const handleBulkUpdateErrors = (errors) => {
  bulkUpdateErrors.value = errors
}

// Lifecycle
onMounted(() => {
  if (hasProjectRequesterLicense.value) {
    getRolesApi(undefined, undefined, undefined, {
      userType: 'requester',
    })
      .then(({ items }) => {
        requesterRoles.value = items.map((i) => ({ ...i, key: i.id }))
      })
      .catch(() => {})
  }
})

// Expose methods for parent component
defineExpose({
  refresh,
})
</script>
