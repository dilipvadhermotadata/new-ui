import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

export function getAvailableColumnsForTable() {
  const defaultColumns = [
    {
      name: __rootT('name'),
      key: 'name',
      default: true,
      minWidth: '200px',
      width: '250px',
      disabled: true,
      sortable: false,
      order: 1,
    },
    {
      name: __rootT('description'),
      key: 'description',
      default: true,
      minWidth: '250px',
      width: '300px',
      sortable: false,
      order: 2,
    },
    {
      name: __rootT('status'),
      key: 'status',
      default: true,
      minWidth: '100px',
      width: '120px',
      sortable: false,
      order: 3,
    },
    {
      name: __rootTc('created_by'),
      key: 'createdById',
      default: true,
      minWidth: '150px',
      width: '180px',
      sortable: false,
      order: 4,
    },
    {
      name: __rootT('created_time'),
      key: 'createdTime',
      default: true,
      minWidth: '150px',
      width: '180px',
      sortable: false,
      order: 5,
    },
    {
      name: __rootT('last_updated_date'),
      key: 'lastUpdatedDate',
      default: false,
      minWidth: '150px',
      width: '180px',
      sortable: false,
      order: 7,
    },
    {
      name: __rootTc('last_updated_by'),
      key: 'lastUpdatedBy',
      default: false,
      minWidth: '150px',
      width: '180px',
      sortable: false,
      order: 8,
    },
    {
      name: __rootT('actions'),
      key: 'actions',
      default: true,
      // Room for the inline action menu (3 x 24px icon buttons behind a 96px min-width)
      // plus the cell padding — at 80px the row's icons were clipped by truncate-last-col.
      minWidth: '120px',
      width: '120px',
      sortable: false,
      order: 9,
      align: 'center',
    },
  ]

  return Object.freeze(defaultColumns)
}
