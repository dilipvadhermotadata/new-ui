# Vue 2 to Vue 3 Migration Rules - Motadata ITSM Ticket Module

## Project Context
This document defines the rules and guidelines for migrating the Motadata ITSM Ticket Module from Vue 2 to Vue 3. These rules ensure consistency across all AI models and developers working on the migration.

## Core Technology Stack

### Current (Vue 2)
- Vue 2.7.16
- Ant Design Vue 1.7.8
- Vuex 3.1.1
- Vue Router 3.0.6
- Options API with mixins

### Target (Vue 3)
- Vue 3.5.13
- Ant Design Vue 4.2.6
- Pinia 3.0.1
- Vue Router 4.5.0
- Composition API with setup syntax

## Project-Specific Conventions

### Custom UI Components
The project uses three UI component libraries:
1. **M-prefixed components**: Custom Motadata UI components (MButton, MIcon, MTooltip, etc.)
   - Source: Linked via symlink at `/src/ui` → `/motadata-ui-vue3/src`
   - These are pre-built components, no migration needed
2. **Floto-prefixed components**: Base components registered globally
   - Source: `/src/components/_base-*.vue`
   - Auto-registered in `_globals.js`
3. **Ant Design Vue components**: a-prefixed components from Ant Design Vue 4
   - Version: 4.2.6
   - Auto-imported by unplugin-vue-components

### Global Component Registration
All `_base-*.vue` components are automatically registered globally with `Floto` prefix:
- Files: `_base-button.vue` → Component: `<FlotoButton />`
- Files: `_base-modal.vue` → Component: `<FlotoModal />`
- No import needed for Floto components (globally registered)

### Import Path Requirements
```javascript
// ⚠️ IMPORTANT: Always include .vue extension in component imports
// ❌ INCORRECT
import TicketForm from './components/TicketForm'

// ✅ CORRECT
import TicketForm from './components/TicketForm.vue'
```

## Migration Rules

### 1. Component Structure Rules

#### 1.1 Use Composition API with `<script setup>`
```vue
<!-- ✅ CORRECT -->
<script setup>
import { ref, computed, onMounted } from 'vue'
// Component logic here
</script>

<!-- ❌ INCORRECT -->
<script>
export default {
  data() { return {} }
}
</script>
```

#### 1.2 Component Naming Convention
- Use PascalCase for component files: `TicketForm.vue`
- Use kebab-case for component usage in templates: `<ticket-form />`
- Prefix shared components with `Base`: `BaseButton.vue`
- Module-specific components without prefix: `TicketList.vue`

#### 1.3 Props and Emits Declaration
```vue
<script setup>
// Always use defineProps with type annotations
const props = defineProps({
  moduleName: { type: String, required: true },
  value: { type: Object, default: () => ({}) }
})

// Always declare emits explicitly
const emit = defineEmits(['change', 'submit', 'cancel'])
</script>
```

### 2. Ant Design Vue Migration Rules

#### 2.1 Form Components
```vue
<!-- Vue 2 + Ant Design Vue 1.x -->
<!-- ❌ OLD WAY -->
<a-form :form="form">
  <a-form-item v-decorator="['field', { rules }]">
    <a-input />
  </a-form-item>
</a-form>

<!-- Vue 3 + Ant Design Vue 4.x -->
<!-- ✅ NEW WAY -->
<a-form :model="formState" :rules="rules">
  <a-form-item name="field" label="Field Label">
    <a-input v-model:value="formState.field" />
  </a-form-item>
</a-form>
```

#### 2.2 Table Components
```vue
<!-- ✅ Use new table API -->
<a-table 
  :columns="columns" 
  :data-source="data"
  :pagination="pagination"
  @change="handleTableChange"
>
  <template #bodyCell="{ column, record }">
    <!-- Custom cell content -->
  </template>
</a-table>
```

#### 2.3 Modal/Drawer Components
```vue
<!-- ✅ Use v-model:open instead of v-model:visible -->
<a-modal v-model:open="modalVisible" @ok="handleOk">
  <!-- Content -->
</a-modal>

<a-drawer v-model:open="drawerVisible" @close="handleClose">
  <!-- Content -->
</a-drawer>
```

### 3. State Management Rules

#### 3.1 Use Pinia Instead of Vuex
```javascript
// ✅ CORRECT - Pinia Store
import { defineStore } from 'pinia'

export const useTicketStore = defineStore('ticket', () => {
  const tickets = ref([])
  const loading = ref(false)
  
  const getTicketById = computed(() => (id) => 
    tickets.value.find(t => t.id === id)
  )
  
  async function fetchTickets() {
    loading.value = true
    // ... fetch logic
    loading.value = false
  }
  
  return { tickets, loading, getTicketById, fetchTickets }
})
```

#### 3.2 Store Import Pattern
```javascript
// ❌ INCORRECT - Vue 2 Vuex pattern
import { FormComputed } from '@state/modules/form'

// ✅ CORRECT - Vue 3 Pinia pattern (no modules folder)
import { useFormStore } from '@state/form/formStore'
import { usePageStore } from '@state/page/pageStore'

// For computed and methods helpers
import { useFormComputed, useFormMethods } from '@state/form/helpers'
```

#### 3.3 Store Naming Convention
- Store files: `{module}Store.js` (e.g., `ticketStore.js`)
- Store name: `use{Module}Store` (e.g., `useTicketStore`)
- Helper files: `helpers.js` with `use{Module}Computed` and `use{Module}Methods`
- Keep stores modular and domain-specific

### 4. Event Handling Rules

#### 4.1 No Event Bus
```javascript
// ❌ INCORRECT - Event Bus
eventBus.$emit('event-name', data)

// ✅ CORRECT - Use provide/inject or props/emits
// Parent component
provide('eventHandler', handleEvent)

// Child component
const eventHandler = inject('eventHandler')
```

#### 4.2 v-model Changes
```vue
<!-- Vue 2 -->
<!-- ❌ OLD -->
<CustomInput :value="val" @input="val = $event" />
<CustomInput :value.sync="val" />

<!-- Vue 3 -->
<!-- ✅ NEW -->
<CustomInput v-model="val" />
<CustomInput v-model:value="val" />
```

### 5. Slot Syntax Rules

#### 5.1 Use New Slot Syntax
```vue
<!-- ❌ OLD -->
<template slot="header" slot-scope="{ item }">
  {{ item.name }}
</template>

<!-- ✅ NEW -->
<template #header="{ item }">
  {{ item.name }}
</template>
```

### 6. Lifecycle Hooks Rules

#### 6.1 Updated Lifecycle Names
```javascript
// ❌ Vue 2
beforeDestroy() { }
destroyed() { }

// ✅ Vue 3
onBeforeUnmount(() => { })
onUnmounted(() => { })
```

### 7. Component Communication Rules

#### 7.1 Props Down, Events Up
- Always pass data down through props
- Emit events to communicate upward
- Use provide/inject for deeply nested components
- Avoid direct parent/child component references

#### 7.2 Use Composables for Shared Logic
```javascript
// ✅ Create composables for reusable logic
// composables/useTicketPermissions.js
export function useTicketPermissions() {
  const userStore = useUserStore()
  
  const canEdit = computed(() => {
    // permission logic
  })
  
  return { canEdit }
}
```

### 8. API Integration Rules

#### 8.1 Keep API Functions Separate
```javascript
// ✅ ticket-api.js
export const ticketApi = {
  async fetchTickets(params) {
    return await httpClient.get('/tickets', { params })
  },
  async createTicket(data) {
    return await httpClient.post('/tickets', data)
  }
}
```

#### 8.2 Error Handling Pattern
```javascript
// ✅ Consistent error handling
try {
  const response = await ticketApi.fetchTickets()
  // Handle success
} catch (error) {
  console.error('Failed to fetch tickets:', error)
  // Show user-friendly error message
}
```

### 9. File Organization Rules

#### 9.1 Module Structure
```
src/modules/ticket/
├── components/        # Module-specific components
│   ├── TicketList.vue
│   ├── TicketForm.vue
│   └── action-menu/
├── composables/       # Module-specific composables
│   └── useTicketFilters.js
├── views/            # Page components
│   ├── ListView.vue
│   └── CreateView.vue
├── ticket-api.js     # API functions
├── ticket-routes.js  # Route definitions
└── config.js         # Module configuration
```

#### 9.2 Shared Components Structure
```
src/components/
├── base/            # Generic reusable components
├── search/          # Search-related components
├── form/            # Form-related components
└── data-picker/     # Data picker components
```

### 10. Testing Rules

#### 10.1 Test File Naming
- Component tests: `{ComponentName}.spec.js`
- Store tests: `{storeName}.spec.js`
- Composable tests: `{composableName}.spec.js`

#### 10.2 Test Structure
```javascript
// ✅ Use Vue Test Utils for Vue 3
import { mount } from '@vue/test-utils'
import { createTestingPinia } from '@pinia/testing'

describe('TicketList', () => {
  it('should render ticket items', () => {
    const wrapper = mount(TicketList, {
      global: {
        plugins: [createTestingPinia()]
      }
    })
    // Test assertions
  })
})
```

### 11. Performance Rules

#### 11.1 Lazy Loading Routes
```javascript
// ✅ Use dynamic imports for route components
const routes = [
  {
    path: '/tickets',
    component: () => import('@/modules/ticket/views/ListView.vue')
  }
]
```

#### 11.2 Component Optimization
```vue
<script setup>
// ✅ Use shallowRef for large objects that don't need deep reactivity
const largeData = shallowRef([])

// ✅ Use computed for derived state
const filteredTickets = computed(() => 
  tickets.value.filter(t => t.status === 'open')
)

// ✅ Use v-memo for expensive list renders
</script>

<template>
  <div v-for="item in list" :key="item.id" v-memo="[item.id, item.updated]">
    <!-- Expensive render -->
  </div>
</template>
```

### 12. TypeScript Rules (Future Enhancement)

#### 12.1 Progressive TypeScript Adoption
- Start with type annotations in critical areas
- Use JSDoc comments for type hints in JavaScript files
- Plan for full TypeScript migration in Phase 2

### 13. Style and CSS Rules

#### 13.1 Use Scoped Styles
```vue
<!-- ✅ Always scope component styles -->
<style scoped>
.ticket-list {
  /* styles */
}
</style>
```

#### 13.2 CSS Variable Usage
```css
/* ✅ Use CSS variables for theming -->
:root {
  --primary-color: #1890ff;
  --border-radius: 4px;
}
```

### 14. i18n Rules

#### 14.1 Use Vue I18n v9 Syntax
```javascript
// ✅ Composition API usage
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const label = t('ticket.title')

// For templates, use t() directly, not $t
// ✅ CORRECT
<template>{{ t('search') }}</template>

// ❌ INCORRECT 
<template>{{ $t('search') }}</template>
```

#### 14.2 i18n Loading Pattern
```javascript
// ✅ CORRECT - Follow Vue 2 pattern exactly
// i18n.js
export function updateApplicationLocale(lang) {
  if (i18n.global.locale !== lang) {
    if (!loadedLanguages.includes(lang)) {
      const moduleTranslationKey = modulesStore.currentModule?.getTranslationKey() || 'auth'
      return getLocaleDataApi(lang, [moduleTranslationKey])
        .then((localeMessages) => {
          const messages = Object.assign(localeMessages, {})
          i18n.global.setLocaleMessage(lang, messages)
          loadedLanguages.push(lang)
          window.globallyLocaleLoaded = true
          return setI18nLanguage(lang)
        })
    }
    return Promise.resolve(setI18nLanguage(lang))
  }
  return Promise.resolve(lang)
}

// ❌ INCORRECT - Don't load translations in components
// Components should NOT load translations themselves
```

#### 14.3 API Path for Translations
```javascript
// ✅ CORRECT - Use the same path as Vue 2
`/api/public/frontend/lang/data/${locale}`

// ❌ INCORRECT
`/public/frontend/lang/data/${locale}`
```

#### 14.4 Translation Keys
- Backend sends translation keys via API
- Keys are loaded on-demand when modules are accessed
- Use fallback values for development if keys are missing

### 15. Component Usage Patterns

#### 15.1 UI Component Hierarchy
```vue
<template>
  <!-- M-prefixed components (Custom Motadata UI) -->
  <MButton variant="primary" @click="handleClick">
    <MIcon name="plus" />
    Submit
  </MButton>
  
  <!-- Floto-prefixed components (Global base components) -->
  <!-- No import needed - globally registered -->
  <FlotoModal v-model:open="modalVisible">
    <FlotoForm @submit="handleSubmit">
      <!-- content -->
    </FlotoForm>
  </FlotoModal>
  
  <!-- Ant Design Vue 4 components -->
  <a-table :columns="columns" :data-source="data">
    <template #bodyCell="{ column, record }">
      <!-- content -->
    </template>
  </a-table>
</template>

<script setup>
// ✅ CORRECT - Only import non-global components
import { ref } from 'vue'
// No need to import MButton, MIcon - available in UI library
// No need to import FlotoModal, FlotoForm - globally registered
// Ant Design Vue components are auto-imported by unplugin-vue-components
</script>
```

#### 15.2 Component Import Examples
```javascript
// ✅ CORRECT - Component imports with .vue extension
import TicketForm from '@/modules/ticket/components/TicketForm.vue'
import DetailView from './components/detail/DetailView.vue'

// ✅ CORRECT - Store imports (no modules folder)
import { useTicketStore } from '@/state/ticket/ticketStore'
import { usePageComputed } from '@/state/page/helpers'

// ✅ CORRECT - Composable imports
import { useTicketPermissions } from '@/composables/useTicketPermissions'

// ❌ INCORRECT - Missing .vue extension
import TicketForm from '@/modules/ticket/components/TicketForm'

// ❌ INCORRECT - Using old Vuex pattern
import { TicketComputed } from '@/state/modules/ticket'
```

### 16. Migration Priority Rules

#### 16.1 Component Migration Order
1. Base/shared components first
2. Data picker components
3. Form components
4. List/table components
5. Detail/view components
6. Complex interaction components

#### 16.2 Feature Migration Priority
1. Core CRUD operations (List, Create, Edit, Delete)
2. Search and filtering
3. Basic actions (Assign, Status change)
4. Advanced features (Bulk operations, Merge, Transitions)
5. Nice-to-have features (Animations, Advanced UI)

## DO NOT Rules

1. **DO NOT** use Options API in new components
2. **DO NOT** use Vuex in migrated code - use Pinia
3. **DO NOT** use event bus patterns
4. **DO NOT** use old slot syntax
5. **DO NOT** use `.sync` modifier - use `v-model:propName`
6. **DO NOT** use `$listeners` - declare events explicitly
7. **DO NOT** use `$attrs` inheritance without `inheritAttrs: false`
8. **DO NOT** access `$children` or `$parent` directly
9. **DO NOT** use filters - use methods or computed properties
10. **DO NOT** mix Ant Design Vue versions

## Component Checklist

When migrating a component, ensure:

- [ ] Converted to Composition API with `<script setup>`
- [ ] Props defined with `defineProps`
- [ ] Events defined with `defineEmits`
- [ ] Lifecycle hooks updated to Vue 3 syntax
- [ ] v-model syntax updated
- [ ] Slots syntax updated
- [ ] Ant Design Vue components updated to v4 API
- [ ] Store access migrated to Pinia
- [ ] Error handling implemented
- [ ] Loading states handled
- [ ] Accessibility attributes maintained
- [ ] Component tested

## Reference Links

- [Vue 3 Migration Guide](https://v3-migration.vuejs.org/)
- [Ant Design Vue 4.x Documentation](https://4x.antdv.com/components/overview)
- [Pinia Documentation](https://pinia.vuejs.org/)
- [Vue Router 4 Guide](https://router.vuejs.org/)
- [Vue I18n Documentation](https://vue-i18n.intlify.dev/)

## Critical Reference Documents

When migrating ANY component or feature, ALWAYS reference:
1. **This rules.md** - For technical guidelines and patterns
2. **Vue 2 code** (`/vue2-code/src/`) - For understanding existing logic
3. **Vue 2 UI** (`/vue2-ui/src/`) - For UI component patterns
4. **ticket-module-comprehensive-analysis.md** - For complete feature inventory
5. **Current Vue 3 code** (`/src/`) - For already migrated patterns

## AI Assistant Workflow - Step-by-Step Methodology

When responding to migration tasks, AI assistants (Claude, Cursor, GPT, etc.) MUST follow this process:

### 1. Consult Relevant Guidance
- **First**: Check this `rules.md` for technical patterns
- **Second**: Review `ticket-module-comprehensive-analysis.md` for feature requirements
- **Third**: Examine Vue 2 implementation in `/vue2-code/src/` for business logic
- **Fourth**: Check existing Vue 3 code in `/src/` for already established patterns

### 2. Clarify Ambiguities
Before proceeding, ask for clarification on:
- Which specific component/feature to migrate
- Any custom business logic to preserve
- Performance requirements
- UI/UX changes allowed (if any)

### 3. Break Down & Plan
Create a clear plan that includes:
```markdown
## Migration Plan for [Component/Feature Name]

### Analysis
- Vue 2 location: [path]
- Dependencies: [list]
- Business logic: [summary]

### Migration Steps
1. [ ] Copy component structure
2. [ ] Convert to Composition API
3. [ ] Update Ant Design components
4. [ ] Migrate state management
5. [ ] Fix imports and paths
6. [ ] Test functionality

### Risk Assessment
- Complexity: [Low/Medium/High]
- Breaking changes: [list]
- Fallback plan: [description]
```

### 4. Task Execution
- **Trivial Tasks** (< 50 lines, single component): Proceed immediately
- **Non-Trivial Tasks**: Present plan to user for approval first

### 5. Track Progress
Use TODO comments in code:
```javascript
// TODO: [MIGRATION] Convert Vuex to Pinia
// TODO: [MIGRATION] Update Ant Design form validation
// DONE: [MIGRATION] Converted to Composition API
```

### 6. If Stuck, Re-plan
When blocked:
1. Document the blocker
2. Check if similar component already migrated
3. Propose alternative approach
4. Ask user for guidance

### 7. Update Documentation
After completing migration:
```javascript
/**
 * @migrated 2025-01-22
 * @from /vue2-code/src/modules/ticket/components/[name].vue
 * @changes
 * - Converted to Composition API
 * - Updated Ant Design v1 to v4
 * - Migrated Vuex to Pinia
 * @preserved All business logic and validations
 */
```

### 8. User Review Checklist
Present for review:
- [ ] Component renders without errors
- [ ] All props and events work
- [ ] Business logic preserved
- [ ] No console errors
- [ ] Performance acceptable
- [ ] Tests passing (if applicable)

### 9. Session Boundaries
If task requires fresh context:
```
"This migration task involves [X] components across [Y] modules. 
Recommend starting a fresh session to avoid context confusion. 
Save current progress: [list completed items]"
```

## Notes for AI Models

### Code Generation Rules
1. **ALWAYS check the Vue 2 implementation first** to understand business logic
2. **ALWAYS include .vue extension** in component imports
3. **NEVER import Floto components** - they are globally registered
4. **CHECK component prefixes**: M-components from UI library, Floto from global, a- from Ant Design
5. **USE the correct Pinia import pattern** - no 'modules' folder in path
6. **FOLLOW the workflow above** for all migration tasks
7. Reference this rules.md file for consistency
8. Follow the exact patterns shown in examples
9. Maintain the existing business logic while updating syntax
10. Preserve all accessibility features
11. Keep error messages and logging consistent
12. Document any deviations from these rules with justification
13. Suggest improvements that align with Vue 3 best practices
14. Flag any potential breaking changes or risks

### Migration Comment Template
Always add migration comments:
```javascript
// AIDEV-NOTE: Migrated from Vue 2 - [date]
// Original: /vue2-code/src/[path]
// Changes: [list key changes]
// Verified: [what was tested]
```

## Version

**Document Version**: 1.2.0
**Last Updated**: 2025-01-22
**Applies to**: Motadata ITSM Frontend - Ticket Module Migration

**Changes**:
- v1.1: Added project-specific conventions, UI component patterns, import requirements
- v1.2: Added AI Assistant Workflow methodology for consistent migration approach
