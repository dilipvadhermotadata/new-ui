# Dashboard Module Migration Status

## ✅ Completed Components

### Core Infrastructure
1. **composables/useDashboardApi.js** - Complete API layer with all endpoints
2. **helpers/data-filters.js** - Date range calculation utilities
3. **config.js** - Module configuration
4. **dashboard-routes.js** - Complete routing structure
5. **dashboard.js** - Module definition

### Views
1. **views/main.vue** - Main container with permission checks (Vue 3)
2. **views/Dashboard.vue** - Existing dashboard view (needs full migration)
3. **views/Profile.vue** - Existing profile view

### View Components
1. **components/view/kpi-view.vue** - KPI display component (Vue 3)

## 🚧 Components Pending Migration

### Core Views (7 files)
- [ ] views/dashboard.vue - Main dashboard view with all features
- [ ] views/edit.vue - Dashboard edit mode
- [ ] views/manage-dashboard.vue - Dashboard management
- [ ] views/all-announcements.vue - Announcements list
- [ ] views/kpi-widget-viewer.vue - Full KPI/Widget viewer
- [ ] views/shortcut-viewer.vue - Shortcut full view
- [ ] views/action-menu.vue - Dashboard action menu

### View Components (3 files)
- [ ] components/view/dashboard-view.vue - Main dashboard grid view
- [ ] components/view/widget-view.vue - Widget display component
- [ ] components/view/shortcut-view.vue - Shortcut display component

### Form Components (3 files)
- [ ] components/widget-form.vue - KPI/Widget form
- [ ] components/shortcut-form.vue - Shortcut configuration form
- [ ] components/create-dashboard-drawer.vue - Create new dashboard

### Selector Components (3 files)
- [ ] components/widget-selector.vue - Widget selection modal
- [ ] components/shortcut-selector.vue - Shortcut selection modal
- [ ] components/kpi-selector.vue - KPI selection modal
- [ ] components/widget-selection-container.vue - Container for selections

### Filter/Picker Components (4 files)
- [ ] components/location-time-filter.vue - Date/time range picker
- [ ] components/privacy-filter.vue - Privacy/sharing filter
- [ ] components/managed-dashboard-picker.vue - Dashboard picker
- [ ] components/dashboard-access-level-picker.vue - Access level selector

### Utility Components (2 files)
- [ ] components/download-button.vue - Export/download handler
- [ ] components/action-menu.vue - Dashboard actions

## Key Dependencies Required

### NPM Packages
```json
{
  "vue-grid-layout": "^3.0.0", // For dashboard grid
  "lodash-es": "^4.17.21",     // For utilities
  "moment-timezone": "^0.5.43" // For date handling
}
```

### External Components Needed
- FlotoModule
- FlotoContentLoader
- FlotoPageHeader
- FlotoScrollView
- FlotoFixedView
- FlotoExpand
- FlotoCrudContainer
- FlotoDrawerForm
- FlotoDeleteBtn
- FlotoLink
- FlotoAnchorLink
- FlotoNoData
- FlotoLoadError
- FlotoStatusPicker
- FlotoPriorityPicker
- FlotoUserDrawer
- FlotoTaskDrawer
- MButton, MIcon, MTooltip, MRow, MCol, MAlert, MDivider, MTag, MLoader
- AnnouncementBanner
- SecurityQuestionAnswerDrawer
- DashboardSearchSelector
- ScrollableExport
- ExportButton (from reports module)
- Chart/ChartOptions (chart library)
- ResourceListTitle

### Stores Required
- useAuthStore
- useLicenseStore
- usePreferenceStore
- useTechnicianStore

## Migration Strategy

### Priority 1 (Core Functionality)
1. dashboard-view.vue - Grid layout and dashlet rendering
2. widget-view.vue - Widget charts
3. shortcut-view.vue - Shortcut tables
4. dashboard.vue - Main dashboard page

### Priority 2 (Edit/Manage)
1. edit.vue - Dashboard editing
2. manage-dashboard.vue - Dashboard management
3. widget-form.vue - Widget/KPI forms
4. shortcut-form.vue - Shortcut forms

### Priority 3 (Selectors)
1. All selector components
2. All filter/picker components

### Priority 4 (Utilities)
1. Remaining utility components
2. Action menus
3. Viewers

## Notes

- All components need to be migrated from Vue 2 Options API to Vue 3 Composition API
- Remove Vuex mappers and replace with Pinia stores
- Update all imports to use .vue extension
- Remove global components imports (Floto*, M* are global)
- Replace this.$t with $t or useI18n
- Replace `this.$route` with `useRoute()` <!-- nosemgrep: no-this-router-route -->
- Replace `this.$router` with `useRouter()` <!-- nosemgrep: no-this-router-route -->
- Replace this.$modules with direct imports
- Convert all filters to functions/computed
- Update event listeners from v-on to @
