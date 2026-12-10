/**
 * Suggested: Select. ONE select replaces FlotoDropdownPicker and every domain
 * picker (technician, status, priority, location …). Pickers become data
 * adapters that pass `options`, not separate components.
 */
import { h } from 'vue'
import usage from '../../_shared/usage.json'
import DsSelect from '../DsSelect.vue'
import DsFormField from '../DsFormField.vue'
import { used, usesOf, usesOfAll, cell, row, today, variants } from '../helpers'

// Every product picker / selector that is a list of options. Date and time
// pickers go to DatePicker; FlotoSearchSelector is a saved-search menu.
const DATE_LIKE = /Date|Time(?!Zone)|Daytime|EstimatedTime/
const PICKERS = Object.keys(usage.components)
  .filter((n) => /^Floto\w*(Picker|Selector)$/.test(n) && !DATE_LIKE.test(n) && n !== 'FlotoSearchSelector' && n !== 'FlotoDropdownPicker')
  .sort((a, b) => usesOf(b) - usesOf(a))
const EXTRA = ['FlotoValueInput', 'FlotoTagsInput', 'FlotoTagInput']
const DOMAIN = [...PICKERS, ...EXTRA.filter((n) => usesOf(n) > 0)]

const TECHS = [
  { value: 1, label: 'Aarav Mehta', description: 'Service desk · L1', group: 'Service desk' },
  { value: 2, label: 'Priya Shah', description: 'Service desk · L2', group: 'Service desk' },
  { value: 3, label: 'Rohan Iyer', description: 'Network', group: 'Network team' },
  { value: 4, label: 'Sara Khan', description: 'Network', group: 'Network team' },
  { value: 5, label: 'Vikram Rao', description: 'On leave', group: 'Network team', disabled: true },
]
const STATUS = [{ value: 'open', label: 'Open' }, { value: 'progress', label: 'In progress' }, { value: 'pending', label: 'Pending' }, { value: 'resolved', label: 'Resolved' }, { value: 'closed', label: 'Closed' }]
const PRIORITY = [{ value: 'low', label: 'Low' }, { value: 'medium', label: 'Medium' }, { value: 'high', label: 'High' }, { value: 'urgent', label: 'Urgent' }]

const sel = (props, width = 240) => () => h('div', { style: `width:${width}px` }, [h(DsSelect, { options: TECHS, placeholder: 'Select technician', ...props })])
const fmt = (n) => n.toLocaleString('en-US')

// Today: the real product pickers. Options use the product shape { key, text }.
const TEAMS = [{ key: 1, text: 'Service Desk' }, { key: 2, text: 'Network Team' }, { key: 3, text: 'Database Team' }, { key: 4, text: 'Field Support' }]
const TEAMS_DS = TEAMS.map((o) => ({ value: o.key, label: o.text }))
const W = (render, width = 240) => () => h('div', { style: `width:${width}px` }, [render()])
const fdp = (props, width) => W(today('FlotoDropdownPicker', { options: TEAMS, asInput: true, ...props }), width)
const team = (props, width) => sel({ options: TEAMS_DS, placeholder: 'Select group', ...props }, width)
// Pickers with hand-written rows below; every other picker gets one generated row.
const OWN_ROWS = ['FlotoTechnicianPicker', 'FlotoStatusPicker', 'FlotoPriorityPicker', 'FlotoTagsPicker']
const words = (n) => n.replace(/^Floto|Picker$|Selector$|Input$/g, '').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^(UC|CI)/, '$1 ').trim().split(' ').map((w) => (/^(UC|CI)$/.test(w) ? w : w.toLowerCase())).join(' ')
const an = (w) => (/^[aeiou]/.test(w) ? `an ${w}` : `a ${w}`)
const pickerRow = (n) => ({
  title: `Pick ${an(words(n))}`,
  where: `Every ${words(n)} field in forms and filters`,
  from: [n],
  // moduleName: several pickers require it (their lists differ per module).
  today: W(today(n, { asInput: true, moduleName: 'request', ...(n === 'FlotoModuleSelector' ? { modelValue: 'request' } : {}) }), 260),
  todayNote: `A separate ${words(n)} picker with its own trigger, list and loading code.`,
  suggested: sel({ options: [], placeholder: `Select ${words(n)}` }, 260),
  change: `The one Select, the same as every other field; the ${words(n)} list is loaded by a small data adapter.`,
  count: usesOf(n),
})

export default {
  id: 'Select',
  group: 'Forms',
  component: 'DsSelect',
  replaces: ['FlotoDropdownPicker', ...DOMAIN, 'MSelect', 'MSelectOption', 'FlotoColorSelect', 'FlotoRequesterEmail', 'FlotoDropdownTrigger'],
  title: 'Select',
  summary:
    'The product’s select box (32px, light border, white chips with a border), with the same 0.8rem text as inputs (today the select uses 14px). One Select for every list in the product: single or multiple, with search, groups, descriptions, empty and loading states. Domain pickers (Technician, Status, Priority, Location …) stop being components: each becomes a small data adapter that fetches options and passes them to the same Select, so they all look and behave the same.',
  before: `FlotoDropdownPicker (${usesOf('FlotoDropdownPicker')}) + ${DOMAIN.length} domain pickers (${fmt(usesOfAll(DOMAIN))} uses), each with its own asInput / textOnly / asTag / size / dropdownSize flags`,
  after: '1 component · single or multiple · 2 sizes · options come from data adapters',
  api: [
    { prop: 'options', values: '[{ value, label, description?, group?, disabled? }]', default: '[]', note: 'From a data adapter: useTechnicianOptions(), useStatusOptions(module) …' },
    { prop: 'multiple', values: 'boolean', default: 'false', note: 'Chips in the control, "+N" after maxChips (2). Checkboxes in the menu.' },
    { prop: 'searchable', values: 'boolean', default: 'false', note: 'Turn on for more than 8 options. Remote search = adapter with a query.' },
    { prop: 'clearable', values: 'boolean', default: 'false', note: 'Only for optional fields.' },
    { prop: 'size', values: 'sm 28px · md 32px', default: 'md', note: 'Same heights as TextField and Button.' },
    { prop: 'loading / disabled / invalid', values: 'boolean', default: 'false', note: 'loading shows a spinner in the control and the menu.' },
    { prop: 'placeholder / emptyText', values: 'string', default: '"Select" · "No results"', note: 'Placeholder names the thing: "Select technician".' },
    { prop: '#prefix', values: 'slot', default: '—', note: 'Status dot, priority icon or avatar in front of the value.' },
  ],
  useCases: [
    {
      title: 'Pick a value in a form',
      where: 'Group, category, type fields',
      today: fdp({ modelValue: 2 }),
      todayNote: 'Drawn as a form box only when "asInput" is set; the box differs from text fields.',
      suggested: team({ modelValue: 2 }),
      change: 'One select look: the same box, height and focus as text fields, with a chevron on the right.',
      count: used('FlotoDropdownPicker', 'asInput', ['true', '(dynamic)']),
    },
    {
      title: 'Pick a value inline',
      where: 'Fields on detail pages and in toolbars',
      today: fdp({ asInput: false, modelValue: 2 }),
      todayNote: 'Looks like plain text with no box or arrow, so it is hard to tell it can be changed.',
      suggested: team({ modelValue: 2, size: 'sm' }, 200),
      change: 'Same select box everywhere; the small size is used in toolbars.',
      count: usesOf('FlotoDropdownPicker') - used('FlotoDropdownPicker', 'asInput', ['true', '(dynamic)']),
    },
    {
      title: 'Search a long list',
      where: 'Lists with more than about 10 options',
      today: fdp({ searchable: true }),
      todayNote: 'Search is switched on per screen; long lists without it are scrolled by hand.',
      suggested: sel({ searchable: true, multiple: false, modelValue: 2 }),
      change: 'A search box at the top of the list, the same on every long list.',
      count: used('FlotoDropdownPicker', 'searchable', ['true', '(dynamic)']),
    },
    {
      title: 'Pick several values',
      where: 'Watchers, tags, groups',
      today: fdp({ multiple: true, modelValue: [1, 2, 3] }, 280),
      todayNote: 'Selected items as tags in one line, with a "+N" count for the rest.',
      suggested: team({ multiple: true, modelValue: [1, 2, 3] }, 280),
      same: true,
      change: 'Looks and works the same.',
      count: used('FlotoDropdownPicker', 'multiple', ['true', '(dynamic)']),
    },
    {
      title: 'Clear the value',
      where: 'Optional fields',
      today: variants([['clear hidden', fdp({ allowClear: false, modelValue: 2 }, 180)], ['clear shown', fdp({ allowClear: true, modelValue: 2 }, 180)]]),
      todayNote: 'The clear button is hidden on some selects and shown on others, with no rule.',
      suggested: team({ modelValue: 2, clearable: true }),
      change: 'Clear button only on optional fields, never on required ones.',
      count: used('FlotoDropdownPicker', 'allowClear', ['true', 'false']),
    },
    {
      title: 'Locked value',
      where: 'Fields the user cannot change',
      today: fdp({ disabled: true, modelValue: 2 }),
      todayNote: 'Greyed-out box.',
      suggested: team({ modelValue: 2, disabled: true }),
      same: true,
      change: 'Looks and works the same.',
      count: used('FlotoDropdownPicker', 'disabled', ['(dynamic)', 'true']),
    },
    {
      title: 'Assign a technician',
      where: 'Assignee on requests, problems, changes, tasks',
      from: ['FlotoTechnicianPicker'],
      today: W(today('FlotoTechnicianPicker', { asInput: true, modelValue: 101 }), 260),
      todayNote: 'A separate technician picker with avatars and its own loading code.',
      suggested: sel({ options: TECHS, modelValue: 2, searchable: true }, 260),
      change: 'The one Select, with name, team and avatar in the list; the technician list comes from a data adapter.',
      count: usesOf('FlotoTechnicianPicker'),
    },
    {
      title: 'Assign several technicians',
      where: 'Watchers, approvers',
      from: ['FlotoTechnicianPicker'],
      today: W(today('FlotoTechnicianPicker', { asInput: true, multiple: true, modelValue: [100, 102] }), 300),
      todayNote: 'Selected technicians shown in the technician picker’s own style.',
      suggested: sel({ options: TECHS, multiple: true, modelValue: [1, 3] }, 300),
      change: 'The same chips and "+N" count as every other multi-select.',
      count: used('FlotoTechnicianPicker', 'multiple', ['true']),
    },
    {
      title: 'Set the status',
      where: 'Status on requests, problems, changes',
      from: ['FlotoStatusPicker'],
      today: W(today('FlotoStatusPicker', { asInput: true, moduleName: 'request', modelValue: 2 }), 240),
      todayNote: 'A separate status picker; on some screens shown as a coloured tag instead of a field.',
      suggested: sel({ options: STATUS, modelValue: 'progress', placeholder: 'Select status' }),
      change: 'The one Select in forms; the coloured status is shown as a Badge where it is only displayed.',
      count: usesOf('FlotoStatusPicker'),
    },
    {
      title: 'Set the priority',
      where: 'Priority on requests and tasks',
      from: ['FlotoPriorityPicker'],
      today: W(today('FlotoPriorityPicker', { modelValue: 3 }), 220),
      todayNote: 'A separate priority picker with coloured labels.',
      suggested: sel({ options: PRIORITY, modelValue: 'high', placeholder: 'Select priority' }, 220),
      change: 'The one Select, the same as every other field.',
      count: usesOf('FlotoPriorityPicker'),
    },
    {
      title: 'Enter several emails or tags',
      where: 'CC emails, tags, domains',
      from: ['FlotoTagsPicker'],
      today: W(today('FlotoTagsPicker', { modelValue: ['vpn', 'laptop'] }), 320),
      todayNote: 'Tags with an add button; the tag colour and spacing differ from other chips.',
      suggested: sel({ multiple: true, options: [{ value: 'vpn', label: 'vpn' }, { value: 'laptop', label: 'laptop' }], modelValue: ['vpn', 'laptop'] }, 320),
      change: 'The Select in multiple mode, with the same chips as every other multi-select.',
      count: usesOf('FlotoTagsPicker'),
    },
    {
      title: 'Library select used directly',
      where: 'A few settings screens',
      from: ['MSelect', 'MSelectOption'],
      today: W(today('MSelect', { options: TEAMS_DS, value: 2 }), 240),
      todayNote: 'The library select, which looks different from the product pickers.',
      suggested: team({ modelValue: 2 }),
      change: 'The one Select, the same as every other field.',
      count: usesOfAll(['MSelect', 'MSelectOption']),
    },
    {
      title: 'Type ahead with suggestions',
      where: 'Requester email (free text: see AutoComplete)',
      from: ['FlotoRequesterEmail'],
      today: W(today('MAutoComplete', { options: [{ value: 'priya.shah@company.com' }, { value: 'priya.k@company.com' }], value: 'priya', placeholder: 'Type an email' }), 260),
      todayNote: 'A free-text box that suggests matches.',
      suggested: sel({ searchable: true, options: [{ value: 'a', label: 'priya.shah@company.com' }], placeholder: 'Type an email' }, 260),
      change: 'The Select with search, which also accepts a new value.',
      count: usesOf('FlotoRequesterEmail'),
    },
    {
      title: 'Pick a colour',
      where: 'Colour of tags, statuses, categories',
      from: ['FlotoColorSelect'],
      today: W(today('FlotoColorSelect', { modelValue: '#1E88E5' }), 240),
      todayNote: 'A separate colour picker field.',
      suggested: sel({ options: [{ value: 'blue', label: 'Blue' }, { value: 'green', label: 'Green' }, { value: 'orange', label: 'Orange' }], modelValue: 'blue', placeholder: 'Select colour' }),
      change: 'The one Select with a colour swatch in front of each option.',
      count: usesOf('FlotoColorSelect'),
    },
    {
      title: 'Picker trigger on detail pages',
      where: 'Priority, status, group shown at the top of a request',
      from: ['FlotoDropdownTrigger'],
      today: W(today('FlotoDropdownTrigger', { currentItem: { name: 'High', color: '#F26B3A' }, lable: 'Priority', iconName: 'priority', customIcon: true, toggle: () => {} }), 260),
      todayNote: 'A custom trigger with icon, label and value, drawn differently from form fields.',
      suggested: () => h('div', { style: 'width:220px' }, [h(DsFormField, { label: 'Priority' }, () => h(DsSelect, { options: PRIORITY, modelValue: 'high', size: 'sm' }))]),
      change: 'The Select trigger, with the same look as every other select.',
      count: usesOf('FlotoDropdownTrigger'),
    },
    ...DOMAIN.filter((n) => !OWN_ROWS.includes(n)).map(pickerRow),
  ],
  sections: [
    {
      title: 'single and multiple',
      items: [
        cell('single · empty', sel({})),
        cell('single · value', sel({ modelValue: 2 })),
        cell('multiple · chips', sel({ multiple: true, modelValue: [1, 2] })),
        cell('multiple · +N overflow', sel({ multiple: true, modelValue: [1, 2, 3, 4] })),
      ],
    },
    {
      title: 'menu',
      hint: 'drawn open for review',
      items: [
        cell('single · groups · descriptions', sel({ modelValue: 2, staticMenu: true, activeIndex: 2 })),
        cell('multiple · searchable', sel({ multiple: true, searchable: true, modelValue: [1, 3], staticMenu: true })),
        cell('search · no results', sel({ searchable: true, staticMenu: true, staticQuery: 'zzz' })),
        cell('loading', sel({ loading: true, staticMenu: true })),
      ],
    },
    {
      title: 'size',
      items: [cell('sm · 28px', sel({ size: 'sm', options: STATUS, modelValue: 'open' }, 180)), cell('md · 32px (default)', sel({ options: STATUS, modelValue: 'open' }, 180))],
    },
    {
      title: 'states',
      items: [
        cell('default', sel({ options: PRIORITY, placeholder: 'Select priority' }, 200)),
        cell('hover', sel({ options: PRIORITY, placeholder: 'Select priority', forceState: 'hover' }, 200)),
        cell('focus', sel({ options: PRIORITY, modelValue: 'high', forceState: 'focus' }, 200)),
        cell('invalid', sel({ options: PRIORITY, placeholder: 'Select priority', invalid: true }, 200)),
        cell('disabled', sel({ options: PRIORITY, modelValue: 'medium', disabled: true }, 200)),
        cell('clearable', sel({ options: PRIORITY, modelValue: 'urgent', clearable: true }, 200)),
      ],
    },
    {
      title: 'pickers become data',
      hint: 'same Select, different options',
      items: [
        cell('Assignee  ← FlotoTechnicianPicker', () => h('div', { style: 'width:240px' }, [h(DsFormField, { label: 'Assignee' }, () => h(DsSelect, { options: TECHS, modelValue: 3, searchable: true }))])),
        cell('Status  ← FlotoStatusPicker', () => h('div', { style: 'width:200px' }, [h(DsFormField, { label: 'Status' }, () => h(DsSelect, { options: STATUS, modelValue: 'progress' }))])),
        cell('Priority  ← FlotoPriorityPicker', () => h('div', { style: 'width:200px' }, [h(DsFormField, { label: 'Priority' }, () => h(DsSelect, { options: PRIORITY, modelValue: 'high' }))])),
        cell('CC emails  ← FlotoTagsPicker', () => h('div', { style: 'width:280px' }, [h(DsFormField, { label: 'CC', optional: true }, () => h(DsSelect, { multiple: true, options: [{ value: 'a', label: 'it@company.com' }, { value: 'b', label: 'ops@company.com' }], modelValue: ['a', 'b'] }))])),
      ],
    },
    {
      title: 'in context',
      hint: 'table toolbar filters (sm)',
      items: [
        cell('filters', () =>
          row([
            h('div', { style: 'width:150px' }, [h(DsSelect, { size: 'sm', options: STATUS, modelValue: 'open' })]),
            h('div', { style: 'width:150px' }, [h(DsSelect, { size: 'sm', options: PRIORITY, placeholder: 'Priority' })]),
            h('div', { style: 'width:200px' }, [h(DsSelect, { size: 'sm', options: TECHS, placeholder: 'Assignee', multiple: true, modelValue: [1] })]),
          ])
        ),
      ],
    },
  ],
  guidance: {
    do: [
      'Use one Select and a data adapter (useTechnicianOptions) instead of writing a new picker component.',
      'Turn on searchable when there are more than 8 options.',
      'Use a Radio group or SegmentedControl for 2–4 options that should all be visible.',
      'Show status, priority or avatar with #prefix, not with a custom picker.',
    ],
    dont: [
      'Don’t add asInput / textOnly / asTag modes; read-only display is FormField read-only or a Badge.',
      'Don’t give the menu its own size (dropdownSize); the menu follows the control.',
      'Don’t use a Select for yes / no; use a Switch or Checkbox.',
      'Don’t nest trees in a Select unless it is a real hierarchy (category, location).',
    ],
  },
  migration: [
    { from: '<FlotoDropdownPicker>', to: '<Select :options>', count: usesOf('FlotoDropdownPicker') },
    ...DOMAIN.filter((n) => usesOf(n) >= 20).map((n) => ({ from: `<${n}>`, to: `<Select :options="${n.replace(/^Floto|Picker$|Selector$|Input$/g, '').replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())}Options">`, count: usesOf(n) })),
    { from: `${DOMAIN.filter((n) => usesOf(n) < 20).length} smaller pickers (Impact, TaskType, TimeZone, BusinessService …)`, to: '<Select> + adapter', count: usesOfAll(DOMAIN.filter((n) => usesOf(n) < 20)) },
    { from: 'asInput · textOnly · asTag flags', to: 'removed (FormField read-only or Badge)', count: DOMAIN.concat('FlotoDropdownPicker').reduce((s, n) => s + used(n, 'asInput', ['true', 'false']) + used(n, 'textOnly', ['true']) + used(n, 'asTag', ['true']), 0) },
    { from: 'size="small" · dropdownSize', to: 'size="sm" (menu follows)', count: DOMAIN.concat('FlotoDropdownPicker').reduce((s, n) => s + used(n, 'size', ['small']) + used(n, 'dropdownSize', ['small']), 0) },
    { from: '<MSelect> · <MSelectOption> (library select used directly)', to: '<Select :options>', count: usesOfAll(['MSelect', 'MSelectOption']) },
    { from: '<FlotoRequesterEmail> (type-ahead)', to: '<Select searchable> (combobox mode, allows new value)', count: usesOf('FlotoRequesterEmail') },
    { from: '<MAutoComplete> (free text with suggestions)', to: '<AutoComplete> (see AutoComplete)', count: usesOf('MAutoComplete') },
    { from: '<FlotoColorSelect>', to: '<Select> with a colour swatch in #prefix', count: usesOf('FlotoColorSelect') },
    { from: '<FlotoDropdownTrigger> (custom picker trigger)', to: 'built into Select (one trigger look)', count: usesOf('FlotoDropdownTrigger') },
  ],
}
