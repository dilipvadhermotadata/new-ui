import { describe, it, expect, vi } from 'vitest'

const { stub } = vi.hoisted(() => ({
  stub: (name) => ({ default: { name, template: '<div />' } }),
}))

vi.mock('@components/conversation/v2/conversation-container-v2.vue', () =>
  stub('ConversationContainerV2')
)
vi.mock('@components/task/task-container.vue', () => stub('TaskContainer'))
vi.mock('@components/worklog/worklog-container.vue', () => stub('WorkLogContainer'))
vi.mock('@components/audit/audit-container.vue', () => stub('AuditContainer'))
vi.mock('@components/sla-history/sla-history-tab.vue', () => stub('SlaHistoryTab'))
vi.mock('@components/email-notification/email-notification-container.vue', () =>
  stub('EmailNotificationContainer')
)
vi.mock('@components/signature/signature-container.vue', () => stub('SignatureContainer'))
vi.mock('@components/integration/integration-container.vue', () => stub('IntegrationContainer'))
vi.mock('@/modules/purchase/components/settlement-tab/settlements-tab.vue', () =>
  stub('SettlementsTab')
)
vi.mock('@components/notes/notes-container.vue', () => stub('NoteContainer'))
vi.mock(
  '@/modules/asset-management/components/asset-movement-detail/asset-movement-tabs/vendor-tab.vue',
  () => stub('VendorTab')
)
vi.mock('@components/approval/approval-container.vue', () => stub('ApprovalContainer'))
vi.mock('@components/approval/components/approval-asset-update-data.vue', () =>
  stub('ApprovalAssetUpdateData')
)
vi.mock('@components/relation/relation-container.vue', () => stub('RelationContainer'))
vi.mock('@modules/ticket/components/request-information-tab.vue', () =>
  stub('RequestInformationTab')
)
vi.mock('@modules/ticket/components/problem-analysis-tab.vue', () => stub('ProblemAnalysisTab'))
vi.mock('@modules/ticket/components/detail/resolution-tab.vue', () => stub('ResolutionTab'))
vi.mock('@modules/ticket/components/change-activity-tab.vue', () => stub('ChangeActivityTab'))
vi.mock('@/modules/asset-management/components/asset-movement/asset-list.vue', () =>
  stub('AssetTab')
)
vi.mock('@/modules/purchase/components/purchase-detail-tab.vue', () => stub('PurchaseDetailTab'))
vi.mock('@modules/support-portal/components/linked-asset-tab/relation-container.vue', () =>
  stub('LinkedAssetTab')
)
vi.mock('@modules/purchase/config', () => ({ default: { translationKey: 'purchase-module' } }))

import {
  TAB_GROUP,
  MIRRORED_ASSET_MODULES,
  getApprovalTabGroup,
  orderApprovalTabs,
  buildMirroredTabs,
  buildPortalMirroredTabs,
  buildOwnTabs,
  getRuleHiddenApprovalTabIds,
} from '../approval-detail-tabs'

const ids = (tabs) => tabs.map((tab) => tab.id)
const tab = (id, extra = {}) => ({ id, name: id, ...extra })

const makeCtx = (overrides = {}) => ({
  t: (key) => `t:${key}`,
  tc: (key) => `tc:${key}`,
  record: { id: 7, groupId: 3, createdAt: 100, watcher: { emails: [] } },
  moduleName: 'request',
  isRequest: true,
  isChangeOrRelease: false,
  canViewTask: true,
  hasSignature: false,
  signatureModuleName: 'request',
  showSettlements: false,
  assetTabState: {},
  ...overrides,
})

describe('getApprovalTabGroup', () => {
  it.each([
    ['request', TAB_GROUP.TICKET],
    ['problem', TAB_GROUP.TICKET],
    ['change', TAB_GROUP.TICKET],
    ['release', TAB_GROUP.TICKET],
    ['asset', TAB_GROUP.ASSET],
    ['asset_hardware', TAB_GROUP.ASSET],
    ['asset_non_it', TAB_GROUP.ASSET],
    ['asset_consumable', TAB_GROUP.ASSET],
    ['asset_field_transition_history', TAB_GROUP.ASSET],
    ['cmdb', TAB_GROUP.ASSET],
    ['purchase', TAB_GROUP.PURCHASE],
    ['asset_movement', TAB_GROUP.ASSET_MOVEMENT],
  ])('maps %s to %s', (moduleName, group) => {
    expect(getApprovalTabGroup(moduleName)).toBe(group)
  })

  it('returns undefined for modules without a mirrored tab group', () => {
    expect(getApprovalTabGroup('knowledge')).toBeUndefined()
    expect(getApprovalTabGroup(undefined)).toBeUndefined()
  })

  it('mirrors only hardware, non-IT and CMDB asset approvals', () => {
    expect(MIRRORED_ASSET_MODULES).toEqual(['asset_hardware', 'asset_non_it', 'cmdb'])
  })
})

describe('orderApprovalTabs', () => {
  it('orders ticket tabs by the ticket details screen and skips unknown ids', () => {
    const screen = [tab('approval'), tab('work'), tab('relation'), tab('request_information')]
    const mirrored = [tab('activity'), tab('ticket_work'), tab('task'), tab('unknown')]
    expect(ids(orderApprovalTabs(TAB_GROUP.TICKET, screen, mirrored))).toEqual([
      'work',
      'ticket_work',
      'task',
      'request_information',
      'approval',
      'relation',
      'activity',
    ])
  })

  it('orders purchase tabs by the purchase details screen', () => {
    const screen = [tab('relation'), tab('approval'), tab('purchase_detail'), tab('work')]
    const mirrored = [tab('email_notification'), tab('settlements'), tab('ticket_work')]
    expect(ids(orderApprovalTabs(TAB_GROUP.PURCHASE, screen, mirrored))).toEqual([
      'work',
      'purchase_detail',
      'ticket_work',
      'approval',
      'settlements',
      'relation',
      'email_notification',
    ])
  })

  it('orders asset movement tabs by the asset movement details screen', () => {
    const screen = [tab('asset'), tab('approval'), tab('work')]
    const mirrored = [tab('activity'), tab('note'), tab('vendor')]
    expect(ids(orderApprovalTabs(TAB_GROUP.ASSET_MOVEMENT, screen, mirrored))).toEqual([
      'work',
      'approval',
      'asset',
      'vendor',
      'note',
      'activity',
    ])
  })

  it('falls back to work and approval for an unknown group', () => {
    const screen = [tab('approval'), tab('relation'), tab('work')]
    expect(ids(orderApprovalTabs(undefined, screen, []))).toEqual(['work', 'approval'])
  })

  it('prefers the screen tab when a mirrored tab shares its id', () => {
    const own = tab('approval', { name: 'own' })
    const [, approval] = orderApprovalTabs(TAB_GROUP.TICKET, [tab('work'), own], [tab('approval')])
    expect(approval).toBe(own)
  })

  describe('asset group', () => {
    const screen = [
      tab('asset_update'),
      tab('relation'),
      tab('approval'),
      tab('custom_field'),
      tab('work'),
    ]

    it('keeps the asset screen order and swaps its Approval and Linked Events slots', () => {
      const assetTabs = [tab('property'), tab('approval'), tab('software'), tab('linked_events')]
      const ordered = orderApprovalTabs(TAB_GROUP.ASSET, screen, assetTabs)
      expect(ids(ordered)).toEqual([
        'work',
        'custom_field',
        'property',
        'approval',
        'software',
        'relation',
        'asset_update',
      ])
      expect(ordered[3]).toBe(screen[2])
    })

    it('appends Approval and Relations when the asset screen has no slot for them', () => {
      const ordered = orderApprovalTabs(TAB_GROUP.ASSET, screen, [tab('property')])
      expect(ids(ordered)).toEqual([
        'work',
        'custom_field',
        'property',
        'approval',
        'relation',
        'asset_update',
      ])
    })

    it('drops own tabs this screen does not show', () => {
      const ordered = orderApprovalTabs(
        TAB_GROUP.ASSET,
        [tab('work'), tab('approval')],
        [tab('linked_events')]
      )
      expect(ids(ordered)).toEqual(['work', 'approval'])
    })
  })
})

describe('buildMirroredTabs', () => {
  it('returns no tabs for an unknown group', () => {
    expect(buildMirroredTabs(undefined, makeCtx())).toEqual([])
  })

  describe('ticket group', () => {
    it('builds request tabs as read-only', () => {
      const tabs = buildMirroredTabs(TAB_GROUP.TICKET, makeCtx())
      expect(ids(tabs)).toEqual(['ticket_work', 'task', 'activity', 'resolution'])
      const work = tabs[0]
      expect(work.name).toBe('tc:conversation')
      expect(work.icon).toBe('work')
      expect(work.component.name).toBe('ConversationContainerV2')
      expect(work.props).toMatchObject({
        resourceId: 7,
        moduleName: 'request',
        usePrivateIndicator: true,
        disabled: true,
        isDeletable: false,
      })
      expect(tabs.find((t) => t.id === 'activity').props).toEqual({
        resourceId: 7,
        moduleName: 'request',
        createdAt: 100,
      })
    })

    it('leaves out the tabs the ticket details screen moved into its sidebar', () => {
      const tabs = buildMirroredTabs(TAB_GROUP.TICKET, makeCtx())
      ;['sla_history', 'work_log', 'email_notification', 'similarity'].forEach((id) =>
        expect(ids(tabs)).not.toContain(id)
      )
    })

    it('names the change/release work tab Collaboration without a private indicator', () => {
      const [work] = buildMirroredTabs(
        TAB_GROUP.TICKET,
        makeCtx({ moduleName: 'change', isRequest: false, isChangeOrRelease: true })
      )
      expect(work.name).toBe('tc:collaboration')
      expect(work.props.usePrivateIndicator).toBe(false)
    })

    it('mirrors the problem conversation read-only, leaving Resolution to the screen', () => {
      const tabs = buildMirroredTabs(
        TAB_GROUP.TICKET,
        makeCtx({ moduleName: 'problem', isRequest: false })
      )
      const work = tabs.find((t) => t.id === 'ticket_work')
      expect(work.name).toBe('tc:conversation')
      expect(work.props.usePrivateIndicator).toBe(false)
      expect(ids(tabs)).not.toContain('resolution')
    })

    it('gives change and release no resolution tab', () => {
      const tabs = buildMirroredTabs(
        TAB_GROUP.TICKET,
        makeCtx({ moduleName: 'change', isRequest: false, isChangeOrRelease: true })
      )
      expect(ids(tabs)).not.toContain('resolution')
    })

    it('omits the task tab without task permission', () => {
      const tabs = buildMirroredTabs(TAB_GROUP.TICKET, makeCtx({ canViewTask: false }))
      expect(ids(tabs)).not.toContain('task')
    })

    it('adds signature and integration tabs when enabled', () => {
      const tabs = buildMirroredTabs(
        TAB_GROUP.TICKET,
        makeCtx({
          hasSignature: true,
          signatureModuleName: 'service_catalog',
          record: { id: 7, showIntegrationTab: true },
        })
      )
      expect(ids(tabs)).toEqual(expect.arrayContaining(['signature', 'integration']))
      expect(tabs.find((t) => t.id === 'signature').props).toMatchObject({
        moduleName: 'service_catalog',
        disabled: true,
      })
    })

    it('shows the integration tab only for requests', () => {
      const tabs = buildMirroredTabs(
        TAB_GROUP.TICKET,
        makeCtx({
          moduleName: 'change',
          isRequest: false,
          isChangeOrRelease: true,
          record: { id: 7, showIntegrationTab: true },
        })
      )
      expect(ids(tabs)).not.toContain('integration')
    })
  })

  describe('purchase group', () => {
    const purchaseCtx = (overrides) =>
      makeCtx({ moduleName: 'purchase', isRequest: false, ...overrides })

    it('builds collaboration and audit tabs, leaving notifications to the sidebar', () => {
      const tabs = buildMirroredTabs(TAB_GROUP.PURCHASE, purchaseCtx())
      expect(ids(tabs)).toEqual(['ticket_work', 'activity'])
      expect(tabs[0].name).toBe('tc:collaboration')
      expect(tabs[1].props).toEqual({ resourceId: 7, moduleName: 'purchase' })
    })

    it('adds settlements and signature tabs when enabled', () => {
      const tabs = buildMirroredTabs(
        TAB_GROUP.PURCHASE,
        purchaseCtx({ showSettlements: true, hasSignature: true, signatureModuleName: 'purchase' })
      )
      expect(ids(tabs)).toEqual(['ticket_work', 'settlements', 'signature', 'activity'])
      expect(tabs[1].name).toBe('tc:purchase-module.settlements')
    })
  })

  describe('asset movement group', () => {
    it('names the vendor tab Vendor for non-transfer movements', () => {
      const tabs = buildMirroredTabs(
        TAB_GROUP.ASSET_MOVEMENT,
        makeCtx({ moduleName: 'asset_movement', record: { id: 9, movementType: 'repair' } })
      )
      expect(ids(tabs)).toEqual(['vendor', 'note', 'activity'])
      expect(tabs[0].name).toBe('tc:vendor')
      expect(tabs[1].props).toEqual({ resourceId: 9, moduleName: 'asset_movement', disabled: true })
    })

    it('names the vendor tab Address for asset transfers', () => {
      const [vendor] = buildMirroredTabs(
        TAB_GROUP.ASSET_MOVEMENT,
        makeCtx({ record: { id: 9, movementType: 'asset_transfer' } })
      )
      expect(vendor.name).toBe('tc:address')
    })
  })

  describe('asset group', () => {
    const component = { name: 'PropertyTab' }

    it('returns no tabs before the asset screen reports any', () => {
      expect(buildMirroredTabs(TAB_GROUP.ASSET, makeCtx({ assetTabState: {} }))).toEqual([])
    })

    it('copies enabled asset tabs as read-only with forwarded rule state and listeners', async () => {
      const singleFieldRulesStateFn = vi.fn()
      const onPropertyTabDataBlank = vi.fn()
      const tabs = buildMirroredTabs(
        TAB_GROUP.ASSET,
        makeCtx({
          moduleName: 'asset_hardware',
          assetTabState: {
            tabs: [
              {
                id: 'property',
                name: 'Property',
                component,
                componentProps: { alwaysEditable: true, fields: ['a'] },
              },
              { id: 'software', name: 'Software', component, disabled: true },
              {
                id: 'components',
                name: 'Components',
                component,
                componentProps: { moduleName: 'cmdb' },
              },
            ],
            singleFieldRulesStateFn,
            onPropertyTabDataBlank,
          },
        })
      )
      expect(ids(tabs)).toEqual(['property', 'components'])
      const [property, components] = tabs
      expect(property).toMatchObject({ icon: 'property', name: 'Property', component })
      expect(property.props).toMatchObject({
        resourceId: 7,
        moduleName: 'asset_hardware',
        fields: ['a'],
        singleFieldRulesStateFn,
        disabled: true,
      })
      expect(property.props).not.toHaveProperty('alwaysEditable')
      await expect(property.props.updateApi()).resolves.toBeUndefined()
      expect(property.listeners).toEqual({ 'property-tab-data-blank': onPropertyTabDataBlank })
      expect(components.props.moduleName).toBe('cmdb')
    })

    it('attaches no listeners without a property-tab-data-blank handler', () => {
      const [property] = buildMirroredTabs(
        TAB_GROUP.ASSET,
        makeCtx({ assetTabState: { tabs: [{ id: 'property', name: 'Property', component }] } })
      )
      expect(property.listeners).toEqual({})
    })
  })
})

const makeOwnCtx = (overrides = {}) => ({
  t: (key) => `t:${key}`,
  tc: (key) => `tc:${key}`,
  record: { id: 7 },
  moduleName: 'request',
  approver: { stageId: 55, archived: false, approvalId: 9, parentResourceId: 71 },
  isTicket: true,
  isAsset: false,
  changeStage: undefined,
  priceCustomFields: [],
  relationCount: 0,
  conversationRenderCount: 1,
  approvalContainerKey: 0,
  relationListeners: {},
  ...overrides,
})

describe('buildOwnTabs', () => {
  it('builds only the conversation and approval tabs for a record with no extras', () => {
    const tabs = buildOwnTabs(makeOwnCtx({ moduleName: 'knowledge', isTicket: false }))
    expect(ids(tabs)).toEqual(['work', 'approval'])
  })

  describe('conversation tab', () => {
    it('targets the approval stage rather than the record, and follows the approver', () => {
      const [work] = buildOwnTabs(
        makeOwnCtx({ approver: { stageId: 55, archived: true }, conversationRenderCount: 4 })
      )
      expect(work).toMatchObject({
        id: 'work',
        icon: 'conversation',
        name: 'tc:comment',
        renderKey: 'work-4',
      })
      expect(work.component.name).toBe('ConversationContainerV2')
      expect(work.props.allowedTypes).toEqual(['comment_on_approval'])
      expect(work.props.autoOpenEditor).toBeUndefined()
      expect(work.props).toMatchObject({
        audienceFilter: false,
        emptyTitle: 't:no_comments_yet',
        emptySubtitle: 't:no_comments_yet_subtitle',
      })
      expect(work.props).toMatchObject({
        moduleName: 'approval_stage',
        resourceId: 55,
        disabled: true,
        parentModuleName: 'request',
      })
    })
  })

  describe('module-specific tabs', () => {
    it('adds Analysis for a problem only', () => {
      expect(ids(buildOwnTabs(makeOwnCtx({ moduleName: 'problem' })))).toContain('analysis')
      expect(ids(buildOwnTabs(makeOwnCtx()))).not.toContain('analysis')
    })

    // Portal and out-of-scope approvers get no mirrored tabs, so Resolution is the screen's own.
    it('keeps the problem resolution as an own tab', () => {
      const resolution = buildOwnTabs(makeOwnCtx({ moduleName: 'problem' })).find(
        (t) => t.id === 'resolution'
      )
      expect(resolution.component.name).toBe('ResolutionTab')
      expect(resolution.props).toEqual({
        resourceId: 7,
        resource: { id: 7 },
        moduleName: 'problem',
        disabled: true,
      })
      expect(ids(buildOwnTabs(makeOwnCtx()))).not.toContain('resolution')
    })

    it.each(['change', 'release'])('adds Planning carrying the stage for %s', (moduleName) => {
      const tabs = buildOwnTabs(makeOwnCtx({ moduleName, changeStage: 'approval' }))
      const planning = tabs.find((t) => t.id === 'planning')
      expect(planning).toMatchObject({ icon: 'planning', name: 'tc:planning' })
      expect(planning.props).toMatchObject({ disabled: true, changeStage: 'approval', moduleName })
    })

    it('adds Request Information only for a ticket raised from a catalog item', () => {
      const withCatalog = makeOwnCtx({ record: { id: 7, serviceCatalogId: 3 } })
      expect(ids(buildOwnTabs(withCatalog))).toContain('request_information')
      expect(ids(buildOwnTabs(makeOwnCtx()))).not.toContain('request_information')
      expect(ids(buildOwnTabs({ ...withCatalog, isTicket: false }))).not.toContain(
        'request_information'
      )
    })

    it('adds Purchase Details carrying the price fields', () => {
      const priceCustomFields = [{ id: 1 }]
      const tabs = buildOwnTabs(
        makeOwnCtx({ moduleName: 'purchase', isTicket: false, priceCustomFields })
      )
      const purchase = tabs.find((t) => t.id === 'purchase_detail')
      expect(purchase).toMatchObject({ icon: 'info_circle', name: 't:purchase_details' })
      expect(purchase.props).toMatchObject({ priceCustomFields, disabled: true })
    })

    it('adds the Asset tab for an asset movement', () => {
      const tabs = buildOwnTabs(makeOwnCtx({ moduleName: 'asset_movement', isTicket: false }))
      expect(ids(tabs)).toContain('asset')
    })

    it('adds Asset Update only for a maker-checker asset approval', () => {
      const asset = { moduleName: 'asset_hardware', isTicket: false, isAsset: true }
      const tabs = buildOwnTabs(
        makeOwnCtx({
          ...asset,
          approver: { stageId: 55, approvalId: 9, makerCheckerApproval: true },
        })
      )
      const update = tabs.find((t) => t.id === 'asset_update')
      expect(update).toMatchObject({ name: 't:asset_update' })
      expect(update.props).toEqual({ stageId: 9 })
      expect(ids(buildOwnTabs(makeOwnCtx(asset)))).not.toContain('asset_update')
    })
  })

  describe('approval tab', () => {
    it('uses the record id and the container render key', () => {
      const tabs = buildOwnTabs(makeOwnCtx({ approvalContainerKey: 2 }))
      const approval = tabs.find((t) => t.id === 'approval')
      expect(approval).toMatchObject({ name: 't:approval', renderKey: 'approval-2' })
      expect(approval.props).toMatchObject({ moduleName: 'request', resourceId: 7, disabled: true })
    })

    // An asset movement approval hangs off the parent record, not the loaded one.
    it('uses the parent resource id for an asset movement', () => {
      const tabs = buildOwnTabs(makeOwnCtx({ moduleName: 'asset_movement', isTicket: false }))
      expect(tabs.find((t) => t.id === 'approval').props.resourceId).toBe(71)
    })
  })

  describe('relations tab', () => {
    it('is hidden while the record has no relations', () => {
      expect(ids(buildOwnTabs(makeOwnCtx({ relationCount: 0 })))).not.toContain('relation')
    })

    it('shows no count badge and keeps the screen listeners', () => {
      const relationListeners = { 'relation-added': () => {} }
      const tabs = buildOwnTabs(makeOwnCtx({ relationCount: 3, relationListeners }))
      const relation = tabs.find((tab) => tab.id === 'relation')
      expect(relation.name).toBe('tc:relation')
      expect(relation.count).toBeUndefined()
      expect(relation.listeners).toBe(relationListeners)
      expect(relation.props).toMatchObject({
        moduleName: 'request',
        disabled: true,
        isApproval: true,
      })
      expect(relation.props.subModuleName).toBeUndefined()
    })

    it('rolls asset types up to the asset module and keeps the type as sub-module', () => {
      const tabs = buildOwnTabs(
        makeOwnCtx({
          moduleName: 'asset_hardware',
          isTicket: false,
          isAsset: true,
          relationCount: 1,
        })
      )
      expect(tabs.find((t) => t.id === 'relation').props).toMatchObject({
        moduleName: 'asset',
        subModuleName: 'asset_hardware',
      })
    })

    it('leaves CMDB as its own module', () => {
      const tabs = buildOwnTabs(
        makeOwnCtx({ moduleName: 'cmdb', isTicket: false, isAsset: true, relationCount: 1 })
      )
      expect(tabs.find((t) => t.id === 'relation').props).toMatchObject({
        moduleName: 'cmdb',
        subModuleName: 'cmdb',
      })
    })

    it('is left out for modules that have no relations', () => {
      expect(
        ids(buildOwnTabs(makeOwnCtx({ moduleName: 'knowledge', isTicket: false })))
      ).not.toContain('relation')
    })
  })
})

describe('buildPortalMirroredTabs', () => {
  const portalCtx = (overrides = {}) =>
    makeCtx({
      canLinkAsset: false,
      canLinkCi: false,
      showAuditTrail: false,
      ...overrides,
    })

  describe('request', () => {
    it('mirrors nothing when every portal flag is off', () => {
      expect(buildPortalMirroredTabs(portalCtx())).toEqual([])
    })

    it('mirrors linked assets, linked CIs, signatures and audit trail when allowed', () => {
      const tabs = buildPortalMirroredTabs(
        portalCtx({ canLinkAsset: true, canLinkCi: true, hasSignature: true, showAuditTrail: true })
      )
      expect(ids(tabs)).toEqual(['linked_asset', 'linked_ci', 'signature', 'activity'])
    })

    it('renders linked assets and CIs read-only with the right module', () => {
      const [asset, ci] = buildPortalMirroredTabs(
        portalCtx({
          canLinkAsset: true,
          canLinkCi: true,
          record: { id: 7, serviceCatalogId: 4 },
        })
      )
      expect(asset.component.name).toBe('LinkedAssetTab')
      expect(asset.name).toBe('tc:linked_asset')
      expect(asset.props).toMatchObject({
        moduleName: 'asset',
        resourceId: 7,
        disabled: true,
        serviceCatalogId: 4,
      })
      expect(ci.props).toMatchObject({ moduleName: 'cmdb', disabled: true })
    })

    it('passes createdAt to the audit trail', () => {
      const [audit] = buildPortalMirroredTabs(portalCtx({ showAuditTrail: true }))
      expect(audit.props).toEqual({ resourceId: 7, moduleName: 'request', createdAt: 100 })
    })
  })

  describe('change', () => {
    const changeCtx = (overrides = {}) =>
      portalCtx({ moduleName: 'change', isRequest: false, ...overrides })

    it('mirrors the portal change details tabs read-only', () => {
      const tabs = buildPortalMirroredTabs(changeCtx({ hasSignature: true }))
      expect(ids(tabs)).toEqual(['ticket_work', 'task', 'signature'])
      tabs.forEach((tab) => expect(tab.props.disabled).toBe(true))
    })

    it('shows collaborate notes in the collaboration tab', () => {
      const [collaboration] = buildPortalMirroredTabs(changeCtx())
      expect(collaboration.name).toBe('tc:collaboration')
      expect(collaboration.props.allowedTypes).toEqual(['note', 'collaborate'])
    })

    it('ignores request-only link flags', () => {
      const tabs = buildPortalMirroredTabs(changeCtx({ canLinkAsset: true, showAuditTrail: true }))
      expect(ids(tabs)).not.toContain('linked_asset')
      expect(ids(tabs)).not.toContain('activity')
    })
  })

  it('slots portal request tabs into the portal details order', () => {
    const mirrored = buildPortalMirroredTabs(
      portalCtx({ canLinkAsset: true, canLinkCi: true, hasSignature: true, showAuditTrail: true })
    )
    const own = [tab('work'), tab('request_information'), tab('approval'), tab('relation')]
    expect(ids(orderApprovalTabs(TAB_GROUP.TICKET, own, mirrored))).toEqual([
      'work',
      'linked_asset',
      'linked_ci',
      'request_information',
      'approval',
      'signature',
      'relation',
      'activity',
    ])
  })
})

describe('getRuleHiddenApprovalTabIds', () => {
  it('maps the ticket work tab to its mirror, never to the approval comments tab', () => {
    expect(getRuleHiddenApprovalTabIds(['work'], 'request')).toEqual(['ticket_work'])
    expect(getRuleHiddenApprovalTabIds(['work'], 'change')).toEqual(['ticket_work'])
    expect(getRuleHiddenApprovalTabIds(['work'], 'problem')).toEqual(['analysis'])
  })

  it('maps planning and relation to this screen ids', () => {
    expect(getRuleHiddenApprovalTabIds(['change_activity'], 'change')).toEqual(['planning'])
    expect(getRuleHiddenApprovalTabIds(['relation'], 'request')).toEqual([
      'relation',
      'linked_asset',
      'linked_ci',
    ])
  })

  it('passes other ids through and tolerates no input', () => {
    expect(getRuleHiddenApprovalTabIds(['approval', 'activity'], 'request')).toEqual([
      'approval',
      'activity',
    ])
    expect(getRuleHiddenApprovalTabIds(undefined, 'request')).toEqual([])
  })
})
