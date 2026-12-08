# Vue 3 Picker Component Binding - Quick Reference

## Core Rules

### Template Binding
- ✅ Use kebab-case: `@update:model-value="handleUpdate"`
- ❌ Never use camelCase: `@update:modelValue="handleUpdate"`

### Script Emits
- ✅ Use kebab-case: `emit('update:model-value', val)`
- ❌ Never use camelCase: `emit('update:modelValue', val)`

### Props
- ✅ Keep only `modelValue` prop
- ❌ Remove `value` prop (Vue 2 compatibility)
- ❌ Remove unnecessary computed properties

### Handlers
- ✅ Single `handleUpdate` function
- ❌ No duplicate handlers
- ❌ No redundant emit calls

## Migration Steps

1. **Template Changes**
   - Change `@update:modelValue` → `@update:model-value`
   - Remove `:value` binding
   - Use `:model-value="modelValue"` directly

2. **Props Cleanup**
   - Remove `value` prop
   - Remove `displayValue` computed
   - Keep only `modelValue`

3. **Emits Standardization**
   - Change `'update:modelValue'` → `'update:model-value'`
   - Remove `'update:value'`
   - Remove duplicate `'change'` if not needed

4. **Handler Consolidation**
   - Merge duplicate handlers into single `handleUpdate`
   - Remove unnecessary emit calls
   - Simplify logic

## Common Mistakes

- Mixed case usage in template vs script
- Keeping Vue 2 compatibility props
- Duplicate handlers with same logic
- Unnecessary computed properties
- Multiple emit calls for same event

## Testing Checklist

- v-model works correctly
- Reset functionality clears picker
- No duplicate events emitted
- Form re-render resets picker state
- Mandatory fields work properly
