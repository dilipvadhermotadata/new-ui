# Ticket Module Knowledge Graph

## Overview
The Ticket Module is a comprehensive system for managing various types of tickets including Requests (Incidents), Problems, and Changes. The module follows a Vue.js component-based architecture with centralized API management.

## Architecture Flow

```
User Interface → Routes → Views → Components → API Layer → Backend
                              ↓
                        State Management
```

## 1. Routing Structure

### Main Routes Configuration
- **Entry Point**: `/src/modules/ticket/ticket-routes.js`
- **Route Prefix**: `/t/`
- **Module Name**: `ticket`
- **Route Name Prefix**: `ticket`

### Route Hierarchy
```
/t/:ticketType
├── / (list view)
├── /create (create new ticket)
├── /feedback (public feedback page)
├── /change-schedule-conflict (change conflict resolution)
└── /:id (individual ticket view)
```

### Dynamic Ticket Types
- **REQUEST** (Incidents)
- **PROBLEM** 
- **CHANGE**

The `:ticketType` parameter determines which type of ticket is being handled.

## 2. Component Architecture

### View Components

#### Main Container
- **File**: `/views/main.vue`
- **Purpose**: Root container for ticket module
- **Children**: All ticket-related views

#### List View
- **Files**: 
  - `/views/list-view.vue` (wrapper)
  - `/views/list.vue` (implementation)
- **Features**:
  - Grid/Table view
  - Kanban view (Requests only)
  - Calendar view (Changes only)
  - Split view support
  - Auto-refresh functionality
  - Export capabilities
  - Bulk operations

#### Create View
- **File**: `/views/create.vue`
- **Components Used**:
  - `TicketForm` - Main form component
  - `SimilarTicket` - Shows similar tickets
- **Features**:
  - Dynamic form generation
  - Field validation
  - API field integration
  - Template support

#### Detail View
- **File**: `/views/view.vue`
- **Components**:
  - `Detail` - Main ticket details
  - `ActionMenu` - Available actions
  - `WorkDetail` - Work logs and solutions
  - `ChangeActivityTab` - Change-specific activities
  - `ProblemAnalysisTab` - Problem-specific analysis

#### Feedback Page
- **File**: `/views/feedback-page.vue`
- **Purpose**: Public feedback collection
- **Layout**: Uses LoginLayout (public access)

### Core Components

#### Ticket Form Components
```
ticket-form.vue
├── Handles form rendering
├── Field validation
├── Template loading
└── API field integration

ticket-form-edit.vue
├── In-place editing
└── Extends ticket-form

ticket-form-edit-modal.vue
├── Modal-based editing
└── Uses ticket-form-edit
```

#### Action Menu System
```
action-menu.vue (Main menu controller)
├── action-menu-items/
│   ├── assign.vue
│   ├── claim.vue
│   ├── close.vue
│   ├── resolve.vue
│   ├── archive.vue
│   ├── delete.vue
│   ├── restore.vue
│   ├── update.vue
│   ├── print.vue
│   ├── watch.vue
│   ├── add-watcher.vue
│   ├── add-solution.vue
│   ├── send-feedback.vue
│   ├── mark-as-spam.vue
│   ├── unmark-as-spam.vue
│   ├── split-request-action.vue
│   ├── scenario.vue
│   ├── merge/
│   │   ├── merge.vue
│   │   └── request-item.vue
│   ├── conversion/
│   │   ├── conversion.vue
│   │   ├── conversion-config.vue
│   │   └── conversion-overwrite-form.vue
│   └── transition-drawer/
│       ├── transition-drawer.vue
│       ├── transition-details.vue
│       └── transition-bar.vue
```

#### List Components
```
list-with-preview/
├── list-with-preview-layout.vue (Main layout controller)
├── request-kanban-view.vue (Kanban board for requests)
└── change-calendar-view.vue (Calendar for changes)

Supporting Components:
├── list-table-row.vue
├── list-page-actions-menu.vue
├── bulk-actions.vue
└── bulk-update-error-drawer.vue
```

#### Detail Components
```
detail/
├── detail.vue (Main detail container)
├── primary-row.vue (Primary information)
├── secondary-row.vue (Secondary information)
├── sidebar.vue (Right sidebar content)
├── tags-row.vue (User tags)
└── system-tags-row.vue (System tags)
```

#### Change-Specific Components
```
change-schedule.vue
change-form-consumer.vue
change-activity-tab.vue
change-schedule-conflict/
├── change-list-page.vue
└── change-schedule-conflict.vue
change-down-times/
├── change-down-times.vue
├── down-time-form.vue
└── down-time-item.vue
change-stages-container/
├── change-stages-container.vue
└── stage-action-info.vue
```

#### Supporting Components
```
similar-ticket.vue (AI-powered similar ticket suggestions)
request-rating-view.vue (Customer satisfaction ratings)
request-information-tab.vue (Request-specific info)
problem-analysis-tab.vue (Problem RCA and analysis)
work-detail.vue (Work logs and solutions)
link-asset-drawer.vue (Asset linking)
current-watching-users.vue (Real-time watchers)
confirm-close-modal.vue (Confirmation dialogs)
```

## 3. API Layer

### Main API File
- **Location**: `/src/modules/ticket/ticket-api.js`
- **Base Client**: Uses centralized axios client from `/src/api/client.js`

### Core API Functions

#### CRUD Operations
```javascript
createApi(moduleName, request, isPublic, additionalParams)
├── POST /{moduleName}
├── Transforms data via transformTicketForServer()
└── Returns transformed ticket

getApi(moduleName, id, isPublic)
├── GET /{moduleName}/{id}
├── Supports public/private access
└── Returns transformed ticket

updateApi(moduleName, {id, ...changes}, isPublic)
├── PATCH /{moduleName}/{id}
├── Transforms via transformTicketForServer()
└── Returns updated ticket

archiveApi(moduleName, id)
├── DELETE /{moduleName}/delete/{id}
└── Soft delete functionality
```

#### Search & List APIs
```javascript
searchTicketsApi(moduleName, qualifications, limit, offset, sortedColumn)
├── POST /{moduleName}/search/byqual
├── Qualification-based search
├── Pagination support
└── Returns {items: [], total: number}

getTicketsByStatusIdApi(statusId, moduleName, qualifications, limit, offset)
├── POST /{moduleName}/search/byqual/{statusId}
└── Status-specific filtering

getActiveTicketsApi(moduleName, model, sourceId, destinationModel, ...)
├── POST /{moduleName}/{model}/{sourceId}/{destinationModel}/activeTickets
└── Related tickets retrieval
```

#### Bulk Operations
```javascript
bulkUpdateApi(moduleName, ids, data)
├── PATCH /{moduleName}/bulk/update
├── Returns success/failure breakdown
└── Shows toast notifications

bulkDeleteApi(moduleName, ids)
├── DELETE /{moduleName}/bulk/delete
└── Batch archival

bulkPermanentDeleteApi(moduleName, ids)
├── DELETE /{moduleName}/bulk/permanentdelete
└── Hard delete

bulkUnarchiveApi(moduleName, ids)
├── PATCH /{moduleName}/bulk/unarchive
└── Restore archived tickets
```

#### Specialized Operations
```javascript
mergeRequestApi(primaryId, secondaryIds, primaryNote, secondaryNote)
├── POST /request/merge
└── Merge multiple requests

createSplitRequestApi(moduleName, request, parentId)
├── POST /{moduleName}/split/{parentId}
└── Split request into child

conversionApi(moduleName, id, data, source, target)
├── POST /{moduleName}/{id}/conversion
└── Convert between ticket types

sendFeedbackApi(id)
├── GET /request/{id}/sendfeedback
└── Trigger feedback email
```

#### Watcher Management
```javascript
getWatcherApi(moduleName, id)
├── GET /{moduleName}/{id}/watchers
└── Get current watchers

updateWatcherApi(moduleName, {id, ...change})
├── PATCH /{moduleName}/{id}/watchers
└── Add/remove watchers
```

#### Export & Analytics
```javascript
getExportAvailableColumnsApi(moduleName)
├── GET /analytics/export/{moduleName}/supporteddata
└── Available export columns

exportDataApi(data, message)
├── POST /analytics/export/griddata
└── Export to Excel/CSV
```

#### Change-Specific APIs
```javascript
getChangeScheduleConflictApi(moduleName, data, limit, offset)
├── POST /{moduleName}/scheduleconflict
└── Check schedule conflicts

getTransitionDataApi(moduleName, id, transitionType, data)
├── POST /{moduleName}/{id}/transition/{transitionType}
└── Workflow transitions
```

#### Solution Management
```javascript
bulkUpdateRequestSolutionApi(ids, data)
├── PATCH /request/work/bulk/update
└── Bulk solution updates

bulkUpdateProblemSolutionApi(ids, data)
├── PATCH /problem/work/bulk/update
└── Problem solution updates
```

## 4. Data Transformations

### Transform Functions (Referenced)
- `transformTicketForList()` - List view transformation
- `transformTicketForDetail()` - Detail view transformation
- `transformTicketForServer()` - Server submission format
- `transformTicketConversionForServer()` - Conversion data
- `transformSolutionForServer()` - Solution data
- `transformWatcherForServer()` - Watcher updates
- `transformWatcher()` - Watcher display
- `transformTransition()` - Workflow transitions
- `transformAvailableColumn()` - Export columns
- `transformExportGridDataForServer()` - Export data

## 5. State Management

### Local Component State
The ticket module primarily uses local component state rather than centralized Vuex/Pinia stores:

- **List View State**: Managed in `list.vue`
  - Current view (grid/kanban/calendar)
  - Selected items
  - Filters and search
  - Pagination
  - Sort configuration

- **Form State**: Managed in `ticket-form.vue`
  - Form data
  - Validation state
  - Template configuration
  - Field dependencies

- **Detail State**: Managed in `view.vue`
  - Current ticket data
  - Edit mode
  - Tab selection
  - Action permissions

### Shared State Patterns
- **Props/Events**: Parent-child communication
- **Provide/Inject**: Deep component trees
- **Event Bus**: Cross-component events
- **Local Storage**: User preferences

## 6. Module Integration

### Dependencies
```javascript
Core Dependencies:
├── @api (API client)
├── @data/ticket (Data transformers)
├── @data/watcher (Watcher transformers)
├── @data/audit (Audit transformers)
├── @data/report (Report transformers)
├── @motadata/ui (UI components)
├── @utils/auth (Authentication)
├── @utils/get-module-translator (i18n)
├── @constants (System constants)
└── @router/lazy-loader (Code splitting)
```

### Cross-Module Communication
- **Asset Module**: Link assets to tickets
- **Knowledge Module**: Similar article suggestions
- **User Module**: Assignment and watchers
- **Workflow Module**: Status transitions
- **Notification Module**: Email/alerts
- **Report Module**: Analytics and exports
- **Admin Module**: Configuration

## 7. Key Features Implementation

### Auto-Refresh
- Implemented via `AutoRefreshProvider`
- Configurable timer
- Updates list without losing state

### Multi-View Support
- **List View**: Traditional table
- **Kanban View**: Card-based boards (Requests)
- **Calendar View**: Schedule view (Changes)
- **Split View**: List + preview panel

### Bulk Operations
- Select multiple tickets
- Apply batch updates
- Error handling with drawer
- Success/failure breakdown

### Workflow Management
- Status transitions
- Field requirements
- Approval workflows
- Stage management (Changes)

### Template System
- Pre-defined forms
- Field configurations
- Default values
- Conditional fields

### Real-time Features
- Live watcher updates
- Concurrent edit detection
- Auto-save drafts
- Activity streaming

## 8. Security & Permissions

### Access Control
- Route-level guards
- Component-level permissions
- Action-based authorization
- Field-level security

### Public Access
- Feedback pages
- Portal submissions
- CAPTCHA integration
- Anonymous requests

## 9. Performance Optimizations

### Code Splitting
```javascript
lazyLoadView(import(/* webpackChunkName: "request" */ './views/list-view'))
```

### Virtual Scrolling
- Large list handling
- Infinite scroll
- Pagination

### Caching
- API response caching
- Template caching
- User preference caching

## 10. Error Handling

### API Error Handling
- Centralized error interceptor
- Toast notifications
- Detailed error messages
- Retry mechanisms

### Validation
- Client-side validation
- Server-side validation
- Custom validators
- Error display

## Summary

The Ticket Module follows a clear architectural pattern:

1. **Routes** define the navigation structure
2. **Views** act as page containers
3. **Components** provide reusable functionality
4. **APIs** handle all backend communication
5. **Transformers** normalize data flow
6. **Local State** manages component data
7. **Utils** provide shared functionality

This architecture ensures:
- Separation of concerns
- Reusability
- Maintainability
- Scalability
- Performance
- Type safety (where TypeScript is used)