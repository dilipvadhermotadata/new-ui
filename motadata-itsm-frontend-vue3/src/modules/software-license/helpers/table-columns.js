import MaxBy from 'lodash/maxBy'
import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

export function getAvailableColumnsForTable(customFields = []) {
  const defaultColumns = [
    {
      name: __rootT('id'),
      key: 'name',
      default: true,
      minWidth: '100px',
      width: '100px',
      disabled: true,
      sortable: true,
      order: 1,
    },
    {
      name: __rootT('name'),
      key: 'displayName',
      default: true,
      minWidth: '250px',
      width: '300px',
      disabled: true,
      sortable: true,
      order: 2,
    },
    {
      name: `${__rootTc('product')}`,
      key: 'productId',
      default: true,
      minWidth: '150px',
      width: '150px',
      disabled: false,
      order: 3,
    },
    {
      name: `${__rootTc('license_type')}`,
      key: 'licenceTypeId',
      default: true,
      minWidth: '150px',
      width: '150px',
      disabled: false,
      order: 4,
    },
    {
      name: `${__rootTc('purchase_count')}`,
      key: 'purchaseCount',
      default: true,
      minWidth: '150px',
      width: '150px',
      disabled: false,
      order: 5,
      sortable: true,
    },
    {
      name: `${__rootTc('allocation_count')}`,
      key: 'allocationCount',
      default: true,
      minWidth: '150px',
      width: '150px',
      disabled: false,
      order: 6,
    },
    {
      name: `${__rootTc('installation_count')}`,
      key: 'totalInstallation',
      default: true,
      minWidth: '150px',
      width: '150px',
      disabled: false,
      order: 7,
    },
    {
      name: `${__rootTc('expiry_date')}`,
      key: 'expiryDate',
      sortable: true,
      default: true,
      minWidth: '150px',
      width: '150px',
      disabled: false,
      order: 8,
    },
    {
      name: `${__rootTc('location')}`,
      key: 'locationId',
      default: false,
      minWidth: '150px',
      width: '150px',
      disabled: false,
      order: 9,
    },
    {
      name: `${__rootTc('department')}`,
      key: 'departmentId',
      default: false,
      minWidth: '150px',
      width: '150px',
      disabled: false,
      order: 10,
    },
    {
      name: `${__rootTc('vendor')}`,
      key: 'vendorId',
      default: false,
      minWidth: '150px',
      width: '150px',
      disabled: false,
      order: 11,
    },
    {
      name: `${__rootTc('company')}`,
      key: 'companyId',
      default: false,
      minWidth: '150px',
      width: '150px',
      disabled: false,
      order: 12,
    },
  ]

  const maxOrder = MaxBy(defaultColumns, (i) => i.order)
  let lastKnownOrder = (maxOrder?.order || 12) + 1

  const customFieldColumns = (customFields || []).map((c) => ({
    name: c.title,
    key: `${c.id}`,
    default: false,
    fieldType: c.inputType,
    order: lastKnownOrder++,
    field: c,
    ...(c.type === 'datetime'
      ? { minWidth: '100px', width: '220px' }
      : { minWidth: '100px', width: '150px' }),
    ...(c.type === 'dependent' ? { tree: c.tree } : {}),
  }))

  return Object.freeze(defaultColumns.concat(customFieldColumns))
}
