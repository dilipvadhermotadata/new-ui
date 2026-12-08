// The three typed attachment slots a license carries, in the order the tab
// lists them. `tone` picks the DetailTagPill colour; a license file has no
// date of its own.
export const ATTACHMENT_TYPES = Object.freeze([
  {
    id: 'license_file',
    labelKey: 'license_file',
    fileLabelKey: 'license_file',
    attachmentKey: 'licenseAttachment',
    dateKey: null,
    dateLabelKey: null,
    tone: 'info',
    allowedExtensions: undefined,
  },
  {
    id: 'invoice',
    labelKey: 'invoice',
    fileLabelKey: 'invoice_file',
    attachmentKey: 'invoiceAttachment',
    dateKey: 'invoiceDate',
    dateLabelKey: 'invoice_date',
    tone: 'neutral',
    // As the legacy form restricted it.
    allowedExtensions: ['jpg', 'png', 'pdf'],
  },
  {
    id: 'purchase_order',
    labelKey: 'purchase_order',
    fileLabelKey: 'purchase_order_file',
    attachmentKey: 'purchaseOrderAttachment',
    dateKey: 'purchaseOrderDate',
    dateLabelKey: 'purchase_order_date',
    tone: 'warning',
    allowedExtensions: undefined,
  },
])

export const attachmentTypeById = (id) => ATTACHMENT_TYPES.find((type) => type.id === id)
