import MaxBy from 'lodash/maxBy'
import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

export function getAvailableColumnsForTable(customFields) {
  const defaultColumns = [
    {
      name: __rootT('subject'),
      key: 'subject',
      default: true,
      minWidth: '300px',
      width: '300px',
      disabled: true,
      order: 1,
      class: 'text-ellipsis',
    },
    {
      name: __rootTc('reference'),
      key: 'reference',
      default: true,
      minWidth: '100px',
      width: '100px',
      disabled: false,
      order: 2,
      class: 'text-ellipsis',
    },
    {
      name: __rootTc('task_type'),
      key: 'taskTypeId',
      default: true,
      minWidth: '130px',
      width: '130px',
      disabled: false,
      order: 3,
      class: 'text-ellipsis',
    },
    {
      name: `${__rootTc('assignee')}`,
      key: 'technicianId',
      sortable: true,
      default: true,
      minWidth: '100px',
      width: '150px',
      order: 4,
      class: 'text-ellipsis',
    },
    {
      name: __rootTc('status'),
      key: 'statusId',
      sortable: true,
      default: true,
      minWidth: '160px',
      width: '160px',
      disabled: false,
      order: 4,
      class: 'text-ellipsis',
    },
    {
      name: __rootTc('priority'),
      key: 'priorityId',
      sortable: true,
      default: true,
      minWidth: '120px',
      width: '120px',
      disabled: false,
      order: 5,
      class: 'text-ellipsis',
    },
    {
      name: __rootTc('due_by_status'),
      key: 'due_by',
      default: true,
      minWidth: '200px',
      width: '200px',
      disabled: false,
      order: 6,
      class: 'text-ellipsis',
    },
    {
      name: __rootTc('start_date'),
      key: 'startTime',
      sortable: true,
      default: true,
      minWidth: '200px',
      width: '200px',
      disabled: false,
      order: 7,
      class: 'text-ellipsis',
    },
    {
      name: __rootTc('end_date'),
      key: 'endTime',
      sortable: true,
      default: true,
      minWidth: '200px',
      width: '200px',
      disabled: false,
      order: 8,
      class: 'text-ellipsis',
    },
    {
      name: `${__rootTc('user_group')}`,
      key: 'groupId',
      default: true,
      minWidth: '200px',
      width: '200px',
      disabled: false,
      order: 10,
      class: 'text-ellipsis',
    },
  ]
  let lastKnownOrder = MaxBy(defaultColumns, (i) => i.order) + 1
  const customFieldColumns = customFields.map((c) => {
    return {
      name: c.title,
      key: `${c.id}`,
      default: false,
      fieldType: c.inputType,
      order: lastKnownOrder++,
      field: c,
      class: 'text-ellipsis',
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
