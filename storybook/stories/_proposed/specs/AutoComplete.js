/**
 * Suggested: AutoComplete. A text field that suggests values as you type; the typed text is the value.
 * Molecule: TextField (field) + the floating list of Select. Replaces MAutoComplete (5 live uses).
 */
import { h } from 'vue'
import DsAutoComplete from '../DsAutoComplete.vue'
import DsFormField from '../DsFormField.vue'
import DsIcon from '../DsIcon.vue'
import { used, usesOf, cell, today } from '../helpers'
import { ASSET_NAMES, PLUGIN_KEYS, searchSnmpTables } from '../sample-server'

const W = (render, width = 260) => () => h('div', { style: `width:${width}px` }, [render()])
const ac = (props = {}, width) => W(() => h(DsAutoComplete, { options: ASSET_NAMES, placeholder: 'Search assets…', ...props }), width)
const mac = (props = {}, width) => W(today('MAutoComplete', { options: ASSET_NAMES.map((value) => ({ value })), placeholder: 'Search assets…', style: 'width:100%', ...props }), width)
const search = { prefix: () => h(DsIcon, { name: 'lucide-search', size: 'sm' }) }
// Open list drawn in place (not floating), so it can be seen on the page without clicking.
const openList = (props = {}, width = 300) => () =>
  h('div', { style: `width:${width}px` }, [h(DsAutoComplete, { options: ASSET_NAMES, placeholder: 'Search assets…', staticMenu: true, ...props })])

export default {
  id: 'AutoComplete',
  group: 'Forms',
  component: 'DsAutoComplete',
  replaces: ['MAutoComplete'],
  title: 'AutoComplete',
  summary:
    'A text field that suggests values while you type. The typed text is the value: picking a suggestion fills it in, and text that matches nothing is kept. Built from our TextField (the same field as every form) and the list of Select (same rows, same floating panel), so it looks and works like the rest of the forms. Use Select instead when the value must be one of a list.',
  before: `MAutoComplete ${usesOf('MAutoComplete')} uses · 3 sizes · border and clear on/off · options as a prop, a data source or an #options slot · :value / v-model that do not reach the field`,
  after: '1 component · 2 sizes · options or load-options · v-model · ↓ ↑ fill the field, Enter picks, Esc restores',
  api: [
    { prop: 'v-model', values: 'string', default: "''", note: 'The text. Every keystroke and every pick updates it.' },
    { prop: 'options', values: "string[] · { value, label }[]", default: '[]', note: 'Suggestions, filtered by what is typed (contains, any case).' },
    { prop: 'load-options', values: '(text) => Promise<options>', default: '—', note: 'Suggestions from the server. Debounced; shows "Loading…"; the newest answer wins.' },
    { prop: 'size', values: 'sm 28px · md 32px', default: 'md', note: 'sm only in the tag field and dense filters.' },
    { prop: 'placeholder', values: 'string', default: '—', note: 'What to type: "Search assets…", "Key", "Add a tag".' },
    { prop: 'invalid / disabled / clearable', values: 'boolean', default: 'false', note: 'Same as TextField.' },
    { prop: '#prefix', values: 'slot', default: '—', note: 'A search icon on search fields.' },
    { prop: '@select / @enter / @search', values: 'event', default: '—', note: '@select: a suggestion was picked. @enter: Enter on free text (add a tag). @search: the text changed.' },
  ],
  useCases: [
    {
      title: 'Free text with suggestions',
      where: 'Any value is allowed; the list only helps',
      today: mac(),
      todayNote: 'Ant AutoComplete; the value is read from @change because :value and v-model do not reach the field.',
      suggested: ac({}),
      change: 'Our TextField with the Select list; v-model works.',
      count: usesOf('MAutoComplete'),
    },
    {
      title: 'Key or value from known fields',
      where: 'Integration plugin input and output mapping',
      today: mac({ options: PLUGIN_KEYS.map((value) => ({ value })), placeholder: 'key', backfill: true }),
      todayNote: 'Options passed as <MSelectOption> children; arrow keys copy the suggestion into the field (backfill).',
      suggested: ac({ options: PLUGIN_KEYS, placeholder: 'Key' }),
      change: 'Options as a list; arrow keys always fill the field (no backfill switch).',
      count: used('MAutoComplete', 'backfill', ['true']),
    },
    {
      title: 'Suggestions from the server',
      where: 'SNMP table name, searched while typing',
      today: mac({ options: [], placeholder: 'Search table', loading: true }),
      todayNote: 'The screen calls the server in @search and sets :loading itself.',
      suggested: W(() => h(DsAutoComplete, { loadOptions: searchSnmpTables, placeholder: 'Search table' })),
      change: 'Pass load-options; "Loading…", debouncing and the newest answer are built in.',
      count: used('MAutoComplete', 'loading', ['(dynamic)']),
    },
    {
      title: 'Small, in the tag field',
      where: 'Add a tag to a request, asset or article',
      today: mac({ size: 'small', bordered: false, placeholder: 'Add a tag' }, 200),
      todayNote: 'size="small", no border; the tag field remounts the form to clear the typed text.',
      suggested: ac({ size: 'sm', placeholder: 'Add a tag', options: ['vpn', 'network', 'laptop', 'hardware'] }, 200),
      change: '28px field with its border; Enter fires @enter and the field can be cleared with v-model.',
      count: used('MAutoComplete', 'size', ['small']),
    },
  ],
  sections: [
    {
      title: 'open list',
      hint: 'what the user sees while typing: the field, then the suggestions in the Select list (highlighted row = ↓ ↑)',
      items: [
        cell('all suggestions (focus, empty field)', openList({ activeIndex: 0 })),
        cell('filtered by the typed text', openList({ modelValue: 'lap', activeIndex: 1 })),
        cell('from the server: loading', openList({ loading: true, options: [], placeholder: 'Search table', modelValue: 'if' })),
      ],
    },
    {
      title: 'size',
      items: [cell('md · 32px (default)', ac({})), cell('sm · 28px (tag field, filters)', ac({ size: 'sm', placeholder: 'Add a tag' }, 200))],
    },
    {
      title: 'states',
      hint: 'the same states as TextField',
      items: [
        cell('default (empty)', ac({})),
        cell('hover', ac({ forceState: 'hover' })),
        cell('focus', ac({ forceState: 'focus', modelValue: 'Lap' })),
        cell('filled', ac({ modelValue: 'Laptop charger' })),
        cell('invalid', ac({ invalid: true, modelValue: 'Laptp' })),
        cell('disabled', ac({ disabled: true, modelValue: 'Laptop' })),
      ],
    },
    {
      title: 'search icon, clearable',
      items: [
        cell('#prefix search', W(() => h(DsAutoComplete, { options: ASSET_NAMES, placeholder: 'Search assets…' }, search))),
        cell('clearable', ac({ clearable: true, modelValue: 'Monitor' })),
      ],
    },
    {
      title: 'in context',
      hint: 'inside FormField, like every field',
      items: [
        cell('label + help', () =>
          h('div', { style: 'width:300px' }, [h(DsFormField, { label: 'Asset', help: 'Pick a suggestion or type a new name.' }, () => h(DsAutoComplete, { options: ASSET_NAMES, placeholder: 'Search assets…' }))])
        ),
        cell('error', () =>
          h('div', { style: 'width:300px' }, [h(DsFormField, { label: 'Key', required: true, error: 'Enter a key.' }, () => h(DsAutoComplete, { options: PLUGIN_KEYS, placeholder: 'Key', invalid: true }))])
        ),
      ],
    },
  ],
  guidance: {
    do: [
      'Use AutoComplete when any typed text is allowed and the list only helps.',
      'Give suggestions as a list (:options) or from the server (:load-options).',
      'Keep the field inside FormField so it has a label.',
      'Use @enter to add free text (tags), @select for a picked suggestion.',
    ],
    dont: [
      'Don’t use it when the value must come from a list: use Select searchable.',
      'Don’t pass options as <MSelectOption> children or show "No results": with no match the list just closes.',
      'Don’t remove the border or use a large size.',
      'Don’t build your own loading row or debounce: load-options does it.',
    ],
  },
  migration: [
    { from: '<MAutoComplete :options> · :data-source', to: '<AutoComplete :options>', count: usesOf('MAutoComplete') },
    { from: '#options slot with <MSelectOption>', to: ':options="[…]"' },
    { from: '@search + :loading (screen calls the server)', to: ':load-options="search"', count: used('MAutoComplete', 'loading', ['(dynamic)']) },
    { from: ':backfill="true"', to: 'removed (↓ ↑ always fill the field)', count: used('MAutoComplete', 'backfill', ['true']) },
    { from: '@pressEnter', to: '@enter' },
    { from: 'size="small" · :bordered="false"', to: 'size="sm" (border kept)', count: used('MAutoComplete', 'size', ['small']) + used('MAutoComplete', 'bordered', ['false']) },
  ],
}
