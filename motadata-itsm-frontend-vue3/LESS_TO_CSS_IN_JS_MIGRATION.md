# Less to CSS-in-JS Migration Guide
## Ant Design v1 (Less) → v4 (CSS-in-JS) Transformation

---

## Understanding the Fundamental Change

### What Changed?

#### Ant Design v1-v3: Less-based Theming
```less
// How it worked before:
// 1. Import Less files with variables
@import '~ant-design-vue/dist/antd.less';

// 2. Override Less variables
@primary-color: #099dd9;
@border-radius-base: 4px;

// 3. Less compiler processes and generates CSS
// 4. CSS gets bundled into your app
```

#### Ant Design v4: CSS-in-JS (Runtime Theming)
```javascript
// How it works now:
// 1. No CSS/Less imports needed
// 2. Styles are generated at runtime via JavaScript
// 3. Theme configuration via ConfigProvider
<ConfigProvider :theme="{ token: { colorPrimary: '#099dd9' } }">
  <App />
</ConfigProvider>
```

---

## What This Means for Your Project

### 1. No More Style Imports

#### ❌ OLD Way (Vue 2 / Ant Design v1)
```javascript
// vue2-ui/src/components/Grid/Row.vue
import Row from 'ant-design-vue/es/row';
import 'ant-design-vue/es/row/style';  // ← This doesn't exist in v4
import 'ant-design-vue/es/row/style/css'; // ← This doesn't exist in v4
```

#### ✅ NEW Way (Vue 3 / Ant Design v4)
```javascript
// ui/components/Grid/Row.vue
import { Row } from 'ant-design-vue';
// No style import needed - styles are injected automatically
```

### 2. Less Variables Don't Work Anymore

#### Your Current Less Variables (vue2-ui/src/style/variables.less)
```less
// These NO LONGER affect Ant Design components in v4
@primary-color: #099dd9;
@info-color: #3279be;
@success-color: #89c540;
@error-color: #f04e3e;
@border-radius-base: 4px;
@font-size-base: 14px;
```

#### How to Migrate These Variables

##### Option 1: ConfigProvider Theme Tokens (Recommended)
```javascript
// App.vue or main.js
import { ConfigProvider } from 'ant-design-vue';

const theme = {
  token: {
    // Color mappings
    colorPrimary: '#099dd9',        // @primary-color
    colorInfo: '#3279be',           // @info-color
    colorSuccess: '#89c540',        // @success-color
    colorError: '#f04e3e',          // @error-color
    
    // Size mappings
    borderRadius: 4,                // @border-radius-base
    fontSize: 14,                   // @font-size-base
    
    // Component specific
    controlHeight: 32,              // @btn-height-base
  },
  components: {
    Button: {
      controlHeightSM: 24,          // @btn-height-sm
    },
    Input: {
      colorBorder: '#dee5ed',       // @input-border-color
      colorBgContainerDisabled: '#eef2f6', // @input-disabled-bg
    },
    Select: {
      colorBorder: '#eef2f6',       // @select-border-color
    }
  }
};

// Use in your app
<ConfigProvider :theme="theme">
  <App />
</ConfigProvider>
```

##### Option 2: CSS Custom Properties (For Your Custom Components)
```css
/* Create a new file: ui/style/theme-variables.css */
:root {
  /* Map your old Less variables to CSS variables */
  --primary-color: #099dd9;
  --info-color: #3279be;
  --success-color: #89c540;
  --error-color: #f04e3e;
  --neutral-dark: #364658;
  --neutral-light: #a5bad0;
  --neutral-lighter: #dee5ed;
  --neutral-lightest: #eef2f6;
}

/* Use in your custom components */
.custom-component {
  color: var(--primary-color);
  border-color: var(--neutral-lighter);
}
```

---

## Variable Mapping Reference

### Color Variables
| Less Variable (v1) | CSS-in-JS Token (v4) | CSS Variable (Custom) |
|-------------------|---------------------|---------------------|
| `@primary-color` | `colorPrimary` | `--primary-color` |
| `@info-color` | `colorInfo` | `--info-color` |
| `@success-color` | `colorSuccess` | `--success-color` |
| `@error-color` | `colorError` | `--error-color` |
| `@warning-color` | `colorWarning` | `--warning-color` |
| `@text-color` | `colorText` | `--text-color` |
| `@heading-color` | `colorTextHeading` | `--heading-color` |
| `@disabled-color` | `colorTextDisabled` | `--disabled-color` |
| `@border-color-base` | `colorBorder` | `--border-color` |

### Size Variables
| Less Variable (v1) | CSS-in-JS Token (v4) | CSS Variable (Custom) |
|-------------------|---------------------|---------------------|
| `@font-size-base` | `fontSize` | `--font-size-base` |
| `@font-size-sm` | `fontSizeSM` | `--font-size-sm` |
| `@font-size-lg` | `fontSizeLG` | `--font-size-lg` |
| `@border-radius-base` | `borderRadius` | `--border-radius` |
| `@border-radius-sm` | `borderRadiusSM` | `--border-radius-sm` |
| `@padding-lg` | `paddingLG` | `--padding-lg` |
| `@padding-md` | `padding` | `--padding-md` |
| `@padding-sm` | `paddingSM` | `--padding-sm` |
| `@padding-xs` | `paddingXS` | `--padding-xs` |

### Component-Specific Variables
| Less Variable (v1) | CSS-in-JS Path (v4) | Notes |
|-------------------|-------------------|-------|
| `@btn-height-base` | `controlHeight` | Global token |
| `@btn-height-sm` | `components.Button.controlHeightSM` | Component token |
| `@input-border-color` | `components.Input.colorBorder` | Component token |
| `@input-disabled-bg` | `components.Input.colorBgContainerDisabled` | Component token |
| `@menu-item-height` | `components.Menu.itemHeight` | Component token |
| `@card-head-padding` | `components.Card.headerPadding` | Component token |
| `@tabs-horizontal-margin` | `components.Tabs.horizontalMargin` | Component token |

---

## Migration Steps for Your Project

### Step 1: Create Theme Configuration
```javascript
// src/config/theme.js
export const antdV4Theme = {
  token: {
    // Global tokens from your variables.less
    colorPrimary: '#099dd9',
    colorInfo: '#3279be',
    colorSuccess: '#89c540',
    colorError: '#f04e3e',
    colorWarning: '#f58518',
    
    // Typography
    fontSize: 14,
    fontSizeSM: 12,
    
    // Layout
    borderRadius: 4,
    
    // From your custom variables
    colorText: '#364658', // @neutral-dark
  },
  components: {
    Button: {
      controlHeightSM: 24, // @btn-height-sm
    },
    Input: {
      colorBorder: '#dee5ed', // @input-border-color
      colorBgContainerDisabled: '#eef2f6', // @input-disabled-bg
      controlOutline: '#3279be', // @outline-color
    },
    Select: {
      colorBorder: '#eef2f6', // @select-border-color
    },
    Form: {
      itemMarginBottom: 12, // @form-item-margin-bottom
    },
    Card: {
      paddingLG: 10, // @card-head-padding
      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)', // @card-shadow
    },
    Tabs: {
      horizontalMargin: '0 0 0 0', // @tabs-horizontal-margin
    },
    Collapse: {
      headerPadding: '6px 0 6px 40px', // @collapse-header-padding
    },
    Layout: {
      headerBg: '#364658', // @layout-header-background (@neutral-dark)
    }
  }
};
```

### Step 2: Apply Theme in App.vue
```vue
<!-- src/App.vue -->
<template>
  <a-config-provider :theme="theme" :locale="locale">
    <router-view />
  </a-config-provider>
</template>

<script setup>
import { ConfigProvider } from 'ant-design-vue';
import { antdV4Theme } from '@/config/theme';

const theme = antdV4Theme;
</script>
```

### Step 3: Migrate Custom Component Styles

#### For Components Using Less Variables
```less
// OLD: vue2-ui/src/components/Button/button.less
.custom-button {
  background: @primary-color;
  border-radius: @border-radius-base;
  color: @white;
  
  &:hover {
    background: @primary-dark;
  }
}
```

#### Convert to CSS with Variables
```css
/* NEW: ui/components/Button/button.css */
.custom-button {
  background: var(--ant-color-primary);
  border-radius: var(--ant-border-radius);
  color: white;
  
  &:hover {
    background: var(--ant-color-primary-hover);
  }
}
```

### Step 4: Handle Dynamic Theme Changes

#### CSS-in-JS Allows Runtime Theme Switching
```vue
<script setup>
import { ref } from 'vue';
import { ConfigProvider } from 'ant-design-vue';

const isDarkMode = ref(false);

const lightTheme = {
  token: {
    colorPrimary: '#099dd9',
    colorBgBase: '#ffffff',
  }
};

const darkTheme = {
  token: {
    colorPrimary: '#177ddc',
    colorBgBase: '#141414',
  },
  algorithm: 'dark', // Use dark algorithm
};

const currentTheme = computed(() => 
  isDarkMode.value ? darkTheme : lightTheme
);
</script>

<template>
  <ConfigProvider :theme="currentTheme">
    <App />
  </ConfigProvider>
</template>
```

---

## What Breaks and How to Fix It

### 1. Build Process Changes

#### ❌ Remove from webpack/vite config
```javascript
// vite.config.js or webpack.config.js
css: {
  preprocessorOptions: {
    less: {
      modifyVars: {
        '@primary-color': '#099dd9', // This doesn't work anymore
      },
      javascriptEnabled: true,
    }
  }
}
```

#### ✅ Just import Ant Design normally
```javascript
// No special config needed for Ant Design v4
```

### 2. Component Style Imports

#### ❌ Remove all style imports
```javascript
// Remove these from ALL your custom components
import 'ant-design-vue/es/button/style';
import 'ant-design-vue/es/button/style/css';
import 'ant-design-vue/es/button/style/index.less';
```

### 3. Custom Override Files

#### Your current overrides won't affect Ant components
```less
// vue2-ui/src/style/override/button.less
.ant-btn {
  // These overrides won't work on Ant Design v4 components
  border-radius: @border-radius-base;
}
```

#### Options to fix:

##### Option A: Use theme tokens
```javascript
// In theme config
components: {
  Button: {
    borderRadius: 4,
  }
}
```

##### Option B: Use CSS with higher specificity
```css
/* Use :global() in Vue SFC or add to global CSS */
:global(.ant-btn) {
  /* Your override */
}
```

##### Option C: Wrap with custom class
```vue
<div class="my-app">
  <a-button>Click</a-button>
</div>

<style>
.my-app .ant-btn {
  /* Your override */
}
</style>
```

---

## Quick Reference: Do's and Don'ts

### ✅ DO's
- Use ConfigProvider for theming
- Use theme tokens for Ant Design customization
- Use CSS variables for your custom components
- Test theme changes at runtime
- Keep custom component styles separate

### ❌ DON'Ts
- Don't import Ant Design style files
- Don't use Less variables for Ant components
- Don't modify webpack/vite Less config for Ant
- Don't expect Less compilation to affect Ant components
- Don't use babel-plugin-import for styles

---

## Testing Your Migration

### 1. Check Theme Application
```javascript
// In browser console
document.querySelector('.ant-btn')
  .computedStyleMap()
  .get('background-color')
// Should show your custom primary color
```

### 2. Verify No Style Import Errors
```bash
# Search for old style imports
grep -r "ant-design-vue.*style" src/
# Should return nothing
```

### 3. Test Dynamic Theme Changes
- Change theme at runtime
- Verify components update immediately
- Check for any unstyled components

---

## Summary

### The Big Picture
1. **Less → JavaScript**: Styles are now generated by JavaScript, not compiled from Less
2. **Static → Dynamic**: Themes can change at runtime without recompilation
3. **Files → Objects**: Theme configuration is now JavaScript objects, not Less files
4. **Import → Automatic**: No manual style imports needed

### Your Action Items
1. ✅ Remove all Ant Design style imports
2. ✅ Convert Less variables to theme tokens
3. ✅ Update build configuration
4. ✅ Test all themed components
5. ✅ Update documentation for team

---

*This is the fundamental shift from static CSS generation to dynamic runtime styling.*