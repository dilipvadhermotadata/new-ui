# Vue 3 Picker Component Binding Guide

## Overview
This guide explains the correct patterns for implementing v-model binding in Vue 3 picker components, based on the migration from Vue 2 to Vue 3.

## Key Principles

### 1. **Use kebab-case for template binding**
- ✅ **CORRECT**: `@update:model-value="handleUpdate"`
- ❌ **INCORRECT**: `@update:modelValue="handleUpdate"`

### 2. **Use camelCase for script definitions**
- ✅ **CORRECT**: `emit('update:model-value', val)`
- ❌ **INCORRECT**: `emit('update:modelValue', val)`

### 3. **Single source of truth**
- Use only `modelValue` prop (remove `value` prop for Vue 3)
- Remove unnecessary computed properties and duplicate handlers

## Migration Pattern

### ❌ **Vue 2 Style (Incorrect for Vue 3)**
```vue
<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :options="options"
    :model-value="displayValue"
    :value="displayValue"
    @update:modelValue="handleUpdate"
    @change="handleChange"
  />
</template>

<script setup>
const props = defineProps({
  modelValue: { type: [Number, String], default: undefined },
  value: { type: [Number, String], default: undefined }, // ❌ Remove this
  // ... other props
})

const emit = defineEmits(['update:modelValue', 'update:value', 'change', 'set-default-value'])

// ❌ Unnecessary computed
const displayValue = computed(() => (props.modelValue !== undefined ? props.modelValue : props.value))

// ❌ Duplicate handlers
const handleUpdate = (val) => {
  emit('update:modelValue', val)
  emit('update:value', val)
  emit('change', val)
}

const handleChange = (val) => {
  emit('update:modelValue', val)
  emit('update:value', val)
  emit('change', val)
}
</script>
```

### ✅ **Vue 3 Style (Correct)**
```vue
<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :options="options"
    :model-value="modelValue"
    @update:model-value="handleUpdate"
  />
</template>

<script setup>
const props = defineProps({
  modelValue: { type: [Number, String], default: undefined },
  // ... other props
})

const emit = defineEmits(['update:model-value', 'set-default-value'])

// ✅ Single handler
const handleUpdate = (val) => {
  emit('update:model-value', val)
}
</script>
```

## Complete Migration Checklist

### 1. **Template Changes**
- [ ] Change `@update:modelValue` to `@update:model-value`
- [ ] Remove `:value="displayValue"` binding
- [ ] Use `:model-value="modelValue"` directly
- [ ] Remove unnecessary `@change` handler if it duplicates `@update:model-value`

### 2. **Props Changes**
- [ ] Keep only `modelValue` prop
- [ ] Remove `value` prop (Vue 2 compatibility)
- [ ] Remove any computed properties that combine `modelValue` and `value`

### 3. **Emits Changes**
- [ ] Change `'update:modelValue'` to `'update:model-value'`
- [ ] Remove `'update:value'` emit
- [ ] Remove duplicate `'change'` emit if not needed

### 4. **Handler Changes**
- [ ] Consolidate duplicate handlers into single `handleUpdate`
- [ ] Remove unnecessary computed properties
- [ ] Simplify emit calls

## Examples by Component Type

### **Template Picker**
```vue
<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :searchable="searchable"
    :options="options"
    :unassigned-value="unassignedValue"
    :overlay-class-name="overlayClassName"
    :model-value="modelValue"
    @change="handleChange"
    @update:model-value="handleUpdate"
  />
</template>

<script setup>
const props = defineProps({
  moduleName: { type: String, required: true },
  searchable: { type: Boolean, default: true },
  overlayClassName: { type: String, default: 'picker-overlay wide-picker-overlay' },
  modelValue: { type: [Number, String, Object, Array], default: undefined },
})

const emit = defineEmits(['change', 'update:model-value', 'templateSelected'])

const handleUpdate = (val) => {
  emit('update:model-value', val)
  // Handle template selection logic
  const selected = loadedTemplates.value.find(t => t.id === val || t.key === val)
  if (selected) {
    emit('templateSelected', selected)
  } else {
    emit('templateSelected', null)
  }
}

const handleChange = (val) => {
  emit('change', val)
  // Same logic as handleUpdate for consistency
  const selected = loadedTemplates.value.find(t => t.id === val || t.key === val)
  if (selected) {
    emit('templateSelected', selected)
  } else {
    emit('templateSelected', null)
  }
}
</script>
```

### **Priority Picker**
```vue
<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :options="options"
    :model-value="modelValue"
    @update:model-value="handleUpdate"
  />
</template>

<script setup>
const props = defineProps({
  modelValue: { type: [Number, String], default: undefined },
  mandatory: { type: Boolean, default: false },
  multiple: { type: Boolean, default: false },
})

const emit = defineEmits(['update:model-value', 'set-default-value'])

const handleUpdate = (val) => {
  emit('update:model-value', val)
}
</script>
```

### **Urgency Picker**
```vue
<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :options="options"
    :model-value="modelValue"
    @update:model-value="handleUpdate"
  />
</template>

<script setup>
const props = defineProps({
  modelValue: { type: [Number, String], default: undefined },
  mandatory: { type: Boolean, default: false },
  multiple: { type: Boolean, default: false },
})

const emit = defineEmits(['update:model-value', 'set-default-value'])

const handleUpdate = (val) => {
  emit('update:model-value', val)
}
</script>
```

## Common Mistakes to Avoid

### 1. **Mixed Case Usage**
```vue
<!-- ❌ WRONG -->
@update:modelValue="handleUpdate"
emit('update:modelValue', val)

<!-- ✅ CORRECT -->
@update:model-value="handleUpdate"
emit('update:model-value', val)
```

### 2. **Duplicate Props**
```javascript
// ❌ WRONG - Vue 2 compatibility props
const props = defineProps({
  modelValue: { type: [Number, String], default: undefined },
  value: { type: [Number, String], default: undefined }, // Remove this
})

// ✅ CORRECT - Vue 3 only
const props = defineProps({
  modelValue: { type: [Number, String], default: undefined },
})
```

### 3. **Unnecessary Computed Properties**
```javascript
// ❌ WRONG - Unnecessary complexity
const displayValue = computed(() => 
  props.modelValue !== undefined ? props.modelValue : props.value
)

// ✅ CORRECT - Direct binding
:model-value="modelValue"
```

### 4. **Duplicate Handlers**
```javascript
// ❌ WRONG - Duplicate logic
const handleUpdate = (val) => {
  emit('update:modelValue', val)
  emit('update:value', val)
  emit('change', val)
}

const handleChange = (val) => {
  emit('update:modelValue', val)
  emit('update:value', val)
  emit('change', val)
}

// ✅ CORRECT - Single handler
const handleUpdate = (val) => {
  emit('update:model-value', val)
}
```

## Testing Your Migration

### 1. **Verify v-model works**
```vue
<!-- Parent component -->
<template>
  <YourPicker v-model="selectedValue" />
</template>

<script setup>
const selectedValue = ref(null)
</script>
```

### 2. **Check reset functionality**
- Ensure reset clears the picker value
- Verify form re-render resets picker state
- Test with mandatory fields

### 3. **Validate events**
- `update:model-value` should fire on selection
- Custom events (like `templateSelected`) should work
- No duplicate events should be emitted

## Summary

The key to successful Vue 3 picker migration is:
1. **Use kebab-case in templates** (`@update:model-value`)
2. **Use camelCase in scripts** (`emit('update:model-value')`)
3. **Remove Vue 2 compatibility props** (like `value`)
4. **Simplify handlers** (single `handleUpdate` function)
5. **Direct binding** (no unnecessary computed properties)

This pattern ensures proper v-model binding, clean code, and Vue 3 best practices.
