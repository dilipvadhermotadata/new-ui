import MaxBy from 'lodash/maxBy'
import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

export function getAvailableColumnsForTable(customFields, disallowedColumns) {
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
      disabled: true,
      order: 2,
      class: 'text-ellipsis',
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
      class: 'text-ellipsis',
      sortable:
        ['statusId', 'priorityId', 'technicianId', 'startTime', 'endTime'].indexOf(c.paramName) >=
        0,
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
