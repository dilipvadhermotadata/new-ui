<template>
  <FlotoCrudContainer
    ref="list"
    as-table
    :columns="columns"
    :fetch-fn="getApprovers"
    :update-fn="updateApprover"
    :table-min-height="0"
    class="h-100 approver-list"
  >
    <template v-slot:form>
      <span />
    </template>
    <template v-slot:name="{ item }">
      <td class="text-ellipsis">
        <span class="flex items-center">
          <FlotoUserAvatar :size="20" :user-id="item.userId" />
          <span class="ml-2 min-w-0">
            <!-- Email sits under the name instead of in its own column. -->
            <span
              class="block text-ellipsis text-[color:var(--detail-text)] text-[length:var(--text-base)] font-semibold leading-[20px]"
            >
              {{ item.name }}
            </span>
            <span
              class="block text-ellipsis text-[color:var(--detail-text-muted)] text-[length:var(--text-sm)] font-normal leading-[18px]"
            >
              {{ item.email }}
            </span>
          </span>
        </span>
      </td>
    </template>
    <template v-slot:status="{ item, items }">
      <td>
        <StatusIcon :status="item.status" show-status size="lg" />
      </td>
    </template>
    <template v-slot:action="{ item, items }">
      <td
        v-if="
          stage.makerCheckerApproval ||
          (item.status === 'pending' && !hideAction) ||
          canTakeApprovalAction(item)
        "
      >
        <span class="flex items-center gap-1">
          <ApprovalDecisionAction
            v-if="canTakeApprovalAction(item)"
            :status="item.status"
            :approval-settings="approvalSettings"
            :approver="item"
            refer-back-in-menu
            @refresh="handleDecisionActionTaken"
          />
          <!-- Kept outside the dropdown so its note drawer survives the menu
               closing on item click; the menu item drives it through the ref. -->
          <ReferBackBtn
            v-if="showReferBackAction(item)"
            :ref="(el) => setReferBackRef(item.id, el)"
            :item="{ ...item, approverId: item.id }"
            :approval-settings="approvalSettings"
            @refresh="handleDecisionActionTaken"
          >
            <template v-slot:trigger>
              <span />
            </template>
          </ReferBackBtn>
          <MDropdown
            v-if="
              (!isPortalLogin &&
                (stage.makerCheckerApproval || (item.status === 'pending' && !hideAction))) ||
              showReferBackAction(item)
            "
            placement="bottomRight"
          >
            <template v-slot:trigger>
              <MTooltip>
                <template v-slot:trigger>
                  <MButton
                    variant="transparent"
                    size="small"
                    class="px-1 border-none! bg-transparent! shadow-none! text-neutral-light hover:text-neutral-dark"
                  >
                    <MIcon name="lucide-more-vertical" size="md" />
                  </MButton>
                </template>
                {{ t('action') }}
              </MTooltip>
            </template>
            <template v-slot:menu>
              <MMenu class="action-menu p-1-5" :selectable="false">
                <MMenuItem
                  v-if="showReferBackAction(item)"
                  key="refer-back"
                  @click="referBackApprover(item)"
                >
                  <span class="flex items-center w-full cursor-pointer">
                    <MIcon name="undo" />
                    <span class="ml-1">{{ t('refer_back') }}</span>
                  </span>
                </MMenuItem>
                <MMenuItem
                  v-if="!isPortalLogin && stage.makerCheckerApproval"
                  key="asset-update"
                  @click="showAssetUpdateDrawer = true"
                >
                  <span class="flex items-center w-full cursor-pointer">
                    <MIcon name="asset-update" />
                    <span class="ml-1">{{ t('asset_update') }}</span>
                  </span>
                </MMenuItem>
                <!-- Asset Update / Ignore / Remind / Delete are technician-only: a portal
                     approver opens this menu just for Refer Back.
                     Ignore / Delete keep the FlotoDeleteBtn popover. The
                     wrapping div stops the click from bubbling to the menu so
                     the dropdown stays open while the confirm popover is up. -->
                <MMenuItem
                  v-if="
                    !isPortalLogin &&
                    item.status === 'pending' &&
                    !hideAction &&
                    hasIgnorePermission
                  "
                  key="ignore"
                >
                  <div @click.stop>
                    <FlotoDeleteBtn
                      :id="`ignore-btn-${item.id}`"
                      :message="t('confirm_ignore')"
                      :show-tooltip="false"
                      @confirm="ignoreApprover(item.id)"
                    >
                      <template v-slot:trigger>
                        <span class="flex items-center w-full cursor-pointer">
                          <MIcon name="eye-slash" />
                          <span class="ml-1">{{ t('ignore') }}</span>
                        </span>
                      </template>
                    </FlotoDeleteBtn>
                  </div>
                </MMenuItem>
                <MMenuItem
                  v-if="!isPortalLogin && item.status === 'pending' && !hideAction"
                  key="remind"
                  @click="remindApproval(item.id)"
                >
                  <span class="flex items-center w-full cursor-pointer">
                    <MIcon name="bell" />
                    <span class="ml-1">{{ t('remind') }}</span>
                  </span>
                </MMenuItem>
                <MMenuItem
                  v-if="
                    !isPortalLogin &&
                    item.status === 'pending' &&
                    !hideAction &&
                    hasDeletePermission
                  "
                  key="delete"
                >
                  <div @click.stop>
                    <FlotoDeleteBtn
                      :id="`delete-btn-${item.id}`"
                      :message="
                        t('confirm_delete_item', {
                          item: `${tc('Approver')}`,
                        })
                      "
                      :show-tooltip="false"
                      @confirm="deleteApprover(item.id, items)"
                    >
                      <template v-slot:trigger>
                        <span class="flex items-center w-full cursor-pointer text-secondary-red">
                          <MIcon name="lucide-trash-2" />
                          <span class="ml-1">{{ t('delete') }}</span>
                        </span>
                      </template>
                    </FlotoDeleteBtn>
                  </div>
                </MMenuItem>
              </MMenu>
            </template>
          </MDropdown>
        </span>
      </td>
      <td v-else></td>
    </template>
  </FlotoCrudContainer>

  <!-- Asset Update drawer — rendered outside the dropdown so it survives the
       menu closing on item click. Opened via v-model:open from the menu. -->
  <ApprovalAssetUpdateDrawer
    v-if="stage.makerCheckerApproval"
    :stage-id="stage.approvalId"
    :open="showAssetUpdateDrawer"
    @update:open="showAssetUpdateDrawer = $event"
  >
    <template v-slot:trigger>
      <span />
    </template>
  </ApprovalAssetUpdateDrawer>
</template>

<style lang="less" scoped>
/* The table sits right under the stage title, so the header row gives up its
   top padding. Stays in Less because the <thead> is rendered by
   FlotoCrudContainer — no Tailwind class of ours reaches it. */
.approver-list :deep(thead th) {
  padding-top: 0;
  padding-bottom: 4px;
}
</style>

<script setup>
import { ref, computed } from 'vue'
import {
  deleteApproverApi,
  getApproversApi,
  updateApproverApi,
  remindApproverApi,
  ignoreApproverApi,
} from '../approval-api'
import StatusIcon from './approval-status-icon.vue'
import ApprovalAssetUpdateDrawer from './approval-asset-update-drawer.vue'
import ApprovalDecisionAction from '@/modules/my-approval/components/approval-decision-action.vue'
import ReferBackBtn from '@/modules/my-approval/components/refer-back-btn.vue'
import { useTechnicianComputed } from '@/state/technician'
import { usePreferenceComputed } from '@/state/preference'
import { useAuthComputed } from '@/state/auth/helpers'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'

defineOptions({ inheritAttrs: false })

// Props
const props = defineProps({
  stage: {
    type: Object,
    default: () => ({}),
  },
  disabled: {
    type: Boolean,
    required: true,
  },
  hideAction: {
    type: Boolean,
    default: false,
  },
  moduleName: {
    type: String,
    required: true,
  },
  approvalSettings: {
    type: Object,
    default: () => ({}),
  },
})

// Emits
const emit = defineEmits(['approver-action-taken', 'refresh-page'])

// Refs
const list = ref(null)
const showAssetUpdateDrawer = ref(false)

const { myAllowedModules } = usePreferenceComputed()
const { isPortalLogin, user } = useAuthComputed()
const { t, tc } = useI18n()

// Show inline Approve / Reject / Refer Back actions when the logged-in user
// is the pending approver (or their delegate) on the current active stage.
const canTakeApprovalAction = (item) => {
  if (item.status !== 'pending' || props.disabled || props.hideAction) {
    return false
  }
  const currentUser = user.value || {}
  if (item.userId && item.userId === currentUser.id) {
    return true
  }
  return (currentUser.delegatorApproval || []).indexOf(item.userId) >= 0
}

// Refer Back lives in the row's menu rather than among the inline decision buttons.
const showReferBackAction = (item) => canTakeApprovalAction(item)

const referBackRefs = ref({})

const setReferBackRef = (id, el) => {
  if (el) {
    referBackRefs.value[id] = el
  } else {
    delete referBackRefs.value[id]
  }
}

const referBackApprover = (item) => {
  return referBackRefs.value[item.id]?.update({ ...item, status: 'referred_back' })
}

const handleDecisionActionTaken = () => {
  emit('approver-action-taken')
  refresh()
}

const columns = computed(() => [
  {
    name: t('approver'),
    key: 'name',
  },
  ...(props.disabled
    ? []
    : [
        {
          name: t('status'),
          key: 'status',
        },
        {
          name: t('action'),
          key: 'action',
        },
      ]),
])

const approvalPermissionsModule = [
  constants.REQUEST,
  constants.PROBLEM,
  constants.CHANGE,
  constants.RELEASE,
  constants.CMDB,
  constants.ASSET_HARDWARE,
  constants.ASSET_NON_IT,
  constants.PURCHASE,
  constants.KNOWLEDGE,
]

const hasIgnorePermission = computed(() => {
  if (!approvalPermissionsModule.includes(props.moduleName)) {
    return true
  }
  return myAllowedModules.value.includes(`${props.moduleName}.ignore.approval`)
})

const hasDeletePermission = computed(() => {
  if (!approvalPermissionsModule.includes(props.moduleName)) {
    return true
  }
  return myAllowedModules.value.includes(`${props.moduleName}.delete.approval`)
})

// Methods
const getApprovers = (limit, offset) => {
  return getApproversApi(props.stage.id, limit, offset, {
    ...([constants.CHANGE, constants.RELEASE].includes(props.moduleName) ? { archived: true } : {}),
  })
}

const updateApprover = (data) => {
  return updateApproverApi(data).then((response) => {
    emit('approver-action-taken')
    return response
  })
}

const remindApproval = (id) => {
  return remindApproverApi(id)
}

const refresh = () => {
  list.value?.refresh()
}

const ignoreApprover = (id) => {
  return ignoreApproverApi(id).then((response) => {
    emit('approver-action-taken')
    refresh()
    return response
  })
}

const deleteApprover = (id, items) => {
  return deleteApproverApi(id).then((response) => {
    if (items.length === 1) {
      emit('refresh-page')
    } else {
      emit('approver-action-taken')
      refresh()
    }
    return response
  })
}
</script>
