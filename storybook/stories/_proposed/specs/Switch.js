/**
 * Suggested: Switch. Replaces MSwitch and FlotoSwitch.
 */
import { h } from 'vue'
import DsSwitch from '../DsSwitch.vue'
import { used, usesOf, cell, today, variants, row } from '../helpers'

const sw = (props) => () => h(DsSwitch, { label: 'Auto-assign requests', ...props })
const ms = (props) => today('MSwitch', props)
const withLabel = (sample, label = 'Auto-assign requests') => () => row([sample(), h('span', null, label)])

export default {
  id: 'Switch',
  group: 'Forms',
  component: 'DsSwitch',
  replaces: ['MSwitch', 'FlotoSwitch'],
  title: 'Switch',
  summary:
    'An on/off setting that takes effect immediately. The product’s switch (white track, grey border, grey knob off, green knob on; 44 × 22 and small 28 × 16), label on the right, optional description, and a loading state while the change is saved. No ON/OFF text inside the track.',
  before: `MSwitch (${usesOf('MSwitch')}) · size="small" in ${used('MSwitch', 'size', ['small'])} places, default size in the rest, size bound dynamically in ${used('MSwitch', 'size', ['(dynamic)'])} · checkedChildren "ON" / "OFF" text · FlotoSwitch (${usesOf('FlotoSwitch')})`,
  after: '1 component · 2 sizes (as today) · label right · loading state',
  api: [
    { prop: 'v-model', values: 'boolean', default: 'false', note: 'Saves immediately. Show a toast or inline message if the save fails and switch back.' },
    { prop: 'label / description', values: 'string', default: '—', note: 'Label says what is on: "Auto-assign requests". Use aria-label in table rows.' },
    { prop: 'loading', values: 'boolean', default: 'false', note: 'Spinner in the knob while the change is saved; input is blocked.' },
    { prop: 'disabled', values: 'boolean', default: 'false', note: 'Add a help text or tooltip saying why it is locked.' },
  ],
  useCases: [
    {
      title: 'Setting on a settings page',
      where: 'Auto-assign, allow reopen, send survey',
      today: variants([['default size', withLabel(ms({ checked: true }))], ['default size · off', withLabel(ms({}))]]),
      todayNote: 'Default-size switch; the label is placed by each screen (left, right or in another column).',
      suggested: () => h('div', { style: 'display:flex;flex-direction:column;gap:8px' }, [sw({ modelValue: true })(), sw({})()]),
      change: 'The same switch; the label is always on the right and clicking it toggles the switch.',
      count: usesOf('MSwitch') - used('MSwitch', 'size', ['small']),
    },
    {
      title: 'Switch in a table row',
      where: 'Active / inactive column in admin lists',
      today: variants([['small', ms({ size: 'small', checked: true })], ['small · off', ms({ size: 'small' })]]),
      todayNote: 'A smaller switch is used in tables, so two sizes appear in the product.',
      suggested: () => row([h(DsSwitch, { modelValue: true, size: 'sm', 'aria-label': 'Active' }), h(DsSwitch, { size: 'sm', 'aria-label': 'Active' })], 16),
      same: true,
      change: 'Looks the same (the small switch stays); a hidden label is now read out by screen readers.',
      count: used('MSwitch', 'size', ['small']),
    },
    {
      title: 'ON / OFF text inside the switch',
      where: 'One screen',
      today: variants([['on', today('MSwitch', { checked: true }, undefined, { checked: () => 'ON', unchecked: () => 'OFF' })], ['off', today('MSwitch', {}, undefined, { checked: () => 'ON', unchecked: () => 'OFF' })]]),
      todayNote: 'Some switches show ON / OFF text inside the track.',
      suggested: sw({ modelValue: true }),
      change: 'No text inside the track; the label says what is switched on.',
      count: used('MSwitch', 'checkedChildren', ['ON']) + used('MSwitch', 'unCheckedChildren', ['OFF']),
    },
    {
      title: 'Locked setting',
      where: 'Settings the user is not allowed to change',
      today: variants([['disabled · on', ms({ disabled: true, checked: true })], ['disabled · off', ms({ disabled: true })]]),
      todayNote: 'Faded switch, no reason given.',
      suggested: () => h('div', { style: 'display:flex;flex-direction:column;gap:8px' }, [sw({ disabled: true, modelValue: true, description: 'Only an admin can change this.' })()]),
      change: 'Same faded look, plus a line that says why it is locked.',
      count: used('MSwitch', 'disabled', ['(dynamic)', 'true']),
    },
    {
      title: 'Saving the change',
      where: 'Right after the user flips the switch',
      today: ms({ checked: true }),
      todayNote: 'Nothing shows that the change is being saved.',
      suggested: sw({ loading: true, modelValue: true }),
      change: 'A small spinner in the knob until the change is saved.',
    },
  ],
  sections: [
    { title: 'value', items: [cell('off', sw({})), cell('on', sw({ modelValue: true }))] },
    {
      title: 'states',
      items: [
        cell('hover', sw({ forceState: 'hover' })),
        cell('focus', sw({ forceState: 'focus', modelValue: true })),
        cell('loading', sw({ loading: true, modelValue: true })),
        cell('disabled · off', sw({ disabled: true })),
        cell('disabled · on', sw({ disabled: true, modelValue: true })),
      ],
    },
    { title: 'with description', items: [cell('label + description', sw({ modelValue: true, description: 'New requests go to the technician with the fewest open requests.' }))] },
    {
      title: 'in context',
      hint: 'settings list',
      items: [
        cell('settings', () =>
          h('div', { style: 'width:420px;border:1px solid var(--border-color);border-radius:8px' },
            [
              ['Auto-assign requests', 'Round-robin within the group.', true],
              ['Allow requesters to reopen', 'Within 7 days of resolving.', false],
              ['Send satisfaction survey', 'After the request is closed.', true],
            ].map(([label, description, on], i) =>
              h('div', { style: `padding:12px 16px;${i ? 'border-top:1px solid var(--border-color)' : ''}` }, [h(DsSwitch, { label, description, modelValue: on })])
            )
          )
        ),
      ],
    },
  ],
  guidance: {
    do: ['Use a Switch for settings that apply at once, without a Save button.', 'Put the label on the right, and keep it the same when on or off.', 'Show loading while the change is saved.'],
    dont: ['Don’t put ON/OFF text inside the track.', 'Don’t use two sizes; one switch size everywhere.', 'Don’t use a Switch inside a form that has a Save button; use a Checkbox.'],
  },
  migration: [
    { from: '<MSwitch size="small"> · default size · dynamic size', to: '<Switch> (size="sm" kept for tables)', count: usesOf('MSwitch') },
    { from: 'checkedChildren / unCheckedChildren (ON / OFF)', to: 'removed', count: used('MSwitch', 'checkedChildren', ['ON']) + used('MSwitch', 'unCheckedChildren', ['OFF']) },
    { from: '<FlotoSwitch>', to: '<Switch>', count: usesOf('FlotoSwitch') },
  ],
}
