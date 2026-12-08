import { ref, nextTick, onMounted, onUnmounted } from 'vue'
import {
  buildLayout,
  emptyValues,
  render,
  valuesFromText,
  sectionAt,
  typeKey,
  stepSection,
  commitText,
} from '../components/Datepicker/sectioned-input'

const POPUP_SELECTOR = '.mx-datepicker-popup'

/**
 * Owns the text a user types into a vue-datepicker-next input rendered through its `input` slot.
 * The library's own parser is bypassed so a half-typed value can never overwrite a calendar pick,
 * and invalid text stays visible instead of snapping back to the last value.
 *
 * When `format` has only fixed-width parts the input behaves like a sectioned field: focusing
 * shows the format as a mask, digits fill one part at a time and move on, arrows step a part.
 * Other formats keep free typing.
 *
 * @param {object} handlers
 * @param {(text: string) => Date | null} handlers.parse   validated Date, or null to reject
 * @param {(value: Date) => void} handlers.onCommit
 * @param {() => void} handlers.onClear                    text emptied
 * @param {() => void} handlers.onCancel                   Tab or Escape with nothing to commit
 * @param {(text: string) => void} handlers.onInvalid
 * @param {() => void} [handlers.onReset]           invalid text discarded without a commit
 * @param {() => string} [handlers.format]          moment format of the input text
 * @param {() => Date | undefined} [handlers.currentValue] committed value, shown in the mask on focus
 */
export function useTypedPickerInput({
  parse,
  onCommit,
  onClear,
  onCancel,
  onInvalid,
  onReset,
  format,
  currentValue,
}) {
  const typedText = ref(null)
  const hasInputError = ref(false)
  let pointerInPopup = false
  let reportedInvalidText = null

  // Sectioned editing session; layout is null while typing freely.
  let layout = null
  let values = []
  let active = 0
  let pending = ''
  let edited = false

  const select = (input) => {
    if (!layout || !input) return
    const { start, end } = layout.sections[active]
    nextTick(() => {
      if (document.activeElement === input) input.setSelectionRange(start, end)
    })
  }

  const show = () => {
    typedText.value = render(layout, values)
  }

  const startSession = () => {
    layout = format ? buildLayout(format()) : null
    if (!layout) return
    const current = currentValue?.()
    values = (current && valuesFromText(layout, formatDate(current))) || emptyValues(layout)
    active = 0
    pending = ''
    edited = false
    show()
  }

  // Drops the typed text so the input shows the committed value again.
  const reset = () => {
    const hadError = hasInputError.value
    typedText.value = null
    hasInputError.value = false
    reportedInvalidText = null
    layout = null
    edited = false
    if (hadError) onReset?.()
  }

  // Returns true when the text was committed or cleared.
  const commit = () => {
    if (typedText.value === null) return false
    if (layout && !edited) {
      reset()
      return false
    }
    const text = (layout ? commitText(layout, values) : typedText.value).trim()
    if (text === '') {
      reset()
      onClear()
      return true
    }
    const value = parse(text)
    if (!value) {
      hasInputError.value = true
      // Tab fails the commit and then blurs; report each bad text once.
      if (text !== reportedInvalidText) {
        reportedInvalidText = text
        onInvalid(text)
      }
      return false
    }
    reset()
    onCommit(value)
    return true
  }

  // Slot props minus the library's handlers and its readonly flag.
  const inputAttrs = (slotProps) => {
    // eslint-disable-next-line no-unused-vars
    const { value, readonly, onInput, onChange, onKeydown, onFocus, ...rest } = slotProps
    return rest
  }

  const displayValue = (slotProps) => (typedText.value !== null ? typedText.value : slotProps.value)

  const onFocus = (event) => {
    if (typedText.value !== null) return
    startSession()
    select(event.target)
  }

  const onClick = (event) => {
    if (!layout) return
    // An empty mask always starts at its first part, wherever the click landed.
    active = values.some(Boolean) ? sectionAt(layout, event.target.selectionStart ?? 0) : 0
    pending = ''
    select(event.target)
  }

  // Free typing, and the fallback for input that arrives without a keydown (IME, autofill, cut).
  const onInput = (event) => {
    layout = null
    typedText.value = event.target.value
  }

  const onPaste = (event) => {
    if (!layout) return
    const text = event.clipboardData?.getData('text') ?? ''
    const parsed = text && parse(text.trim())
    const filled = parsed && valuesFromText(layout, formatDate(parsed))
    if (!filled) return // leave the paste to onInput, which drops to free typing
    event.preventDefault()
    values = filled
    edited = true
    active = layout.sections.length - 1
    pending = ''
    show()
    select(event.target)
  }

  const formatDate = (date) => {
    const fmt = format?.()
    if (!fmt) return ''
    const pad = (n) => String(n).padStart(2, '0')
    // Rendered through the layout's own tokens so no locale data is involved.
    return fmt.replace(/YYYY|YY|MM|DD|HH|hh|mm|ss|A|a/g, (token) => {
      const hours = date.getHours()
      switch (token) {
        case 'YYYY':
          return String(date.getFullYear()).padStart(4, '0')
        case 'YY':
          return pad(date.getFullYear() % 100)
        case 'MM':
          return pad(date.getMonth() + 1)
        case 'DD':
          return pad(date.getDate())
        case 'HH':
          return pad(hours)
        case 'hh':
          return pad(hours % 12 || 12)
        case 'mm':
          return pad(date.getMinutes())
        case 'ss':
          return pad(date.getSeconds())
        case 'A':
          return hours < 12 ? 'AM' : 'PM'
        default:
          return hours < 12 ? 'am' : 'pm'
      }
    })
  }

  const onSectionKey = (event) => {
    const input = event.target
    const all = input.selectionStart === 0 && input.selectionEnd === input.value.length
    const last = layout.sections.length - 1
    const { key } = event

    if (key === 'ArrowLeft' || key === 'ArrowRight') {
      if (event.shiftKey) return
      event.preventDefault()
      active = key === 'ArrowLeft' ? Math.max(active - 1, 0) : Math.min(active + 1, last)
      pending = ''
    } else if (key === 'Home' || key === 'End') {
      event.preventDefault()
      active = key === 'Home' ? 0 : last
      pending = ''
    } else if (key === 'ArrowUp' || key === 'ArrowDown') {
      // Left unhandled, Arrow Down moves focus into the calendar (a11y.js): always with Alt, as in
      // MUI and the ARIA combobox pattern, and on an empty untouched field where there is nothing to step.
      const intoCalendar = event.altKey || (key === 'ArrowDown' && !edited && !values.some(Boolean))
      if (intoCalendar) return
      event.preventDefault()
      values = stepSection(layout, values, active, key === 'ArrowUp' ? 1 : -1)
      pending = ''
      edited = true
      show()
    } else if (key === 'Backspace' || key === 'Delete') {
      event.preventDefault()
      if (all) {
        values = emptyValues(layout)
        active = 0
      } else if (!values[active] && key === 'Backspace') {
        active = Math.max(active - 1, 0)
      } else {
        values = values.slice()
        values[active] = ''
      }
      pending = ''
      edited = true
      show()
    } else if (key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault()
      // With the whole text selected, typing starts the value over, as it would in a plain input.
      const start = all ? emptyValues(layout) : values
      const result = typeKey(layout, start, all ? 0 : active, all ? '' : pending, key)
      if (!result) return
      ;({ values, index: active, pending } = result)
      edited = true
      show()
    } else {
      return
    }
    select(input)
  }

  const onKeydown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      // Invalid text: close the popup so the field's error message is not hidden behind it.
      if (!commit() && hasInputError.value) onCancel()
    } else if (event.key === 'Tab') {
      if (!commit()) onCancel()
    } else if (event.key === 'Escape') {
      // Escape that throws typed text away should not also close a drawer or popover around the
      // field (the calendar may already be closed); an untouched field lets it through.
      const discardsText = hasInputError.value || (typedText.value !== null && (!layout || edited))
      if (discardsText) event.stopPropagation()
      reset()
      onCancel()
    } else {
      if (typedText.value === null) startSession()
      if (layout) onSectionKey(event)
    }
  }

  const onBlur = (event) => {
    // A click inside the popup, or keyboard focus moving into it, blurs the input first; let the
    // pick win over the typed text.
    if (pointerInPopup || event?.relatedTarget?.closest?.(POPUP_SELECTOR)) return
    if (layout && !edited) reset()
    else commit()
  }

  const onDocumentMousedown = (event) => {
    if (event.target?.closest?.(POPUP_SELECTOR)) {
      pointerInPopup = true
      setTimeout(() => {
        pointerInPopup = false
      }, 0)
    }
  }

  onMounted(() => document.addEventListener('mousedown', onDocumentMousedown, true))
  onUnmounted(() => document.removeEventListener('mousedown', onDocumentMousedown, true))

  return {
    typedText,
    hasInputError,
    reset,
    commit,
    inputAttrs,
    displayValue,
    onFocus,
    onClick,
    onInput,
    onPaste,
    onKeydown,
    onBlur,
  }
}
