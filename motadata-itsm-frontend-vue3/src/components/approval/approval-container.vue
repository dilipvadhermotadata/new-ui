<template>
  <MRow :gutter="0" class="flex-1">
    <MCol :size="12">
      <MRow v-if="showCreateApprovalButton" class="mb-4">
        <MCol class="m-align-button">
          <MButton
            id="create-approval-btn"
            variant="outline"
            @click="showCreateApprovalDrawer = true"
          >
            <MIcon name="lucide-plus" size="sm" />
            <span>{{ t('create_approval') }}</span>
          </MButton>
        </MCol>
      </MRow>
      <FlotoCrudContainer
        ref="approvalListRef"
        class="dv2-pane-auto-height"
        :scrollable="false"
        :fetch-fn="fetchAllApprovals"
        :update-fn="getApproval"
        :disabled="props.disabled"
        skeleton="card-list"
      >
        <template #form>
          <span />
        </template>
        <!-- Every approval is listed, with no pager. -->
        <template #pagination><span /></template>
        <template #list-items="{ items, update }">
          <!-- Vertical stack of approval cards. -->
          <div class="flex flex-1 flex-col gap-2">
            <!-- dense: reference header is `12px 16px` (card 70 tall); the
                 default 16px made ours 86. Not `interactive` — the reference
                 leaves an approval card's border flat on hover. -->
            <DetailCard
              v-for="approval in items"
              :key="getKey(approval)"
              collapsible
              dense
              :default-open="false"
              :padded="false"
              :class="{ 'archived-approval': approval.archived }"
            >
              <template #header>
                <ApprovalHeader
                  :disabled-conversation="props.disabled"
                  :disabled="props.disabled || approval.archived"
                  :approval="approval"
                  :resource="props.resource"
                  :module-name="props.moduleName"
                  @re-request-approval="() => handleReRequestApproval(approval.id)"
                />
              </template>
              <ApprovalStages
                :disabled="
                  isPortalLogin && props.allowCommentOnApproval
                    ? false
                    : props.disabled || approval.archived
                "
                :stage="approval"
                :module-name="props.moduleName"
                :allow-comment-on-approval="props.allowCommentOnApproval"
                :approval-settings="approvalSettings"
                @refresh="update({ id: approval.id })"
                @refresh-page="$emit('refresh-page')"
              />
            </DetailCard>
          </div>
        </template>
      </FlotoCrudContainer>
      <ApprovalAction
        v-if="showCreateApprovalButton"
        :show="showCreateApprovalDrawer"
        :module-name="props.moduleName"
        :parent-id="props.resourceId"
        :resource-name="approvalResourceName"
        :service-catalog-id="props.resource?.serviceCatalogId"
        @update:show="showCreateApprovalDrawer = $event"
        @done="handleApprovalCreated"
      />
    </MCol>
  </MRow>
</template>

<script setup>
import { computed, ref, onMounted } from 'vue'
import { useAuthComputed } from '@/state/auth/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useI18n } from '@/composables/useI18n'
import {
  getResourceApprovalsApi,
  getResourceApprovalApi,
  reRequestReferredBackApprovalApi,
  getApprovalSettingApi,
} from './approval-api'
import ApprovalHeader from './components/approval-header.vue'
import ApprovalStages from './components/approval-stages.vue'
import ApprovalAction from './approval-action.vue'
import DetailCard from '@/components/detail-card/detail-card.vue'

defineOptions({ name: 'ApprovalContainer' })

const props = defineProps({
  disabled: { type: Boolean, default: false },
  moduleName: { type: String, required: true },
  resourceId: { type: Number, required: true },
  resource: { type: Object, required: true },
  allowCommentOnApproval: { type: Boolean, default: false },
})

const emit = defineEmits(['refresh', 'refresh-page', 'update:total-count'])

const { t } = useI18n()

const approvalListRef = ref(null)
const showCreateApprovalDrawer = ref(false)
const { isPortalLogin } = useAuthComputed()
const { myAllowedModules } = usePreferenceComputed()
const approvalSettings = ref({})

// Reuses the same create-approval flow already offered from the module's own
// action menu — only surfaced here when there is a real resource to attach
// the approval to (some consumers, e.g. KB approval drawers, only pass a
// resourceId and rely on their own action menu for creation).
const showCreateApprovalButton = computed(() => {
  return (
    !props.disabled &&
    !!props.resource &&
    !!props.resourceId &&
    myAllowedModules.value.includes(`${props.moduleName}.create.approval`)
  )
})

const approvalResourceName = computed(() => props.resource?.name || '')

onMounted(async () => {
  try {
    approvalSettings.value = await getApprovalSettingApi()
  } catch (error) {
    approvalSettings.value = {}
  }
})

const fetchAllApprovals = (limit, offset) => {
  return getResourceApprovalsApi(props.moduleName, props.resourceId, limit, offset).then((data) => {
    emit('update:total-count', data.total || 0)
    return data
  })
}

const getApproval = (data) => {
  return getResourceApprovalApi(props.moduleName, props.resourceId, data.id).then((response) => {
    emit('refresh')
    return response
  })
}

const refresh = () => {
  approvalListRef.value?.refresh()
}

const handleReRequestApproval = (approvalId) => {
  reRequestReferredBackApprovalApi(approvalId).then(() => {
    refresh()
  })
}

const handleApprovalCreated = () => {
  showCreateApprovalDrawer.value = false
  refresh()
}

const getKey = (approval) => {
  return approval.id
}
</script>

<style lang="less">
@ant-prefix: ant;
/* Targets the collapse ITEM, not the DetailCard root — the item is what carries
   the border and the overflow:hidden that keeps the corner flag inside the card. */
.archived-approval > .@{ant-prefix}-collapse-item {
  position: relative;
  border-left: 4px solid var(--secondary-red-dark) !important;

  &::before {
    position: absolute;
    z-index: 1;
    padding: 1px 4px 0 2px;
    font-size: 9px;
    color: var(--secondary-red-dark);
    content: 'Archived';
    background: var(--error-outline-button-hover-bg);
    border-radius: 0 0 6px;
  }
}

/* V2 ticket detail only (detail-v2.vue's .detail-v2-root). Measured against the
   prototype's Approvals tab; my-tasks / support portal / legacy detail keep the
   current look. The card chrome itself now comes from DetailCard — what remains
   here is approval-specific: header control sizing and the stage table layout. */
.detail-v2-root {
  /* Header controls came out three different heights (chip 25, status 15,
     comment button 30). Level them and strip the comment button's box — the
     prototype shows a bare badge, not a bordered control. */
  .@{ant-prefix}-collapse-header {
    .@{ant-prefix}-tag {
      margin: 0;
      line-height: 18px;
    }

    button {
      width: 26px !important;
      height: 26px !important;
      min-width: 26px !important;
      padding: 0 !important;
      border: 0 !important;
      background: transparent !important;
      box-shadow: none !important;
    }
  }

  /* Five equal 277px columns left every action stranded mid-cell. Give the
     text columns the room and pin the action column to the right edge. */
  /* Scoped through .detail-card on purpose — .item-list-table is the generic
     FlotoCrudContainer table class, shared by every other list in this view. */
  .detail-card .item-list-table {
    /* Fixed layout + 100% width so the wide Approve/Reject action buttons can
       never push the table past the card and force a horizontal scrollbar. */
    width: 100%;
    table-layout: fixed;

    /* Status column */
    th:nth-child(2),
    td:nth-child(2) {
      width: 18%;
    }

    /* Action column pinned right (leaves the approver column ~48%).
       `:not(:first-child)` matters: approver-list.vue drops the Status and
       Action columns entirely when the stage is read-only, leaving Approver as
       both first AND last child — it would otherwise inherit the action
       column's 34% width and right alignment and render flush to the far
       right of the card. */
    th:last-child:not(:first-child),
    td:last-child:not(:first-child) {
      width: 34%;
      text-align: right;
    }

    /* Let the action buttons wrap to a second line inside the cell rather than
       overflowing it. */
    td:last-child:not(:first-child) > span {
      flex-wrap: wrap;
      justify-content: flex-end;
    }
  }
}
</style>
