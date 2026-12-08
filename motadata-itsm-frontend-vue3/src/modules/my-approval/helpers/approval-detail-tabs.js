import Constants from '@constants'
import ConversationContainerV2 from '@components/conversation/v2/conversation-container-v2.vue'
import ApprovalContainer from '@components/approval/approval-container.vue'
import ApprovalAssetUpdateData from '@components/approval/components/approval-asset-update-data.vue'
import RelationContainer from '@components/relation/relation-container.vue'
import RequestInformationTab from '@modules/ticket/components/request-information-tab.vue'
import ProblemAnalysisTab from '@modules/ticket/components/problem-analysis-tab.vue'
import ResolutionTab from '@modules/ticket/components/detail/resolution-tab.vue'
import ChangeActivityTab from '@modules/ticket/components/change-activity-tab.vue'
import AssetTab from '@/modules/asset-management/components/asset-movement/asset-list.vue'
import PurchaseDetailTab from '@/modules/purchase/components/purchase-detail-tab.vue'
import TaskContainer from '@components/task/task-container.vue'
import AuditContainer from '@components/audit/audit-container.vue'
import SignatureContainer from '@components/signature/signature-container.vue'
import IntegrationContainer from '@components/integration/integration-container.vue'
import SettlementsTab from '@/modules/purchase/components/settlement-tab/settlements-tab.vue'
import NoteContainer from '@components/notes/notes-container.vue'
import VendorTab from '@/modules/asset-management/components/asset-movement-detail/asset-movement-tabs/vendor-tab.vue'
import LinkedAssetTab from '@modules/support-portal/components/linked-asset-tab/relation-container.vue'
import purchaseConfig from '@modules/purchase/config'

export const TAB_GROUP = {
  TICKET: 'ticket',
  ASSET: 'asset',
  PURCHASE: 'purchase',
  ASSET_MOVEMENT: 'asset_movement',
}

const TICKET_MODULES = [Constants.REQUEST, Constants.PROBLEM, Constants.CHANGE, Constants.RELEASE]

// Field-transition approvals resolve here too; CI ones arrive as CMDB via parentModuleName.
const ASSET_MODULES = [
  Constants.ASSET,
  Constants.ASSET_HARDWARE,
  Constants.ASSET_NON_IT,
  Constants.ASSET_CONSUMABLE,
  Constants.ASSET_FIELD_TRANSITION_HISTORY,
  Constants.CMDB,
]

// Consumables and asset field transitions keep only this screen's own tabs.
export const MIRRORED_ASSET_MODULES = [
  Constants.ASSET_HARDWARE,
  Constants.ASSET_NON_IT,
  Constants.CMDB,
]

export const getApprovalTabGroup = (moduleName) => {
  if (TICKET_MODULES.includes(moduleName)) return TAB_GROUP.TICKET
  if (ASSET_MODULES.includes(moduleName)) return TAB_GROUP.ASSET
  if (moduleName === Constants.PURCHASE) return TAB_GROUP.PURCHASE
  if (moduleName === Constants.ASSET_MOVEMENT) return TAB_GROUP.ASSET_MOVEMENT
  return undefined
}

// Each list follows the record's own details screen, with this screen's tabs slotted in.
// Ids missing from the available tabs are skipped.
const TAB_ORDER = {
  [TAB_GROUP.TICKET]: [
    'work',
    'analysis',
    'planning',
    'ticket_work',
    'task',
    'linked_asset',
    'linked_ci',
    'request_information',
    'approval',
    'signature',
    'similarity',
    'relation',
    'sla_history',
    'work_log',
    'activity',
    'resolution',
    'email_notification',
    'integration',
  ],
  [TAB_GROUP.PURCHASE]: [
    'work',
    'purchase_detail',
    'ticket_work',
    'approval',
    'settlements',
    'signature',
    'relation',
    'activity',
    'email_notification',
  ],
  [TAB_GROUP.ASSET_MOVEMENT]: ['work', 'approval', 'asset', 'vendor', 'note', 'activity'],
}
const DEFAULT_TAB_ORDER = ['work', 'approval']

// The asset screen's Approval and Linked Events slots show this screen's Approval and Relations.
const ASSET_SLOT_REPLACEMENTS = { approval: 'approval', linked_events: 'relation' }

const orderAssetTabs = (ownTabs, assetTabs) => {
  const own = Object.fromEntries(ownTabs.map((tab) => [tab.id, tab]))
  const mirrored = assetTabs.map((tab) =>
    ASSET_SLOT_REPLACEMENTS[tab.id] ? own[ASSET_SLOT_REPLACEMENTS[tab.id]] : tab
  )
  const placed = new Set(mirrored.filter(Boolean).map((tab) => tab.id))
  const unplaced = Object.values(ASSET_SLOT_REPLACEMENTS)
    .filter((id) => !placed.has(id))
    .map((id) => own[id])
  return [own.work, own.custom_field, ...mirrored, ...unplaced, own.asset_update].filter(Boolean)
}

/**
 * Merges this screen's own tabs with the mirrored details-screen tabs into one ordered list.
 * Asset tabs keep the order the asset screen reported instead of a fixed list.
 */
export const orderApprovalTabs = (group, ownTabs, mirroredTabs) => {
  if (group === TAB_GROUP.ASSET) {
    return orderAssetTabs(ownTabs, mirroredTabs)
  }
  const byId = Object.fromEntries([...mirroredTabs, ...ownTabs].map((tab) => [tab.id, tab]))
  return (TAB_ORDER[group] || DEFAULT_TAB_ORDER).map((id) => byId[id]).filter(Boolean)
}

// Details-screen tab ids (form rule targets) whose mirror on this screen has a different id.
const RULE_TAB_ALIASES = {
  change_activity: ['planning'],
  relation: ['relation', 'linked_asset', 'linked_ci'],
}

/**
 * Maps the tab ids a form rule hides on the ticket details screen to this screen's tab ids.
 * The ticket's work tab mirrors here as `ticket_work` (`analysis` for problems); this screen's
 * own `work` tab is the approval's comments and is never rule-hidden.
 */
export const getRuleHiddenApprovalTabIds = (hiddenTabIds = [], moduleName) =>
  hiddenTabIds.flatMap((id) => {
    if (id === 'work') {
      return [moduleName === Constants.PROBLEM ? 'analysis' : 'ticket_work']
    }
    return RULE_TAB_ALIASES[id] || [id]
  })

const recordProps = (ctx, props = {}) => ({
  resource: ctx.record,
  resourceId: ctx.record.id,
  moduleName: ctx.moduleName,
  ...props,
})

const signatureTab = (ctx) =>
  ctx.hasSignature && {
    id: 'signature',
    icon: 'signature',
    name: ctx.tc('signature', 2),
    component: SignatureContainer,
    props: recordProps(ctx, { moduleName: ctx.signatureModuleName, disabled: true }),
  }

const auditTab = (ctx, props = {}) => ({
  id: 'activity',
  icon: 'activity',
  name: ctx.tc('audit_trail'),
  component: AuditContainer,
  props: { resourceId: ctx.record.id, moduleName: ctx.moduleName, ...props },
})

// SLA, Work Log, Notifications and Similar Tickets are left out: the ticket's details
// screen moved them into its sidebar, which this screen already renders.
const buildTicketTabs = (ctx) => {
  const { t, tc, record, moduleName, isRequest, isChangeOrRelease } = ctx
  return [
    {
      id: 'ticket_work',
      icon: 'work',
      name: isChangeOrRelease ? tc('collaboration') : tc('conversation'),
      component: ConversationContainerV2,
      props: recordProps(ctx, {
        usePrivateIndicator: isRequest,
        disabled: true,
        isDeletable: false,
      }),
    },
    ctx.canViewTask && {
      id: 'task',
      icon: 'task',
      name: tc('task', 2),
      component: TaskContainer,
      props: { resourceId: record.id, moduleName: ctx.moduleName, disabled: true },
    },
    signatureTab(ctx),
    auditTab(ctx, { createdAt: record.createdAt }),
    // Diagnosis + Solution. Problem's Resolution is one of this screen's own tabs.
    isRequest && {
      id: 'resolution',
      icon: 'resolution',
      name: t('resolution'),
      component: ResolutionTab,
      props: recordProps(ctx, { disabled: true }),
    },
    isRequest &&
      record.showIntegrationTab && {
        id: 'integration',
        icon: 'integration',
        name: tc('integration'),
        component: IntegrationContainer,
        props: recordProps(ctx, { groupId: record.groupId, disabled: true }),
      },
  ]
}

// Notifications live in the purchase sidebar, so they are not mirrored as a tab.
const buildPurchaseTabs = (ctx) => [
  {
    id: 'ticket_work',
    icon: 'work',
    name: ctx.tc('collaboration'),
    component: ConversationContainerV2,
    // Same presentation as the purchase page: no requester to split the thread by.
    props: recordProps(ctx, {
      disabled: true,
      isDeletable: false,
      audienceFilter: false,
      emptyTitle: ctx.t('no_conversations_yet'),
      emptySubtitle: ctx.t('no_conversations_yet_subtitle'),
    }),
  },
  ctx.showSettlements && {
    id: 'settlements',
    icon: 'settlements',
    name: ctx.tc(`${purchaseConfig.translationKey}.settlements`),
    component: SettlementsTab,
    props: recordProps(ctx, { disabled: true }),
  },
  signatureTab(ctx),
  auditTab(ctx),
]

const buildAssetMovementTabs = (ctx) => [
  {
    id: 'vendor',
    icon: 'vendor',
    name: ctx.record.movementType === 'asset_transfer' ? ctx.tc('address') : ctx.tc('vendor'),
    component: VendorTab,
    props: recordProps(ctx),
  },
  {
    id: 'note',
    icon: 'note',
    name: ctx.tc('note', 2),
    component: NoteContainer,
    props: { resourceId: ctx.record.id, moduleName: ctx.moduleName, disabled: true },
  },
  auditTab(ctx),
]

// Tabs come from the asset screen itself (tabs-change), so their order and visibility match it.
const buildAssetTabs = (ctx) => {
  const { tabs = [], singleFieldRulesStateFn, onPropertyTabDataBlank } = ctx.assetTabState
  return tabs
    .filter((tab) => !tab.disabled)
    .map((tab) => {
      const { alwaysEditable, moduleName, ...componentProps } = tab.componentProps || {}
      return {
        id: tab.id,
        icon: tab.id,
        name: tab.name,
        component: tab.component,
        props: recordProps(ctx, {
          ...componentProps,
          moduleName: moduleName || ctx.moduleName,
          updateApi: () => Promise.resolve(),
          singleFieldRulesStateFn,
          disabled: true,
        }),
        listeners: onPropertyTabDataBlank
          ? { 'property-tab-data-blank': onPropertyTabDataBlank }
          : {},
      }
    })
}

const MIRRORED_TAB_BUILDERS = {
  [TAB_GROUP.TICKET]: buildTicketTabs,
  [TAB_GROUP.PURCHASE]: buildPurchaseTabs,
  [TAB_GROUP.ASSET_MOVEMENT]: buildAssetMovementTabs,
  [TAB_GROUP.ASSET]: buildAssetTabs,
}

/** Read-only copies of the record's details-screen tabs that this screen does not already have. */
export const buildMirroredTabs = (group, ctx) =>
  (MIRRORED_TAB_BUILDERS[group] || (() => []))(ctx).filter(Boolean)

const linkedTab = (ctx, id, moduleName) => ({
  id,
  icon: id,
  name: ctx.tc(id, 2),
  component: LinkedAssetTab,
  props: recordProps(ctx, {
    moduleName,
    disabled: true,
    serviceCatalogId: ctx.record.serviceCatalogId,
  }),
})

const buildPortalRequestTabs = (ctx) => [
  ctx.canLinkAsset && linkedTab(ctx, 'linked_asset', Constants.ASSET),
  ctx.canLinkCi && linkedTab(ctx, 'linked_ci', Constants.CMDB),
  signatureTab(ctx),
  ctx.showAuditTrail && auditTab(ctx, { createdAt: ctx.record.createdAt }),
]

// Work log and notifications live in the portal change sidebar rail, not its tab strip.
const buildPortalChangeTabs = (ctx) => [
  {
    id: 'ticket_work',
    icon: 'work',
    name: ctx.tc('collaboration'),
    component: ConversationContainerV2,
    props: recordProps(ctx, {
      allowedTypes: ['note', 'collaborate'],
      excludedTypes: [],
      disabled: true,
      isDeletable: false,
    }),
  },
  {
    id: 'task',
    icon: 'task',
    name: ctx.tc('task', 2),
    component: TaskContainer,
    props: { resourceId: ctx.record.id, moduleName: ctx.moduleName, disabled: true },
  },
  signatureTab(ctx),
]

/**
 * Which ticket sidebar panels the approval screen may show. SLA History, Work Log,
 * Notifications and Similar Tickets live in the ticket's sidebar rather than its tab
 * strip, so they follow the same rules as the mirrored tabs above: technicians need
 * the record mirrored; requesters get only what their own details screen shows —
 * Work Log and Notifications on a change, nothing extra on a request.
 */
export const buildTicketSidebarAccess = ({ canMirror, isPortal, isRequest }) => {
  if (!canMirror || (isPortal && isRequest)) {
    return { panels: ['properties'], slaHistory: false }
  }
  if (isPortal) {
    return { panels: ['properties', 'activity', 'notifications'], slaHistory: false }
  }
  return { panels: ['properties', 'activity', 'ai', 'notifications'], slaHistory: true }
}

/**
 * Which asset sidebar panels the approval screen may show. Notes were a mirrored tab
 * before they moved into the sidebar, so they follow the mirror rule; properties and
 * attachments were always part of the approval screen.
 */
export const buildAssetSidebarAccess = ({ canMirror }) => ({
  panels: canMirror ? ['properties', 'notes', 'attachments'] : ['properties', 'attachments'],
})

/**
 * Support portal counterpart of `buildMirroredTabs`: mirrors the requester's own request/change
 * details screen, so visibility follows the support portal flags rather than technician rights.
 */
export const buildPortalMirroredTabs = (ctx) =>
  (ctx.isRequest ? buildPortalRequestTabs(ctx) : buildPortalChangeTabs(ctx)).filter(Boolean)

/**
 * The approval screen's own tabs — the only ones that are live rather than read-only copies.
 * `orderApprovalTabs` slots them into the record's tab order.
 */
export const buildOwnTabs = (ctx) => {
  const { t, tc, record, moduleName, approver, isTicket, isAsset } = ctx
  return [
    {
      id: 'work',
      icon: 'conversation',
      name: tc('comment', 2),
      component: ConversationContainerV2,
      renderKey: `work-${ctx.conversationRenderCount}`,
      // Same thread the approval card's comment drawer shows (approval-stage.vue); no
      // requester side to split it by.
      props: {
        moduleName: Constants.APPROVAL_STAGE,
        resourceId: approver.stageId,
        disabled: approver.archived,
        parentModuleName: moduleName,
        allowedTypes: ['comment_on_approval'],
        audienceFilter: false,
        emptyTitle: t('no_comments_yet'),
        emptySubtitle: t('no_comments_yet_subtitle'),
      },
    },
    moduleName === Constants.PROBLEM && {
      id: 'analysis',
      icon: 'in_review',
      name: tc('analysis', 2),
      component: ProblemAnalysisTab,
      props: { resource: record, disabled: true },
    },
    // Every problem approver saw the solution inside Analysis before the problem page
    // split it out, so it stays an own tab rather than following the mirror rules.
    moduleName === Constants.PROBLEM && {
      id: 'resolution',
      icon: 'resolution',
      name: t('resolution'),
      component: ResolutionTab,
      props: { resourceId: record.id, resource: record, moduleName, disabled: true },
    },
    [Constants.CHANGE, Constants.RELEASE].includes(moduleName) && {
      id: 'planning',
      icon: 'planning',
      name: tc('planning', 2),
      component: ChangeActivityTab,
      props: { resource: record, disabled: true, changeStage: ctx.changeStage, moduleName },
    },
    isTicket &&
      record.serviceCatalogId && {
        id: 'request_information',
        icon: 'request_information',
        name: t('request_information'),
        component: RequestInformationTab,
        props: { resource: record, disabled: true, isApproval: true },
      },
    moduleName === Constants.PURCHASE && {
      id: 'purchase_detail',
      icon: 'info_circle',
      name: t('purchase_details'),
      component: PurchaseDetailTab,
      props: { resource: record, priceCustomFields: ctx.priceCustomFields, disabled: true },
    },
    {
      id: 'approval',
      icon: 'approval',
      name: t('approval'),
      component: ApprovalContainer,
      renderKey: `approval-${ctx.approvalContainerKey}`,
      props: {
        moduleName,
        resourceId: moduleName === Constants.ASSET_MOVEMENT ? approver.parentResourceId : record.id,
        resource: record,
        disabled: true,
      },
    },
    moduleName === Constants.ASSET_MOVEMENT && {
      id: 'asset',
      icon: 'asset',
      name: t('asset'),
      component: AssetTab,
      props: { resource: record, resourceId: record.id, disabled: true, isApproval: true },
    },
    // Hidden while empty, as every details screen does; approvers cannot add one.
    (isTicket || isAsset || moduleName === Constants.PURCHASE) &&
      ctx.relationCount > 0 && {
        id: 'relation',
        icon: 'relation',
        name: tc('relation', 2),
        component: RelationContainer,
        props: {
          moduleName: isAsset && moduleName !== Constants.CMDB ? Constants.ASSET : moduleName,
          resource: record,
          resourceId: record.id,
          disabled: true,
          isApproval: true,
          subModuleName: isAsset ? moduleName : undefined,
        },
        listeners: ctx.relationListeners,
      },
    isAsset &&
      approver.makerCheckerApproval && {
        id: 'asset_update',
        icon: 'asset',
        name: t('asset_update'),
        component: ApprovalAssetUpdateData,
        props: { stageId: approver.approvalId },
      },
  ].filter(Boolean)
}
