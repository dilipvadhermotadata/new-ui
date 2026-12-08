import { provide, inject } from 'vue'

// Custom (form-builder) fields render through FormConsumer, not
// PinnableFieldRow, so a detail sidebar pins them through provide/inject: the
// panel wraps each form instance in CustomFieldPinProvider (mode 'pinned' for
// the Pinned card, 'unpinned' for the field's own card), the form filters its
// field list by mode (applyCustomFieldPin, @data/form) and field.vue hands
// FlotoFormItem a FieldRowLabel (label, *, pin) through FORM_ITEM_LABEL.
// Deliberately import-light: FlotoFormItem pulls FORM_ITEM_LABEL from here.
export const CUSTOM_FIELD_PIN_PREFIX = 'custom:'
export const CUSTOM_FIELD_PIN = Symbol('customFieldPin')
export const FORM_ITEM_LABEL = Symbol('formItemLabel')

export function customFieldPinKey(field) {
  return `${CUSTOM_FIELD_PIN_PREFIX}${field.id}`
}

export function provideCustomFieldPin(context) {
  provide(CUSTOM_FIELD_PIN, context)
}

export function useCustomFieldPin() {
  return inject(CUSTOM_FIELD_PIN, null)
}

// Pinned keys whose field exists in `fields` (sections flattened). Storage can
// hold keys this form never renders — a field pinned on a sibling module that
// shares the storage key, or one since deleted — and they must not count.
export function activeCustomFieldPinKeys(pinnedKeys, fields) {
  const present = new Set(
    (fields || [])
      .flatMap((f) => (f.type === 'section' ? f.fields || [] : [f]))
      .map(customFieldPinKey)
  )
  return pinnedKeys.filter((key) => present.has(key))
}
