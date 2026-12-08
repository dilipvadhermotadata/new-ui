/**
 * Saved searches ("views") for the request list, in the shape the page store
 * keeps after `transformSearch` (src/data/search.js): id, name, systemName and
 * permission flags. The selector only reads these fields.
 */
export const REQUEST_SAVED_SEARCHES = [
  { id: 1, name: 'All Requests', systemName: 'all requests', canDelete: false, canUpdate: false, qualification: [] },
  { id: 2, name: 'My Open Requests', systemName: 'my open requests', canDelete: false, canUpdate: false, qualification: [] },
  { id: 3, name: 'Unassigned Requests', systemName: 'unassigned requests', canDelete: false, canUpdate: false, qualification: [] },
  { id: 4, name: 'Overdue Requests', systemName: 'overdue requests', canDelete: false, canUpdate: false, qualification: [] },
  { id: 5, name: 'Requests Watched By Me', systemName: 'requests watched by me', canDelete: false, canUpdate: false, qualification: [] },
  { id: 6, name: 'Archived Requests', systemName: 'archived requests', canDelete: false, canUpdate: false, qualification: [] },
  { id: 7, name: 'Spam Requests', systemName: 'spam requests', canDelete: false, canUpdate: false, qualification: [] },
  { id: 21, name: 'VIP — Network Team', systemName: 'vip network', canDelete: true, canUpdate: true, qualification: [] },
  { id: 22, name: 'P1 Incidents This Week', systemName: 'p1 this week', canDelete: true, canUpdate: true, qualification: [] },
]
