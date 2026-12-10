// Sample content for specs and rules pages, composed only from our own library
// (COMPONENT-STANDARD.md §1): a form field is FormField + TextField, read-only
// details are FormField layout="horizontal" readOnly, body copy is Text. No hand-made
// label + grey box, no inline font sizes.
import { h } from 'vue'
import DsFormField from './DsFormField.vue'
import DsTextField from './DsTextField.vue'
import DsText from './DsText.vue'

/** A filled form field: label + TextField. `tall` = multi-line. */
export const formField = (label, value, { tall = false, required = false, placeholder } = {}) =>
  h(DsFormField, { label, required }, () => h(DsTextField, { modelValue: value, type: tall ? 'textarea' : 'text', rows: 3, placeholder, 'aria-label': label }))

/** An empty field, for layout samples. */
export const emptyField = (label, attrs = {}) => h('div', attrs, [formField(label, '')])

/** Read-only details: label on the left, value on the right. pairs = [[label, value], …] */
export const details = (pairs) =>
  h('div', { style: 'display:flex;flex-direction:column;gap:8px' }, pairs.map(([label, value]) => h(DsFormField, { label, value, readOnly: true, layout: 'horizontal' })))

/** Body copy. variant: body (default) | base (dialog body) | small … ; tone: default | secondary … */
export const text = (t, { variant = 'body', tone = 'default', as = 'p' } = {}) => h(DsText, { variant, tone, as }, () => t)

// People as the product's sample data names them. Real photos, stored locally (they load offline;
// the old outside image link did not), each 128px. People without src show their initial.
const photo = (slug) => new URL(`./assets/people/${slug}.jpg`, import.meta.url).href
export const PEOPLE = [
  { name: 'Aarav Shah', src: photo('aarav-shah'), role: 'Technician · Service Desk' },
  { name: 'Priya Sharma', src: photo('priya-sharma'), role: 'Change Manager' },
  { name: 'Rahul Mehta', src: photo('rahul-mehta'), role: 'Technician · Network Team' },
  { name: 'Neha Patel', src: photo('neha-patel'), role: 'Requester · Finance Users' },
  { name: 'Vikram Singh', src: photo('vikram-singh'), role: 'Technician · Database Team' },
  { name: 'Asha Patel', src: photo('asha-patel'), role: 'Approver' },
  { name: 'Daniel Brooks', src: photo('daniel-brooks'), role: 'Technician · Field Support' },
  { name: 'Ravi Shah', role: 'Requester' }, // no photo: initial
  { name: 'Nilesh Patel', role: 'Requester' },
]
