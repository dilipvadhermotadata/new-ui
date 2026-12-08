# Search Functionality Migration Analysis - Vue2 to Vue3

## 🔍 Search Components Overview

### Core Search Components

| Component | Vue2 Path | Vue3 Path | Status | Notes |
|-----------|-----------|-----------|--------|-------|
| Search Main | `/vue2-code/src/components/search/search.vue` | `/src/components/search/search.vue` | ✅ Migrated | Main search component |
| Base Search Bar | `/vue2-code/src/components/search/_base-search-bar.vue` | `/src/components/search/_base-search-bar.vue` | ✅ Exists | Globally registered as FlotoSearchBar |
| Base Search Selector | `/vue2-code/src/components/search/_base-search-selector.vue` | `/src/components/search/_base-search-selector.vue` | ✅ Migrated | Globally registered as FlotoSearchSelector |
| Param Selector | `/vue2-code/src/components/search/param-selector.vue` | `/src/components/search/param-selector.vue` | ❓ Check | Parameter selection component |
| Value Selector | `/vue2-code/src/components/search/value-selector.vue` | `/src/components/search/value-selector.vue` | ❓ Check | Value selection component |
| Advanced Value Selector | `/vue2-code/src/components/search/advanced-value-selector.vue` | `/src/components/search/advanced-value-selector.vue` | ❓ Check | Advanced value selection |
| Value Input | `/vue2-code/src/components/search/value-input.vue` | `/src/components/search/value-input.vue` | ❓ Check | Value input component |
| Search Bar Provider | `/vue2-code/src/components/search/search-bar-provider.vue` | `/src/components/search/search-bar-provider.vue` | ❓ Check | Provider pattern component |
| Save Search | `/vue2-code/src/components/search/save-search.vue` | `/src/components/search/save-search.vue` | ❓ Check | Save search functionality |
| Dashboard Search Selector | `/vue2-code/src/components/search/dashboard-search-selector.vue` | `/src/components/search/dashboard-search-selector.vue` | ❓ Check | Dashboard specific search |

### Value Picker Components

| Component | Vue2 Path | Vue3 Path | Status | Notes |
|-----------|-----------|-----------|--------|-------|
| Created Time | `/value-picker/created-time.vue` | `/value-picker/created-time.vue` | ❓ Check | Time picker for created date |
| Dropdown Values | `/value-picker/dropdown-values.vue` | `/value-picker/dropdown-values.vue` | ❓ Check | Dropdown value selection |
| Service Catalog Custom Field | `/value-picker/service-catalog-custom-field.vue` | `/value-picker/service-catalog-custom-field.vue` | ❓ Check | Custom field picker |

## 📦 State Management

### Search-Related Stores
- **Page Store**: `/src/state/page/pageStore.js` - Contains search state and logic
- **API Helpers**: Multiple API files contain search parameters

### Key State Properties to Check
```javascript
// From pageStore.js
- searchParams
- searchFilters
- savedSearches
- currentSearch
- searchResults
```

## 🔌 APIs and Functions

### Search APIs to Verify
1. **Search Execution**
   - `executeSearch(params)`
   - `getSearchResults(filters)`
   - `clearSearch()`

2. **Search Saving**
   - `saveSearch(searchData)`
   - `loadSavedSearch(id)`
   - `deleteSavedSearch(id)`

3. **Parameter Management**
   - `getSearchParams(module)`
   - `validateSearchParams(params)`
   - `buildSearchQuery(filters)`

4. **Value Selection**
   - `getValueOptions(field)`
   - `loadDropdownValues(config)`
   - `getCustomFieldValues(fieldId)`

## ⚙️ Features to Verify

### Core Features
- [ ] Basic search input and execution
- [ ] Parameter selection (field selection)
- [ ] Value selection (single and multiple)
- [ ] Advanced value selector for complex fields
- [ ] Date/time range selection
- [ ] Custom field search
- [ ] Saved searches (save, load, delete)
- [ ] Search history
- [ ] Quick filters
- [ ] Search results display
- [ ] Search result pagination
- [ ] Export search results

### UI Components Integration
- [ ] Dropdown menus working correctly
- [ ] Modal dialogs for advanced selection
- [ ] Tooltips on search parameters
- [ ] Loading states during search
- [ ] Error handling and display
- [ ] Keyboard shortcuts (if any)
- [ ] Auto-complete functionality

### Value Selector Types
- [ ] Text input
- [ ] Number input
- [ ] Date picker
- [ ] Date range picker
- [ ] Single select dropdown
- [ ] Multi-select dropdown
- [ ] User selector
- [ ] Department selector
- [ ] Status selector
- [ ] Priority selector
- [ ] Custom field selectors

## 🎨 UI/UX Considerations

### Styling Issues to Check
1. **CSS-in-JS Migration**
   - Less variables converted to CSS-in-JS
   - Theme colors applied correctly
   - Responsive design maintained

2. **Ant Design v4 Components**
   - Select components updated
   - DatePicker components updated
   - Modal/Drawer props updated (visible → open)
   - Tooltip positioning

3. **Custom Styling**
   - Search bar styling
   - Parameter tag styling
   - Value selector dropdowns
   - Search result highlighting

## 🐛 Known Issues and Fixes

### Component Import Issues
```javascript
// ❌ WRONG - Don't import global components
import FlotoSearchBar from '@/components/search/_base-search-bar.vue'
import FlotoSearchSelector from '@/components/search/_base-search-selector.vue'

// ✅ CORRECT - Use directly
<FlotoSearchBar />
<FlotoSearchSelector />
```

### Vuex to Pinia Migration
```javascript
// ❌ OLD Vuex pattern
this.$store.dispatch('page/search')

// ✅ NEW Pinia pattern
const pageStore = usePageStore()
pageStore.search()
```

### Props and Events
```javascript
// Check v-model usage
// Vue2: v-model with value/input
// Vue3: v-model with modelValue/update:modelValue
```

## ✅ Testing Checklist

### Functional Tests
- [ ] Search executes on Enter key
- [ ] Search executes on button click
- [ ] Parameters can be added
- [ ] Parameters can be removed
- [ ] Values can be selected
- [ ] Multiple values can be selected
- [ ] Date ranges work correctly
- [ ] Saved searches can be created
- [ ] Saved searches can be loaded
- [ ] Saved searches can be deleted
- [ ] Search results display correctly
- [ ] Pagination works
- [ ] Export functionality works

### Integration Tests
- [ ] Search integrates with ticket list
- [ ] Search integrates with dashboard
- [ ] Search state persists across navigation
- [ ] Search parameters sync with URL
- [ ] Search works with different modules

### UI/Visual Tests
- [ ] All dropdowns render correctly
- [ ] Modals open and close properly
- [ ] Loading states display
- [ ] Error messages display
- [ ] Responsive design works
- [ ] Keyboard navigation works
- [ ] Tooltips display correctly

## 📋 Migration Steps

1. **Review Vue2 Implementation**
   - Understand component hierarchy
   - Document all props and events
   - List all dependencies

2. **Check Current Vue3 State**
   - Verify which components are migrated
   - Identify missing functionality
   - Check for console errors

3. **Fix Import Issues**
   - Remove unnecessary imports
   - Use global components correctly
   - Add .vue extensions where needed

4. **Update State Management**
   - Convert Vuex to Pinia patterns
   - Update computed properties
   - Fix watchers and methods

5. **Fix UI Components**
   - Update Ant Design v4 props
   - Fix CSS-in-JS styling
   - Ensure proper layout

6. **Test Everything**
   - Run through testing checklist
   - Fix any issues found
   - Verify with Vue2 behavior

## 🚨 Critical Components to Check First

1. **search.vue** - Main search component
2. **param-selector.vue** - Core functionality
3. **value-selector.vue** - Core functionality
4. **advanced-value-selector.vue** - Complex selections
5. **search-bar-provider.vue** - Provider pattern

## 📝 Notes

- Search functionality is critical for the application
- Must maintain feature parity with Vue2
- Performance is important for large datasets
- Accessibility should be maintained
- Mobile responsiveness required

---

**Status**: Analysis Complete
**Next Step**: Begin systematic verification and fixes
**Priority**: HIGH - Core functionality