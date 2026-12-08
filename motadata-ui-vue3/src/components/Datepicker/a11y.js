import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import moment from 'moment'

// vue-datepicker-next renders no ARIA and no keyboard support. decorate() maps its markup to ARIA
// roles; everything else works from those roles. ponytail: all third-party markup is listed in
// LIB and NAV_BUTTONS (written against vue-datepicker-next@1.0.3 + Ant form item); recheck them on upgrade.
const LIB = {
  calendar: '.mx-calendar',
  calendarHeading: '.mx-calendar-header-label > *',
  coveredCalendar: '.mx-date-time > .mx-calendar',
  timePanel: '.mx-time',
  timeList: '.mx-time-list',
  cell: 'td.cell',
  scroller: '.mx-scrollbar-wrap',
  selected: 'active',
  disabled: 'disabled',
  today: 'today',
  calendarIcon: '.mx-icon-calendar',
  formItem: '.ant-form-item',
  formLabel: '.ant-form-item-label label',
}
// unit → [previous, next] button
const NAV_BUTTONS = {
  month: ['.mx-btn-icon-left', '.mx-btn-icon-right'],
  year: ['.mx-btn-icon-double-left', '.mx-btn-icon-double-right'],
}
const TIME_FIELDS = { hour: 'hour', minute: 'minute', second: 'second', ampm: 'dayPeriod' }
const STEPS = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, PageUp: -1, PageDown: 1 }
// Right-to-left pages (Arabic) mirror the grid and the time columns, so Left/Right swap.
const MIRRORED = { ArrowLeft: 'ArrowRight', ArrowRight: 'ArrowLeft' }

// The browser words these in the app's language, so no translation keys. ITSM puts that language on
// <html lang> (setLanguageAttribute); moment.locale() stays 'en' because no moment locales are bundled.
function intlLabels() {
  const locale = document.documentElement.lang || undefined
  const relative = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
  let fields = null
  try {
    fields = new Intl.DisplayNames(locale, { type: 'dateTimeField' })
  } catch {
    // ponytail: browsers before 2022 lack dateTimeField; their time lists read the raw type.
  }
  return {
    nav: (unit, next) => relative.format(next ? 1 : -1, unit),
    field: (type) => (TIME_FIELDS[type] && fields?.of(TIME_FIELDS[type])) || type,
  }
}

const setAttrs = (el, attrs) => Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v))
const state = (el) => ({
  'aria-selected': el.classList.contains(LIB.selected),
  'aria-disabled': el.classList.contains(LIB.disabled),
})
const isReachable = (el) => !el.closest('[inert]') && el.getClientRects().length > 0

function setRoving(items) {
  const current =
    items.find((el) => el === document.activeElement) ||
    items.find((el) => el.matches('[aria-selected=true]')) ||
    items.find((el) => el.matches('[aria-current=date]')) ||
    items.find((el) => !el.matches('[aria-disabled=true]')) ||
    items[0]
  items.forEach((el) => (el.tabIndex = el === current ? 0 : -1))
}

// Where an arrow/Home/End key moves from a grid cell or time option; undefined if it doesn't.
function keyTarget(key, el) {
  if (el.matches('[role=option]')) {
    const items = [...el.parentElement.children]
    const lists = [...el.closest('[role=dialog]').querySelectorAll('[role=listbox]')]
    const side = lists[lists.indexOf(el.parentElement) + (key === 'ArrowRight' ? 1 : -1)]
    const i = items.indexOf(el)
    return {
      ArrowUp: items[i - 1],
      ArrowDown: items[i + 1],
      Home: items[0],
      End: items.at(-1),
      ArrowLeft: side?.querySelector('[tabindex="0"]'),
      ArrowRight: side?.querySelector('[tabindex="0"]'),
    }[key]
  }
  const rows = [...el.closest('table').rows]
    .map((tr) => [...tr.querySelectorAll('[role=gridcell]')])
    .filter((row) => row.length)
  const r = rows.findIndex((row) => row.includes(el))
  const c = rows[r].indexOf(el)
  const flat = rows.flat()
  const i = flat.indexOf(el)
  return {
    ArrowLeft: flat[i - 1],
    ArrowRight: flat[i + 1],
    ArrowUp: rows[r - 1]?.[c],
    ArrowDown: rows[r + 1]?.[c],
    Home: rows[r][0],
    End: rows[r].at(-1),
  }[key]
}

export function useDatepickerA11y({
  isOpen,
  popupId,
  inputRef,
  titleFormat = () => 'YYYY-MM-DD',
  open,
  close,
  clear,
}) {
  let popup = null
  let labels = null
  let focusOnOpen = false
  let restoring = false
  const labelledBy = ref()

  const observer = new MutationObserver(() => {
    decorate()
    // A panel switch (e.g. month -> date table) removes the focused cell.
    if (popup && document.activeElement === document.body) focusRoving()
  })

  function decorate() {
    if (!popup) return
    setAttrs(popup, { id: popupId, role: 'dialog' })
    // Named after the field's own label; the placeholder covers a field without one.
    if (labelledBy.value) popup.setAttribute('aria-labelledby', labelledBy.value)
    else if (inputRef.value?.placeholder)
      popup.setAttribute('aria-label', inputRef.value.placeholder)
    // The time panel is drawn over the calendar; keep the covered calendar out of Tab and AT (WCAG 2.4.11).
    popup
      .querySelector(LIB.coveredCalendar)
      ?.toggleAttribute('inert', !!popup.querySelector(LIB.timePanel))
    for (const [unit, buttons] of Object.entries(NAV_BUTTONS)) {
      buttons.forEach((selector, next) =>
        popup
          .querySelectorAll(selector)
          .forEach((btn) => btn.setAttribute('aria-label', labels.nav(unit, next))),
      )
    }
    popup.querySelectorAll(LIB.calendar).forEach((cal) => {
      const heading = [...cal.querySelectorAll(LIB.calendarHeading)].map((el) => el.textContent)
      const table = cal.querySelector('table')
      if (table) setAttrs(table, { role: 'grid', 'aria-label': heading.join(' ') })
    })
    const cells = [...popup.querySelectorAll(LIB.cell)]
    cells.forEach((td) =>
      setAttrs(td, {
        role: 'gridcell',
        ...state(td),
        'aria-current': td.classList.contains(LIB.today) ? 'date' : 'false',
        // The title is already in the org/user date format, so speech matches the field.
        ...(td.title && { 'aria-label': td.title }),
      }),
    )
    setRoving(cells)
    popup.querySelectorAll(LIB.timeList).forEach((list) => {
      const type = list.dataset.type
      setAttrs(list, { role: 'listbox', 'aria-label': labels.field(type) })
      const items = [...list.children]
      items.forEach((li) => setAttrs(li, { role: 'option', ...state(li) }))
      setRoving(items)
    })
  }

  function focusItem(el) {
    el.tabIndex = 0
    // A page scroll would trip MDatePicker's close-on-scroll handler.
    el.focus({ preventScroll: true })
    decorate()
    const wrap = el.closest(LIB.scroller)
    if (wrap) {
      const offset = el.getBoundingClientRect().top - wrap.getBoundingClientRect().top
      if (offset < 0 || offset + el.offsetHeight > wrap.clientHeight) wrap.scrollTop += offset
    }
  }

  function focusRoving() {
    const el = [...(popup?.querySelectorAll('[tabindex="0"]') ?? [])].find(isReachable)
    if (el) focusItem(el)
  }

  async function moveDate(e, td, key) {
    e.preventDefault()
    const unit = key.startsWith('Page') ? (e.shiftKey ? 'year' : 'month') : 'day'
    const format = titleFormat()
    const wanted = moment(td.title, format).add(STEPS[key], unit).format(format)
    const find = () => popup?.querySelector(`td[title="${wanted}"]`)
    if (!find()) {
      // Off the visible month: page the calendar with its own nav button.
      const [previous, next] = NAV_BUTTONS[unit === 'year' ? 'year' : 'month']
      popup.querySelector(STEPS[key] > 0 ? next : previous)?.click()
      await nextTick()
    }
    const cell = find()
    if (cell) focusItem(cell)
  }

  // The popup is appended to <body>, so Tab would otherwise leave it for the end of the page.
  function trapTab(e) {
    const stops = [...popup.querySelectorAll('button:not([disabled]), [tabindex="0"]')].filter(
      isReachable,
    )
    const i = stops.indexOf(document.activeElement)
    e.preventDefault()
    // Focus off the stops (i = -1, e.g. a clicked disabled day) wraps like the first stop.
    stops
      .at(e.shiftKey ? Math.max(i, 0) - 1 : (i + 1) % stops.length)
      ?.focus({ preventScroll: true })
  }

  function onKeydown(e) {
    const el = e.target
    const key = (getComputedStyle(popup).direction === 'rtl' && MIRRORED[e.key]) || e.key
    if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      close()
    } else if (e.key === 'Tab') {
      trapTab(e)
    } else if (!el.matches('[role=gridcell], [role=option]')) {
      return
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (!el.matches('[aria-disabled=true]')) el.click()
    } else if (el.title && STEPS[key]) {
      moveDate(e, el, key)
    } else {
      const target = keyTarget(key, el)
      if (target) {
        e.preventDefault()
        focusItem(target)
      }
    }
  }

  watch(isOpen, async (open) => {
    if (!open) {
      // Runs before the DOM update, so the closing popup still holds focus here.
      const hadFocus = popup?.contains(document.activeElement)
      observer.disconnect()
      popup = null
      if (hadFocus) {
        await nextTick()
        restoring = true
        inputRef.value?.focus({ preventScroll: true })
        restoring = false
      }
      return
    }
    await nextTick()
    labels = intlLabels()
    popup = document.querySelector(`.${popupId}`)
    if (!popup) return
    popup.addEventListener('keydown', onKeydown)
    observer.observe(popup, { subtree: true, childList: true, attributeFilter: ['class', 'title'] })
    decorate()
    if (focusOnOpen) focusRoving()
    focusOnOpen = false
  })

  // The icon isn't focusable, so a click on it left focus on the nearest focusable ancestor (a
  // drawer's panel), out of reach of the keys. An icon click opens straight into the calendar.
  function onCalendarIconMousedown(e) {
    if (!inputRef.value || inputRef.value.disabled) return
    e.preventDefault()
    if (popup) focusRoving()
    else {
      focusOnOpen = true
      if (!isOpen.value) open()
    }
  }
  let calendarIcon = null

  onMounted(() => {
    calendarIcon = inputRef.value?.parentElement?.querySelector(LIB.calendarIcon)
    calendarIcon?.addEventListener('mousedown', onCalendarIconMousedown)
    // FlotoFormItem doesn't pass `name`, so Ant's <label> has no `for`; link to it directly.
    const label = inputRef.value?.closest(LIB.formItem)?.querySelector(LIB.formLabel)
    if (!label) return
    label.id ||= `${popupId}-label`
    labelledBy.value = label.id
  })

  onBeforeUnmount(() => {
    observer.disconnect()
    calendarIcon?.removeEventListener('mousedown', onCalendarIconMousedown)
  })

  // The keyboard path into the popup (WCAG 2.1.1). An editable input keeps Space and Delete for
  // typing, and keys that typed entry already handled (Enter commits) are skipped.
  function onInputKeydown(e) {
    const readOnly = e.target.readOnly
    // Escape closes only the popup, not an enclosing drawer or modal. Typed entry may already have
    // closed it (isOpen is false), but `popup` is cleared by the watcher after this event.
    if (e.key === 'Escape' && popup) e.stopPropagation()
    if (e.defaultPrevented) return
    if (e.key === 'ArrowDown' || e.key === 'Enter' || (readOnly && e.key === ' ')) {
      e.preventDefault()
      if (popup) focusRoving()
      else focusOnOpen = true
      if (!isOpen.value) open()
    } else if (e.key === 'Escape' && isOpen.value) {
      e.preventDefault()
      close()
    } else if (readOnly && (e.key === 'Delete' || e.key === 'Backspace')) {
      // The clear icon is mouse-only (hover, not focusable).
      e.preventDefault()
      clear()
    }
  }

  return {
    labelledBy,
    onInputKeydown,
    // The library reopens the popup on input focus; callers skip that while focus is restored.
    isRestoringFocus: () => restoring,
  }
}
