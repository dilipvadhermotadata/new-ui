const providerTypeDetailsMap = {
  docusign: 'DocusignProviderDetails',
}

export const REFERENCE_USER_ROLES = {
  department_head: 'Department Head',
  requester_manager: 'Requester Manager',
  assignee_manager: 'Assignee Manager',
}

export function transformProvider(data) {
  const providerDetails = data.providerDetails || {}
  return {
    id: data.id,
    name: data.name,
    description: data.description,
    provider: data.providerType,
    userId: providerDetails.userId,
    apiAccountId: providerDetails.accountId,
    integrationKey: providerDetails.integrationKey || '',
    rsaPrivateKey: providerDetails.rsaPrivateKey || '',
    enabled: data.enabled !== false,
  }
}

export function transformProviderForServer(data) {
  const providerType = data.provider || ''
  return {
    id: data.id,
    name: data.name,
    description: data.description,
    providerType: data.provider,
    enabled: data.enabled,
    providerDetails: {
      type: providerTypeDetailsMap[providerType] || providerType,
      userId: data.userId,
      accountId: data.apiAccountId,
      integrationKey: data.integrationKey || '',
      rsaPrivateKey: data.rsaPrivateKey || '',
    },
  }
}

const REF_MODEL_TO_MODULE = {
  REQUEST: 'request',
  SERVICE_CATALOG: 'service_catalog',
  CHANGE: 'change',
  PURCHASE: 'purchase',
  CONTRACT: 'contract',
}
const MODULE_TO_REF_MODEL = {
  request: 'REQUEST',
  service_catalog: 'SERVICE_CATALOG',
  change: 'CHANGE',
  purchase: 'PURCHASE',
  contract: 'CONTRACT',
}

const DEFAULT_SIGNATURE_WIDTH = 150
const DEFAULT_SIGNATURE_HEIGHT = 60
const DEFAULT_SIGNER_COLOR = 'var(--neutral-light)'

/** Build document.fields from signers' signerTabConfigs so preview/edit shows signer box at saved position. */
export function buildFieldsFromSignerTabConfigs(signers) {
  if (!Array.isArray(signers)) return []
  const fields = []
  signers.forEach((signer) => {
    const tabs = signer.signerTabConfigs
    if (!Array.isArray(tabs) || tabs.length === 0) return
    const signerId = signer.id
    const signerName = signer.name ?? signer.signerName
    const signerAlias = signer.signerAlias || signerName
    const signerRole = signer.role ?? signerName
    tabs.forEach((tab, idx) => {
      const pageNumber = Number(tab.pageNumber ?? tab.page_number ?? 1)
      const pageIndex = Math.max(0, pageNumber - 1)
      fields.push({
        id: `field-${signerId}-${idx}-${Date.now()}`,
        signerId,
        signerName,
        signerAlias,
        signerRole,
        signerColor: DEFAULT_SIGNER_COLOR,
        x: Number(tab.xPosition ?? tab.x_position ?? 0),
        y: Number(tab.yPosition ?? tab.y_position ?? 0),
        pageIndex,
        width: DEFAULT_SIGNATURE_WIDTH,
        height: DEFAULT_SIGNATURE_HEIGHT,
      })
    })
  })
  return fields
}

function apiSignerToUi(apiSigner, index) {
  const order = apiSigner.signingOrder ?? index + 1
  const anchorString = apiSigner.anchorString ?? `signature_${order}`
  const role = `Signer ${order}`
  const signerTabConfigs = Array.isArray(apiSigner.signerTabConfigs)
    ? apiSigner.signerTabConfigs
    : undefined
  const base = {
    id: `signer-${order}-${index}-${Date.now()}`,
    type: apiSigner.type || 'ExternalUserSignerConfig',
    order,
    anchorString,
    role,
    expanded: true,
    ...(signerTabConfigs?.length ? { signerTabConfigs } : {}),
  }
  const signerAlias = apiSigner.signerAlias ?? ''
  if (apiSigner.type === 'SystemUserSignerConfig') {
    return { ...base, userId: apiSigner.userId, name: '', email: '', signerAlias }
  }
  if (apiSigner.type === 'ExternalUserSignerConfig') {
    return {
      ...base,
      name: apiSigner.signerName ?? '',
      email: apiSigner.signerEmail ?? '',
      signerAlias,
    }
  }
  if (apiSigner.type === 'ReferencedUserSignerConfig') {
    return { ...base, referenceUser: apiSigner.referenceUser, name: '', email: '', signerAlias }
  }
  if (apiSigner.type === 'CustomFieldSignerConfig') {
    return {
      ...base,
      value: apiSigner.value,
      customField: apiSigner.customField !== false,
      name: '',
      email: '',
      signerAlias,
    }
  }
  return {
    ...base,
    name: apiSigner.signerName ?? '',
    email: apiSigner.signerEmail ?? '',
    signerAlias,
  }
}

export function uiSignerToApi(uiSigner) {
  const signingOrder = uiSigner.order ?? uiSigner.signingOrder ?? 1
  const anchorString =
    (uiSigner.anchorString || `signature_${signingOrder}`)
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '_') || `signature_${signingOrder}`
  const type = uiSigner.type || 'ExternalUserSignerConfig'
  const out = { ...uiSigner }
  out.signingOrder = signingOrder
  delete out.order
  if (type === 'SystemUserSignerConfig') out.userId = uiSigner.userId
  else if (type === 'ExternalUserSignerConfig') {
    out.signerName = uiSigner.name ?? ''
    out.signerEmail = uiSigner.email ?? ''
  } else if (type === 'ReferencedUserSignerConfig') out.referenceUser = uiSigner.referenceUser
  else if (type === 'CustomFieldSignerConfig') {
    out.value = uiSigner.value
    out.customField = uiSigner.customField
  }
  return out
}

export function transformTemplate(data) {
  const refModel = data.refModel ?? data.ref_model
  const moduleVal = refModel
    ? (REF_MODEL_TO_MODULE[refModel] ?? data.module)
    : (data.module ?? 'request')
  const providerIdRaw = data.providerId ?? data.provider_id ?? data.provider
  const providerId =
    providerIdRaw != null && providerIdRaw !== ''
      ? Number(providerIdRaw) || providerIdRaw
      : undefined
  const base = {
    id: data.id,
    name: data.name,
    description: data.description ?? '',
    provider: providerId,
    providerId,
    module: moduleVal,
    refModel: refModel ?? MODULE_TO_REF_MODEL[moduleVal],
    serviceCatalogId: data.serviceCatalogId ?? data.service_catalog_id ?? 0,
    enabled: data.enabled !== false,
  }
  const documentContent = data.document?.content ?? data.documentContent ?? data.content ?? ''
  const documentFields = data.document?.fields ?? data.signatureFields ?? data.fields ?? []
  const apiSigners = data.signers ?? data.signerList ?? []
  const signers = Array.isArray(apiSigners) ? apiSigners.map((s, i) => apiSignerToUi(s, i)) : []
  const sequentialSend = data.sequentialSend !== false

  return {
    ...base,
    details: {
      id: base.id,
      name: base.name,
      description: base.description,
      module: base.module,
      provider: base.provider,
      providerId: base.providerId ?? base.provider,
      refModel: base.refModel,
      serviceCatalogId: base.serviceCatalogId,
    },
    document: {
      content: documentContent,
      fields: Array.isArray(documentFields) ? documentFields : [],
      file: data.document?.file ?? data.file ?? null,
    },
    signers,
    sequentialSend,
  }
}

/**
 * Transforms the get-template-by-id API response to the same UI shape as transformTemplate.
 * Get-by-id returns content and signers at top level (no nested document object).
 */
export function transformTemplateById(data) {
  if (!data || typeof data !== 'object') return null
  const refModel = data.refModel ?? data.ref_model
  const moduleVal = refModel
  const providerIdRaw = data.providerId ?? data.provider_id ?? data.provider
  const providerId =
    providerIdRaw != null && providerIdRaw !== ''
      ? Number(providerIdRaw) || providerIdRaw
      : undefined
  const base = {
    id: data.id,
    name: data.name,
    description: data.description ?? '',
    provider: providerId,
    providerId,
    module: moduleVal,
    refModel: refModel ?? MODULE_TO_REF_MODEL[moduleVal],
    serviceCatalogId: data.serviceCatalogId ?? data.service_catalog_id ?? 0,
    enabled: data.enabled !== false,
  }
  const documentContent = data.content ?? data.document?.content ?? data.documentContent ?? ''
  const apiSigners = data.signers ?? data.signerList ?? []
  const signers = Array.isArray(apiSigners) ? apiSigners.map((s, i) => apiSignerToUi(s, i)) : []
  const sequentialSend = data.sequentialSend !== false
  const documentFieldsFromApi = data.document?.fields ?? data.signatureFields ?? data.fields ?? []
  const fieldsFromSignerTabConfigs = buildFieldsFromSignerTabConfigs(signers)
  const documentFields =
    fieldsFromSignerTabConfigs.length > 0
      ? fieldsFromSignerTabConfigs
      : Array.isArray(documentFieldsFromApi)
        ? documentFieldsFromApi
        : []
  return {
    ...base,
    details: {
      id: base.id,
      name: base.name,
      description: base.description,
      module: base.module,
      provider: base.provider,
      providerId: base.providerId ?? base.provider,
      refModel: base.refModel,
      serviceCatalogId: base.serviceCatalogId,
    },
    document: {
      content: documentContent,
      fields: documentFields,
      file: data.document?.file ?? data.file ?? null,
    },
    signers,
    sequentialSend,
  }
}

export function getRefModelForPayload(refModelOrModule) {
  const upper = refModelOrModule?.toUpperCase?.()?.replace?.(/-/g, '_') || refModelOrModule
  return (
    REF_MODEL_TO_MODULE[upper] ??
    (typeof refModelOrModule === 'string'
      ? refModelOrModule.toLowerCase().replace(/_/g, '-')
      : 'request')
  )
}

export function transformSendSignatureRequestForServer(data) {
  if (!data || typeof data !== 'object') return data
  const template = data.template
  if (!template) return null
  const refId = data.refId ?? template.refId
  const signers = Array.isArray(data.signers) ? data.signers.map(uiSignerToApi) : []
  const refModel = getRefModelForPayload(template.refModel ?? 'request')
  return {
    content: template.document?.content ?? '',
    documentName: template.documentName ?? '',
    refId: refId != null ? Number(refId) : undefined,
    refModel,
    sequentialSend: data.sequentialSend !== false,
    signers,
    subject: template.subject ?? '',
    templateConfigId: template.templateConfigId ?? data.templateConfigId ?? template.id ?? null,
  }
}

export function transformTemplateForServer(data) {
  // For partial updates (e.g. toggle enabled), only send the provided fields
  const isPartialUpdate = !data.details && !data.document && !data.signers && !('name' in data)
  if (isPartialUpdate) {
    const result = {}
    if ('id' in data) result.id = data.id
    if ('enabled' in data) result.enabled = data.enabled
    return result
  }

  const details = data.details ?? data
  const result = {}

  if (data.id != null && data.id !== '') {
    const numId = Number(data.id)
    result.id = Number.isNaN(numId) ? data.id : numId
  }
  if (details.name != null) result.name = details.name
  result.description = details.description ?? ''
  const provider = details.providerId ?? details.provider
  result.providerId = provider != null && provider !== '' ? Number(provider) || provider : null
  // Payload refModel in lowercase (request, service-request, change, purchase, contract) using constants
  const refModelUpper = details.refModel ?? MODULE_TO_REF_MODEL[details.module] ?? 'REQUEST'
  result.refModel = getRefModelForPayload(refModelUpper)
  result.serviceCatalogId = Number(details.serviceCatalogId) || 0
  result.enabled = data.enabled !== false
  result.sequentialSend = data.sequentialSend !== false

  const doc = data.document ?? {}
  // Full HTML including signature tags (data-type="signature-field", class="signature-field-inline", etc.)
  result.content = doc.content != null ? String(doc.content) : ''

  const signers = data.signers ?? []
  result.signers = Array.isArray(signers) ? signers.map(uiSignerToApi) : []

  return result
}

export function transformTemplatePreview(data) {
  if (!data || typeof data !== 'object') return null
  const refModel = data.refModel ?? data.ref_model
  const moduleVal = refModel
    ? (REF_MODEL_TO_MODULE[refModel] ?? data.module)
    : (data.module ?? 'request')
  const content = data.content ?? data.document?.content ?? ''
  const apiSigners = data.signers ?? []
  const sequentialSend = data.sequentialSend !== false

  return {
    id: data.templateConfigId ?? data.id,
    templateConfigId: data.templateConfigId,
    name: data.name ?? data.subject ?? '',
    description: data.description ?? '',
    module: moduleVal,
    refModel: refModel ?? MODULE_TO_REF_MODEL[moduleVal],
    refId: data.refId,
    subject: data.subject,
    documentName: data.documentName ?? null,
    sequentialSend,
    details: {
      name: data.name ?? data.subject ?? '',
      description: data.description ?? '',
      module: moduleVal,
      refModel: refModel ?? MODULE_TO_REF_MODEL[moduleVal],
      refId: data.refId,
    },
    document: {
      content,
      fields: data.document?.fields ?? data.fields ?? [],
      file: data.document?.file ?? data.file ?? null,
    },
    signers: data.signers,
  }
}

export function parseFullPreviewHtml(html) {
  if (!html || typeof document === 'undefined') return null
  let str = (html || '').trim()
  if (!str.includes('positioned-signature-field') && !str.includes('pdf-content-wrapper'))
    return null
  str = str.replace(/\\"/g, '"')
  const div = document.createElement('div')
  div.innerHTML = str
  const contentInner = div.querySelector('.pdf-content-inner')
  const bodyContent = contentInner ? contentInner.innerHTML.trim() : ''
  const pages = div.querySelectorAll('.pdf-page')
  const fieldEls = div.querySelectorAll('.positioned-signature-field')
  const fields = []
  fieldEls.forEach((el, idx) => {
    const pageEl = el.closest('.pdf-page')
    let pageIndex = 0
    if (pageEl && pages.length) {
      const idxOfPage = Array.from(pages).indexOf(pageEl)
      if (idxOfPage >= 0) pageIndex = idxOfPage
    }
    const style = el.getAttribute('style') || ''
    const left = parseFloat(style.match(/left:\s*([\d.]+)px/)?.[1]) || 0
    const top = parseFloat(style.match(/top:\s*([\d.]+)px/)?.[1]) || 0
    const width = parseFloat(style.match(/width:\s*([\d.]+)px/)?.[1]) || 150
    const height = parseFloat(style.match(/height:\s*([\d.]+)px/)?.[1]) || 60
    let signerColor = '#3b82f6'
    const borderMatch = style.match(/border-color:\s*rgb\((\d+),\s*(\d+),\s*(\d+)\)/)
    if (borderMatch) {
      const [r, g, b] = [borderMatch[1], borderMatch[2], borderMatch[3]]
      signerColor =
        '#' + [r, g, b].map((x) => ('0' + parseInt(x, 10).toString(16)).slice(-2)).join('')
    } else {
      const hexMatch = style.match(/border-color:\s*#([0-9a-fA-F]{3,8})/)
      if (hexMatch) signerColor = '#' + hexMatch[1]
    }
    const anchorEl = el.querySelector('.docusign-anchor-text')
    const signerName = (anchorEl?.textContent ?? '').trim() || `Signer ${idx + 1}`
    fields.push({
      id: `field-${idx}-${Date.now()}`,
      pageIndex,
      x: left,
      y: top,
      width,
      height,
      signerName,
      signerColor,
      signerId: `signer-${idx + 1}`,
      signerRole: signerName,
    })
  })
  return { bodyContent, fields }
}

/**
 * Normalize an approval/envelope signer object coming from the backend so the
 * signer list (signature-signers-list.vue) can rely on a stable shape.
 * The timestamp column reads `signedTime`; the backend currently sends
 * `updatedTime`, so map it here (keeping the fallback for forward/backward
 * compatibility) instead of coupling the component to the raw backend key.
 */
export function transformSigner(data) {
  if (!data || typeof data !== 'object') return data
  return {
    ...data,
    signedTime: data.signedTime ?? data.updatedTime ?? null,
  }
}

export function transformSignatureRequest(data) {
  if (!data || typeof data !== 'object') return data
  const signers = Array.isArray(data.signers) ? data.signers.map(transformSigner) : []
  return {
    id: data.id,
    subject: data.subject ?? data.name ?? '',
    status: data.status ?? data.state ?? 'pending',
    createdAt: data.createdAt ?? data.created_at ?? data.createTime,
    documentName: data.documentName ?? data.document_name,
    ...data,
    signers,
  }
}
