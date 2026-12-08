import MaxBy from 'lodash/maxBy'
import { getRootTranslator, getRootPluaralTranslator } from '@/utils/get-module-translator'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

export function getAvailableColumnsForTable(customFields) {
  const defaultColumns = [
    {
      name: __rootT('name'),
      key: 'name',
      default: true,
      disabled: true,
      minWidth: '350px',
      width: '340px',
      order: 1,
    },
    {
      name: `${__rootTc('status')}`,
      key: 'projectStatus',
      default: true,
      width: '160px',
      minWidth: '160px',
      order: 3,
    },
    {
      name: __rootTc('due_by'),
      key: 'dueBy',
      default: false,
      minWidth: '170px',
      width: '170px',
      order: 8,
    },
    {
      name: __rootTc('source', 2),
      key: 'projectSource',
      default: false,
      order: 14,
      minWidth: '100px',
      width: '150px',
    },
    {
      name: __rootTc('task', 2),
      key: 'completedTask',
      default: false,
      minWidth: '100px',
      width: '220px',
      order: 9,
    },
    {
      name: __rootTc('milestone', 2),
      key: 'completedMilestone',
      default: false,
      minWidth: '100px',
      width: '220px',
      order: 10,
    },
    {
      name: __rootTc('completion'),
      key: 'completedProject',
      default: false,
      minWidth: '100px',
      width: '220px',
      order: 11,
    },
    {
      name: `${__rootTc('created_date')}`,
      key: 'createdTime',
      sortable: true,
      default: false,
      order: 17,
      minWidth: '100px',
      width: '150px',
    },
    {
      name: `${__rootTc('planning_start_date')}`,
      key: 'planningStartDate',
      sortable: true,
      default: false,
      order: 18,
      minWidth: '100px',
      width: '150px',
    },
    {
      name: `${__rootTc('implementation_start_date')}`,
      key: 'implementationStartDate',
      sortable: true,
      default: false,
      order: 19,
      minWidth: '100px',
      width: '150px',
    },
    {
      name: `${__rootTc('closed_date')}`,
      key: 'closeDate',
      sortable: true,
      default: false,
      order: 20,
      minWidth: '100px',
      width: '150px',
    },
    {
      name: `${__rootTc('last_updated_date')}`,
      key: 'updatedTime',
      sortable: true,
      default: false,
      order: 21,
      minWidth: '100px',
      width: '150px',
    },
    {
      name: `${__rootTc('created_by')}`,
      key: 'createdById',
      default: false,
      minWidth: '100px',
      width: '220px',
      disabled: false,
      order: 22,
      sortable: true,
    },
    {
      name: `${__rootTc('last_updated_by')}`,
      key: 'updatedById',
      default: false,
      minWidth: '100px',
      width: '220px',
      disabled: false,
      order: 23,
      sortable: true,
    },
  ]
  let lastKnownOrder = MaxBy(defaultColumns, (i) => i.order) + 1
  const customFieldColumns = customFields.map((c) => {
    return {
      name: c.title,
      key: c.type === 'SystemFieldRest' ? c.paramName : `${c.id}`,
      default: false,
      fieldType: c.inputType,
      order: lastKnownOrder++,
      field: c,
      ...(c.type === 'datetime'
        ? {
            minWidth: '100px',
            width: '220px',
          }
        : {
            minWidth: '100px',
            width: '150px',
          }),
      ...(c.type === 'dependent' ? { tree: c.tree } : {}),
    }
  })
  return Object.freeze(defaultColumns.concat(customFieldColumns))
}
