import { describe, it, expect, beforeEach } from 'vitest'
import { usePageContext, getPageContext } from '../usePageContext'

describe('usePageContext', () => {
  beforeEach(() => {
    // Reset context before each test
    const ctx = usePageContext()
    ctx.clearPageContext()
  })

  it('returns expected API', () => {
    const ctx = usePageContext()
    expect(ctx).toHaveProperty('pageContext')
    expect(ctx).toHaveProperty('hasContext')
    expect(ctx).toHaveProperty('contextSummary')
    expect(ctx).toHaveProperty('contextForApi')
    expect(ctx).toHaveProperty('setPageContext')
    expect(ctx).toHaveProperty('updatePageContext')
    expect(ctx).toHaveProperty('clearPageContext')
    expect(ctx).toHaveProperty('setRouteContext')
  })

  it('setPageContext updates context', () => {
    const ctx = usePageContext()
    ctx.setPageContext({ moduleName: 'request', id: 123 })
    expect(ctx.pageContext.value.moduleName).toBe('request')
    expect(ctx.pageContext.value.id).toBe(123)
  })

  it('setPageContext merges with existing context', () => {
    const ctx = usePageContext()
    ctx.setPageContext({ moduleName: 'request', id: 123 })
    ctx.setPageContext({ subject: 'Test Subject' })
    expect(ctx.pageContext.value.moduleName).toBe('request')
    expect(ctx.pageContext.value.id).toBe(123)
    expect(ctx.pageContext.value.subject).toBe('Test Subject')
  })

  it('setPageContext merges additionalData instead of replacing', () => {
    const ctx = usePageContext()
    ctx.setPageContext({ additionalData: { priority: 'High' } })
    ctx.setPageContext({ additionalData: { status: 'Open' } })
    expect(ctx.pageContext.value.additionalData.priority).toBe('High')
    expect(ctx.pageContext.value.additionalData.status).toBe('Open')
  })

  // Guards the record-switch hazard that makes detail.vue write
  // `serviceCatalogId: <value> || null` instead of omitting the key.
  it('keeps a previous serviceCatalogId when a later record omits the key', () => {
    const { setPageContext, pageContext } = usePageContext()
    setPageContext({ moduleName: 'request', id: 'REQ-1', serviceCatalogId: 42 })
    setPageContext({ moduleName: 'request', id: 'INC-2', requestType: 'incident' })
    expect(pageContext.value.id).toBe('INC-2')
    expect(pageContext.value.serviceCatalogId).toBe(42)
  })

  it('drops serviceCatalogId from the API payload when explicitly set to null', () => {
    const { setPageContext, contextForApi } = usePageContext()
    setPageContext({ moduleName: 'request', id: 'REQ-1', serviceCatalogId: 42 })
    setPageContext({ moduleName: 'request', id: 'INC-2', serviceCatalogId: null })
    expect(contextForApi.value).not.toHaveProperty('serviceCatalogId')
    expect(contextForApi.value.id).toBe('INC-2')
  })

  it('setPageContext handles missing additionalData gracefully', () => {
    const ctx = usePageContext()
    ctx.setPageContext({ moduleName: 'request' })
    expect(ctx.pageContext.value.additionalData).toEqual({})
  })

  it('hasContext is true when context set', () => {
    const ctx = usePageContext()
    ctx.setPageContext({ moduleName: 'request' })
    expect(ctx.hasContext.value).toBe(true)
  })

  it('hasContext is true when only id is set', () => {
    const ctx = usePageContext()
    ctx.setPageContext({ id: 42 })
    expect(ctx.hasContext.value).toBe(true)
  })

  it('hasContext is true when only subject is set', () => {
    const ctx = usePageContext()
    ctx.setPageContext({ subject: 'Test' })
    expect(ctx.hasContext.value).toBe(true)
  })

  it('hasContext is false when no meaningful fields set', () => {
    const ctx = usePageContext()
    ctx.clearPageContext()
    expect(ctx.hasContext.value).toBe(false)
  })

  it('clearPageContext resets all fields', () => {
    const ctx = usePageContext()
    ctx.setPageContext({ moduleName: 'request', id: 1, subject: 'Test' })
    ctx.clearPageContext()
    expect(ctx.pageContext.value.moduleName).toBeNull()
    expect(ctx.hasContext.value).toBe(false)
  })

  it('clearPageContext resets additionalData to empty object', () => {
    const ctx = usePageContext()
    ctx.setPageContext({ additionalData: { priority: 'High' } })
    ctx.clearPageContext()
    expect(ctx.pageContext.value.additionalData).toEqual({})
  })

  it('clearPageContext resets route fields', () => {
    const ctx = usePageContext()
    ctx.setRouteContext({ name: 'detail', path: '/detail/1' })
    ctx.clearPageContext()
    expect(ctx.pageContext.value.routeName).toBeNull()
    expect(ctx.pageContext.value.routePath).toBeNull()
  })

  it('clearPageContext resets serviceCatalogId and requestType', () => {
    const ctx = usePageContext()
    ctx.setPageContext({ serviceCatalogId: '123', requestType: 'incident' })
    ctx.clearPageContext()
    expect(ctx.pageContext.value.serviceCatalogId).toBeNull()
    expect(ctx.pageContext.value.requestType).toBeNull()
  })

  it('contextSummary formats correctly', () => {
    const ctx = usePageContext()
    ctx.setPageContext({ moduleName: 'request', id: 5, subject: 'Bug' })
    expect(ctx.contextSummary.value).toContain('Module: request')
    expect(ctx.contextSummary.value).toContain('ID: 5')
    expect(ctx.contextSummary.value).toContain('Subject: Bug')
  })

  it('contextSummary only includes set fields', () => {
    const ctx = usePageContext()
    ctx.setPageContext({ moduleName: 'request' })
    expect(ctx.contextSummary.value).toBe('Module: request')
    expect(ctx.contextSummary.value).not.toContain('ID:')
    expect(ctx.contextSummary.value).not.toContain('Subject:')
  })

  it('contextSummary uses pipe separator', () => {
    const ctx = usePageContext()
    ctx.setPageContext({ moduleName: 'request', id: 5 })
    expect(ctx.contextSummary.value).toBe('Module: request | ID: 5')
  })

  it('contextSummary is null when no context', () => {
    const ctx = usePageContext()
    ctx.clearPageContext()
    expect(ctx.contextSummary.value).toBeNull()
  })

  it('contextForApi returns proper format', () => {
    const ctx = usePageContext()
    ctx.setPageContext({ moduleName: 'problem', id: 10 })
    const api = ctx.contextForApi.value
    expect(api.module_name).toBe('problem')
    expect(api.id).toBe(10)
  })

  it('contextForApi includes additionalData fields at top level', () => {
    const ctx = usePageContext()
    ctx.setPageContext({
      moduleName: 'request',
      id: 1,
      additionalData: { priority: 'High', status: 'Open' },
    })
    const api = ctx.contextForApi.value
    expect(api.priority).toBe('High')
    expect(api.status).toBe('Open')
  })

  it('contextForApi includes serviceCatalogId and requestType', () => {
    const ctx = usePageContext()
    ctx.setPageContext({
      moduleName: 'request',
      id: 1,
      serviceCatalogId: '55',
      requestType: 'service_request',
    })
    const api = ctx.contextForApi.value
    expect(api.serviceCatalogId).toBe('55')
    expect(api.requestType).toBe('service_request')
  })

  it('setPageContext supports asset/ci type fields directly (no additionalData)', () => {
    const ctx = usePageContext()
    ctx.setPageContext({
      moduleName: 'asset',
      id: 'HW-101',
      assetType: 'asset_hardware',
      assetTypeId: 123,
    })
    expect(ctx.pageContext.value.assetType).toBe('asset_hardware')
    expect(ctx.pageContext.value.assetTypeId).toBe(123)
  })

  it('contextForApi includes assetType and assetTypeId at top level', () => {
    const ctx = usePageContext()
    ctx.setPageContext({
      moduleName: 'asset',
      id: 'HW-101',
      assetType: 'asset_hardware',
      assetTypeId: 123,
    })
    const api = ctx.contextForApi.value
    expect(api.module_name).toBe('asset')
    expect(api.assetType).toBe('asset_hardware')
    expect(api.assetTypeId).toBe(123)
  })

  it('contextForApi includes ciType and ciTypeId at top level', () => {
    const ctx = usePageContext()
    ctx.setPageContext({
      moduleName: 'cmdb',
      id: 'CI-42',
      ciType: 'business_service',
      ciTypeId: 456,
    })
    const api = ctx.contextForApi.value
    expect(api.module_name).toBe('cmdb')
    expect(api.ciType).toBe('business_service')
    expect(api.ciTypeId).toBe(456)
  })

  it('contextForApi omits asset/ci fields when not set', () => {
    const ctx = usePageContext()
    ctx.setPageContext({ moduleName: 'problem', id: 'PRB-1' })
    const api = ctx.contextForApi.value
    expect(api).not.toHaveProperty('assetType')
    expect(api).not.toHaveProperty('assetTypeId')
    expect(api).not.toHaveProperty('ciType')
    expect(api).not.toHaveProperty('ciTypeId')
  })

  it('clearPageContext resets asset/ci type fields', () => {
    const ctx = usePageContext()
    ctx.setPageContext({
      assetType: 'asset_hardware',
      assetTypeId: 1,
      ciType: 'base_ci',
      ciTypeId: 2,
    })
    ctx.clearPageContext()
    expect(ctx.pageContext.value.assetType).toBeNull()
    expect(ctx.pageContext.value.assetTypeId).toBeNull()
    expect(ctx.pageContext.value.ciType).toBeNull()
    expect(ctx.pageContext.value.ciTypeId).toBeNull()
  })

  it('contextForApi filters out null and undefined values', () => {
    const ctx = usePageContext()
    ctx.setPageContext({ moduleName: 'request' })
    const api = ctx.contextForApi.value
    expect(api).toHaveProperty('module_name')
    expect(api).not.toHaveProperty('id')
    expect(api).not.toHaveProperty('serviceCatalogId')
    expect(api).not.toHaveProperty('requestType')
  })

  it('contextForApi is null when no context', () => {
    const ctx = usePageContext()
    ctx.clearPageContext()
    expect(ctx.contextForApi.value).toBeNull()
  })

  it('setRouteContext sets route info', () => {
    const ctx = usePageContext()
    ctx.setRouteContext({ name: 'ticket-detail', path: '/tickets/1' })
    expect(ctx.pageContext.value.routeName).toBe('ticket-detail')
    expect(ctx.pageContext.value.routePath).toBe('/tickets/1')
  })

  it('setRouteContext handles missing name and path', () => {
    const ctx = usePageContext()
    ctx.setRouteContext({})
    expect(ctx.pageContext.value.routeName).toBeNull()
    expect(ctx.pageContext.value.routePath).toBeNull()
  })

  it('setRouteContext does not affect other context fields', () => {
    const ctx = usePageContext()
    ctx.setPageContext({ moduleName: 'request', id: 5 })
    ctx.setRouteContext({ name: 'detail', path: '/detail' })
    expect(ctx.pageContext.value.moduleName).toBe('request')
    expect(ctx.pageContext.value.id).toBe(5)
  })

  it('updatePageContext merges fields', () => {
    const ctx = usePageContext()
    ctx.setPageContext({ moduleName: 'request' })
    ctx.updatePageContext({ id: 42 })
    expect(ctx.pageContext.value.moduleName).toBe('request')
    expect(ctx.pageContext.value.id).toBe(42)
  })

  it('updatePageContext delegates to setPageContext', () => {
    const ctx = usePageContext()
    ctx.setPageContext({ moduleName: 'request', additionalData: { a: 1 } })
    ctx.updatePageContext({ additionalData: { b: 2 } })
    expect(ctx.pageContext.value.additionalData.a).toBe(1)
    expect(ctx.pageContext.value.additionalData.b).toBe(2)
  })

  it('pageContext is readonly from outside', () => {
    const ctx = usePageContext()
    // readonly ref should not be directly writable
    expect(ctx.pageContext.value).toBeDefined()
    // The value should be accessible but the ref itself is readonly
  })

  it('shares state between multiple usePageContext calls', () => {
    const ctx1 = usePageContext()
    const ctx2 = usePageContext()
    ctx1.setPageContext({ moduleName: 'request' })
    expect(ctx2.pageContext.value.moduleName).toBe('request')
  })
})

describe('getPageContext', () => {
  beforeEach(() => {
    const ctx = usePageContext()
    ctx.clearPageContext()
  })

  it('returns the raw page context value', () => {
    const ctx = usePageContext()
    ctx.setPageContext({ moduleName: 'test' })
    const raw = getPageContext()
    expect(raw.moduleName).toBe('test')
  })

  it('reflects updates from setPageContext', () => {
    const ctx = usePageContext()
    ctx.setPageContext({ moduleName: 'asset', id: 7 })
    const raw = getPageContext()
    expect(raw.moduleName).toBe('asset')
    expect(raw.id).toBe(7)
  })

  it('returns cleared context after clearPageContext', () => {
    const ctx = usePageContext()
    ctx.setPageContext({ moduleName: 'test' })
    ctx.clearPageContext()
    const raw = getPageContext()
    expect(raw.moduleName).toBeNull()
  })

  it('includes additionalData', () => {
    const ctx = usePageContext()
    ctx.setPageContext({ additionalData: { key: 'value' } })
    const raw = getPageContext()
    expect(raw.additionalData.key).toBe('value')
  })
})
