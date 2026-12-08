# Ant Design Vue Migration Guide: v1 to v4
## Motadata ITSM Frontend Project Migration Documentation

### Executive Summary
This document provides a comprehensive migration guide for upgrading the Motadata ITSM Frontend from Ant Design Vue v1.7.8 (Vue 2) to Ant Design Vue v4.2.6 (Vue 3). The migration involves significant breaking changes across component APIs, styling systems, and core framework dependencies.

---

## 1. Current State Analysis

### Project Structure
- **Vue 2 Project**: Located in `vue2-code/` with Ant Design v1.7.8
- **Vue 3 Project**: Main project with Ant Design v4.2.6
- **Custom UI Libraries**: 
  - `vue2-ui/`: Custom wrapper components for Vue 2
  - `ui/`: Migrated custom components for Vue 3

### Current Ant Design Usage in Your Project
Based on codebase analysis, your project uses:
- **ConfigProvider**: For global configuration and theming
- **Menu**: Navigation components in navbar
- **Progress**: Numeric slider components
- **Notification**: Global notification system
- **Form Components**: Via custom wrappers (MButton, FlotoForm, etc.)

---

## 2. Critical Breaking Changes

### 2.1 Framework Level Changes

#### Vue 2 → Vue 3 Core Changes
```javascript
// OLD (Vue 2)
new Vue({
  el: '#app',
  render: h => h(App)
})

// NEW (Vue 3)
import { createApp } from 'vue'
createApp(App).mount('#app')
```

#### Event System Changes
```javascript
// OLD (Vue 2)
this.$on('event', handler)
this.$off('event', handler)

// NEW (Vue 3)
// Use mitt or other event libraries
import mitt from 'mitt'
const emitter = mitt()
```

### 2.2 Ant Design Component API Changes

#### Visibility Props (Major Breaking Change)
All visibility-related props have been renamed from `visible` to `open`:

```vue
<!-- OLD (v1) -->
<a-modal :visible="showModal" />
<a-drawer :visible="showDrawer" />
<a-dropdown :visible="dropdownVisible" />
<a-tooltip :visible="tooltipVisible" />

<!-- NEW (v4) -->
<a-modal :open="showModal" />
<a-drawer :open="showDrawer" />
<a-dropdown :open="dropdownVisible" />
<a-tooltip :open="tooltipVisible" />
```

#### ConfigProvider Changes
```vue
<!-- OLD (v1) -->
<a-locale-provider :locale="locale">
  <App />
</a-locale-provider>

<!-- NEW (v4) -->
<a-config-provider :locale="locale" :theme="theme">
  <App />
</a-config-provider>
```

#### Form Validation Changes
```javascript
// OLD (v1) - Callback based
form.validateFields((errors, values) => {
  if (!errors) {
    console.log(values)
  }
})

// NEW (v4) - Promise based
try {
  const values = await form.validateFields()
  console.log(values)
} catch (errors) {
  console.error(errors)
}
```

### 2.3 Styling System Overhaul

#### CSS Import Changes
```javascript
// OLD (v1-v3)
import 'ant-design-vue/dist/antd.css'
// OR
import 'ant-design-vue/dist/antd.less'

// NEW (v4)
// No CSS import needed - CSS-in-JS
// Optional reset styles:
import 'ant-design-vue/dist/reset.css'
```

#### Theme Customization
```javascript
// OLD (v1) - Less variables
@import '~ant-design-vue/dist/antd.less';
@primary-color: #1890ff;

// NEW (v4) - ConfigProvider theme
<ConfigProvider :theme="{
  token: {
    colorPrimary: '#1677ff',
    borderRadius: 6,
  }
}">
```

### 2.4 Component-Specific Changes

#### Notification API
```javascript
// Your current usage
import { notification } from 'ant-design-vue'

// V4 usage remains similar but with updated options
notification.open({
  message: 'Title',
  description: 'Content',
  placement: 'topRight', // Placement options may have changed
})
```

#### Menu Component
```vue
<!-- OLD (v1) -->
<a-menu :selectedKeys="selectedKeys" :openKeys="openKeys">
  <a-menu-item key="1">Item 1</a-menu-item>
</a-menu>

<!-- NEW (v4) -->
<a-menu v-model:selectedKeys="selectedKeys" v-model:openKeys="openKeys">
  <a-menu-item key="1">Item 1</a-menu-item>
</a-menu>
```

#### Progress Component
```vue
<!-- Your current usage -->
import { Progress as AProgress } from 'ant-design-vue'
import 'ant-design-vue/es/progress/style/index'

<!-- V4 changes -->
import { Progress } from 'ant-design-vue'
// No style import needed
```

---

## 3. Removed/Deprecated Features

### Completely Removed
1. **LocaleProvider**: Use ConfigProvider instead
2. **BackTop**: Moved to FloatButton.BackTop
3. **babel-plugin-import**: No longer supported
4. **Less variables**: Replaced with CSS-in-JS tokens
5. **Tag visible prop**: Removed entirely

### Deprecated Components
```javascript
// OLD
<a-back-top />

// NEW
<a-float-button.back-top />
```

---

## 4. New Components in v4

- **Segmented**: Segmented control component
- **WaterMark**: Watermark for pages
- **QrCode**: QR code generator
- **FloatButton**: Floating action button (includes BackTop)
- **Tour**: Guide tour component

---

## 5. Migration Strategy for Your Project

### Phase 1: Preparation
1. **Audit current Ant Design usage**
   - [x] Identified: ConfigProvider, Menu, Progress, Notification
   - [ ] Review custom wrappers in `vue2-ui/` and `ui/`
   - [ ] Document all Ant Design component usages

2. **Update dependencies**
   ```json
   {
     "ant-design-vue": "^4.2.6",
     "vue": "^3.5.13",
     "vue-router": "^4.5.0",
     "pinia": "^3.0.1"  // Replace Vuex
   }
   ```

### Phase 2: Component Migration

#### ConfigProvider (App.vue)
```vue
<!-- Current (line 11) -->
import { ConfigProvider } from "ant-design-vue"

<!-- Migration needed -->
- Update theme configuration
- Remove any LocaleProvider usage
- Implement CSS-in-JS theming
```

#### Notification System (composables/useNotifications.js)
```javascript
// Current implementation should work but verify:
- Placement options
- Duration settings
- Custom styling
```

#### Menu Component (components/layout/navbar.vue)
```vue
<!-- Update v-model syntax -->
- Change :selectedKeys to v-model:selectedKeys
- Change :openKeys to v-model:openKeys
```

#### Progress Component (components/numeric-slider/progress-viewer.vue)
```javascript
// Remove style imports
- Remove: import 'ant-design-vue/es/progress/style/index'
```

### Phase 3: Custom UI Library Migration

Your custom UI libraries need updates:

1. **Component Wrappers** (`ui/components/`)
   - Update all `visible` props to `open`
   - Update v-model syntax for Vue 3
   - Remove Less imports

2. **Services** (`ui/services/`)
   - Update notification service
   - Migrate confirm dialogs
   - Update toast implementations

3. **Styles** (`ui/style/`)
   - Migrate from Less to CSS-in-JS
   - Update override styles
   - Implement theme tokens

### Phase 4: Testing & Validation

1. **Component Testing**
   ```bash
   npm run test
   ```

2. **Visual Regression**
   - Compare UI before/after migration
   - Verify theme consistency
   - Check responsive breakpoints

3. **Performance Testing**
   - Bundle size comparison
   - Runtime performance
   - Initial load time

---

## 6. Common Migration Issues & Solutions

### Issue 1: Visibility Props
```javascript
// Create a global search-replace script
const files = ['**/*.vue']
const replacements = [
  { from: ':visible=', to: ':open=' },
  { from: 'v-model:visible', to: 'v-model:open' }
]
```

### Issue 2: Form Validation
```javascript
// Wrapper function for backward compatibility
async function validateForm(form) {
  try {
    return await form.validateFields()
  } catch (errors) {
    throw errors
  }
}
```

### Issue 3: Theme Variables
```javascript
// Migration mapping
const themeMapping = {
  '@primary-color': 'colorPrimary',
  '@border-radius-base': 'borderRadius',
  '@font-size-base': 'fontSize'
}
```

---

## 7. Action Items Checklist

### Immediate Actions
- [ ] Backup current codebase
- [ ] Create migration branch
- [ ] Update package.json dependencies
- [ ] Install Vue 3 devtools

### Component Migration
- [ ] Update ConfigProvider usage
- [ ] Migrate Menu components
- [ ] Update Progress components
- [ ] Test Notification system
- [ ] Update all `visible` to `open`
- [ ] Remove Less imports
- [ ] Update v-model syntax

### Custom UI Library
- [ ] Audit all custom wrappers
- [ ] Update component props
- [ ] Migrate styling system
- [ ] Test all custom components

### Testing
- [ ] Unit tests passing
- [ ] E2E tests updated
- [ ] Visual regression tests
- [ ] Performance benchmarks

### Documentation
- [ ] Update component documentation
- [ ] Create migration notes
- [ ] Update README
- [ ] Train team on changes

---

## 8. Risk Assessment

### High Risk Areas
1. **Form Components**: Major architectural changes
2. **Custom Wrappers**: May need complete rewrite
3. **Theme System**: Complete overhaul from Less to CSS-in-JS
4. **Event System**: Vue 3 removes $on/$off

### Medium Risk Areas
1. **Notification System**: API mostly compatible
2. **Menu Components**: Syntax changes only
3. **Modal/Drawer**: Prop name changes

### Low Risk Areas
1. **Button Components**: Minimal changes
2. **Grid System**: Mostly compatible
3. **Icons**: Same usage pattern

---

## 9. Timeline Estimation

### Week 1-2: Preparation
- Dependency updates
- Environment setup
- Team training

### Week 3-4: Core Migration
- Framework migration
- Component updates
- API changes

### Week 5-6: Custom Components
- UI library migration
- Custom wrapper updates
- Style system migration

### Week 7-8: Testing & Fixes
- Comprehensive testing
- Bug fixes
- Performance optimization

### Week 9-10: Deployment
- Staging deployment
- User acceptance testing
- Production rollout

---

## 10. Resources & References

### Official Documentation
- [Ant Design Vue v4 Docs](https://antdv.com/components/overview)
- [Ant Design Vue v1 Docs](https://1x.antdv.com/docs/vue/introduce-cn/)
- [Vue 3 Migration Guide](https://v3-migration.vuejs.org/)

### Migration Tools
- [Vue 3 Migration Build](https://v3-migration.vuejs.org/migration-build.html)
- [ESLint Plugin Vue](https://eslint.vuejs.org/)
- [Vue DevTools](https://devtools.vuejs.org/)

### Support Channels
- GitHub Issues: Report bugs and issues
- Discord/Slack: Community support
- Stack Overflow: Technical questions

---

## Appendix A: Component Migration Map

| Component | v1 Import | v4 Import | Major Changes |
|-----------|-----------|-----------|---------------|
| ConfigProvider | `LocaleProvider` | `ConfigProvider` | Complete replacement |
| Modal | `Modal` | `Modal` | `visible` → `open` |
| Drawer | `Drawer` | `Drawer` | `visible` → `open` |
| Form | `Form` | `Form` | Validation API, no child hijacking |
| Menu | `Menu` | `Menu` | v-model syntax |
| Progress | `Progress` | `Progress` | No style import needed |
| Notification | `notification` | `notification` | Minor API changes |
| BackTop | `BackTop` | `FloatButton.BackTop` | Component moved |

## Appendix B: Build Configuration Changes

### Vite Configuration
```javascript
// vite.config.js updates needed
export default {
  plugins: [
    vue(),
    // Remove babel-plugin-import
  ],
  css: {
    preprocessorOptions: {
      less: {
        // Remove Ant Design Less variables
      }
    }
  }
}
```

### Webpack Configuration (if still using)
```javascript
// Remove babel-plugin-import from babel config
// Update CSS loaders for CSS-in-JS
```

---

*Document Version: 1.0*  
*Last Updated: 2025-08-24*  
*Prepared for: Motadata ITSM Frontend Team*