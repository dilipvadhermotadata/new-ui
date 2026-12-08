import MaxBy from 'lodash/maxBy'

/**
 * Generate table columns configuration for project listing
 * @param {Array} customFields - Custom field definitions
 * @param {Object} translationFunctions - Translation functions (t, tc)
 * @returns {Array} Column configuration array
 */
export function getAvailableColumnsForTable(customFields, translationFunctions) {
  const t = translationFunctions?.t || ((key) => key)
  const tc = translationFunctions?.tc || ((key) => key)

  const defaultColumns = [
    {
      name: t('name'),
      key: 'name',
      default: true,
      minWidth: '350px',
      width: '340px',
      disabled: true,
      order: 1,
    },
    {
      name: t('name'),
      key: 'displayName',
      default: true,
      minWidth: '250px',
      width: '300px',
      disabled: true,
      order: 2,
    },
    {
      name: `${tc('status')}`,
      key: 'projectStatus',
      default: true,
      width: '160px',
      minWidth: '160px',
      order: 3,
    },
    {
      name: `${tc('priority')}`,
      key: 'priorityId',
      sortable: true,
      default: true,
      width: '160px',
      minWidth: '160px',
      order: 4,
    },
    {
      name: `${tc('owner')}`,
      key: 'technicianId',
      sortable: true,
      default: true,
      minWidth: '100px',
      width: '150px',
      order: 5,
    },
    {
      name: `${tc('project_start_date')}`,
      key: 'startDate',
      sortable: true,
      default: false,
      disabled: false,
      minWidth: '170px',
      width: '170px',
      order: 6,
    },
    {
      name: `${tc('project_end_date')}`,
      key: 'endDate',
      sortable: true,
      default: false,
      disabled: false,
      minWidth: '170px',
      width: '170px',
      order: 7,
    },
    {
      name: tc('due_by'),
      key: 'dueBy',
      default: false,
      minWidth: '170px',
      width: '170px',
      order: 8,
    },
    {
      name: tc('task', 2),
      key: 'completedTask',
      default: false,
      minWidth: '100px',
      width: '220px',
      order: 9,
    },
    {
      name: tc('milestone', 2),
      key: 'completedMilestone',
      default: false,
      minWidth: '100px',
      width: '220px',
      order: 10,
    },
    {
      name: tc('completion'),
      key: 'completedProject',
      default: false,
      minWidth: '100px',
      width: '220px',
      order: 11,
    },
    {
      name: tc('project_type'),
      key: 'projectTypeId',
      default: false,
      minWidth: '100px',
      width: '220px',
      order: 12,
    },
    {
      name: `${tc('project_risk')}`,
      key: 'riskTypeId',
      default: false,
      minWidth: '100px',
      width: '220px',
      order: 13,
    },
    {
      name: tc('source', 2),
      key: 'projectSource',
      default: false,
      order: 14,
      minWidth: '100px',
      width: '150px',
    },
    {
      name: `${tc('location')}`,
      key: 'locationId',
      default: false,
      minWidth: '100px',
      width: '220px',
      order: 15,
    },
    {
      name: tc('tag', 2),
      key: 'tags',
      default: false,
      order: 16,
      minWidth: '100px',
      width: '150px',
    },
    {
      name: `${tc('created_date')}`,
      key: 'createdTime',
      sortable: true,
      default: false,
      order: 17,
      minWidth: '100px',
      width: '150px',
    },
    {
      name: `${tc('planning_start_date')}`,
      key: 'planningStartDate',
      sortable: true,
      default: false,
      order: 18,
      minWidth: '100px',
      width: '150px',
    },
    {
      name: `${tc('implementation_start_date')}`,
      key: 'implementationStartDate',
      sortable: true,
      default: false,
      order: 19,
      minWidth: '100px',
      width: '150px',
    },
    {
      name: `${tc('closed_date')}`,
      key: 'closeDate',
      sortable: true,
      default: false,
      order: 20,
      minWidth: '100px',
      width: '150px',
    },
    {
      name: `${tc('last_updated_date')}`,
      key: 'updatedTime',
      sortable: true,
      default: false,
      order: 21,
      minWidth: '100px',
      width: '150px',
    },
    {
      name: `${tc('created_by')}`,
      key: 'createdById',
      default: false,
      minWidth: '100px',
      width: '220px',
      disabled: false,
      order: 22,
      sortable: true,
    },
    {
      name: `${tc('last_updated_by')}`,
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

  const customFieldColumns = (customFields || []).map((field, index) => ({
    name: field.title,
    key: `${field.id}`,
    default: false,
    fieldType: field.inputType,
    field,
    ...(field.type === 'datetime'
      ? {
          minWidth: '100px',
          width: '220px',
        }
      : {
          minWidth: '100px',
          width: '150px',
        }),
    ...(field.type === 'dependent' ? { tree: field.tree } : {}),
    order: lastKnownOrder++,
  }))

  const allColumns = [...defaultColumns, ...customFieldColumns]

  return allColumns.map((column) => ({
    ...column,
  }))
}
