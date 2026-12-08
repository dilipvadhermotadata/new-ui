/**
 * Suggested: Progress. Replaces MProgress. Linear bar in two sizes and a
 * small circular ring for KPI tiles; four tones; indeterminate for long jobs.
 */
import { h } from 'vue'
import DsProgress from '../DsProgress.vue'
import DsCard from '../DsCard.vue'
import { usesOf, cell, today } from '../helpers'

const pg = (props, width = 280) => () => h('div', { style: `width:${width}px` }, [h(DsProgress, props)])

export default {
  id: 'Progress',
  group: 'Feedback',
  component: 'DsProgress',
  replaces: ['MProgress'],
  title: 'Progress',
  summary:
    'Shows how far a task or a quota has got: imports, uploads, SLA time used, licence or disk usage. A linear bar in two sizes and a small ring for KPI tiles. Tone shows meaning (warning near a limit, danger over it), and the number is always written next to the bar.',
  before: `MProgress ${usesOf('MProgress')} use, with type, size, format, strokeColor and strokeWidth all set per screen · other screens draw their own bars (SLA, licence, disk usage)`,
  after: '1 component · linear (sm 4px, md 8px) + circular (40 / 72px) · 4 tones · indeterminate',
  useCases: [
    {
      title: 'Percentage ring',
      where: 'KPI tiles, SLA met, licences used',
      today: today('MProgress', { modelValue: 72, type: 'circle', size: 48 }),
      todayNote: 'Ant ring; size, colour, thickness and number format are set on each screen.',
      suggested: () => h(DsProgress, { type: 'circular', value: 72, label: 'Resolved within SLA' }),
      change: 'Two ring sizes (40px for KPI tiles, 72px elsewhere) in the product blue, value inside; colour comes from the tone.',
      count: usesOf('MProgress'),
    },
    {
      title: 'Progress bar',
      where: 'Import, upload, upgrade',
      today: () => h('div', { style: 'width:260px' }, [today('MProgress', { modelValue: 45, type: 'line', size: 'small' })()]),
      todayNote: 'Ant line bar with the number at the end; other screens draw their own bars.',
      suggested: pg({ value: 45, label: 'Import', showValue: true }, 260),
      change: 'One bar (4px, or 8px for the main task of a page) in the product blue and grey track, value on the right as today, optional label above.',
    },
    {
      title: 'Near a limit',
      where: 'Disk usage, licences, SLA time used',
      today: () => h('div', { style: 'width:260px' }, [today('MProgress', { modelValue: 86, type: 'line', size: 'small', strokeColor: '#f5a623' })()]),
      todayNote: 'The colour is picked per screen (strokeColor).',
      suggested: pg({ value: 86, tone: 'warning', label: 'Disk usage', showValue: true }, 260),
      change: 'tone="warning" above 80 % and "danger" once over the limit; no custom colours.',
    },
    {
      title: 'Finished',
      where: 'Import complete',
      today: () => h('div', { style: 'width:260px' }, [today('MProgress', { modelValue: 100, type: 'line', size: 'small' })()]),
      todayNote: 'Turns green and the number is replaced by a check icon.',
      suggested: pg({ value: 100, tone: 'success', label: 'Import complete', showValue: true }, 260),
      change: 'Turns green and keeps showing the value, with a label that says it is done.',
    },
  ],
  api: [
    { prop: 'type', values: 'linear · circular', default: 'linear', note: 'circular in KPI tiles and cards: size sm = 40px ring, md = 72px ring.' },
    { prop: 'value', values: '0–100', default: '0', note: 'Always shown as text (label row or inside the ring).' },
    { prop: 'tone', values: 'brand · success · warning · danger', default: 'brand', note: 'warning near a limit (> 80 %), danger over it or breached. No custom colours.' },
    { prop: 'size', values: 'sm 4px · md 8px', default: 'sm', note: 'md for the main progress of a page (import, upgrade).' },
    { prop: 'indeterminate', values: 'boolean', default: 'false', note: 'For long jobs with no known percentage. Short waits use Spinner.' },
    { prop: 'label / showValue / help', values: 'string · boolean · string', default: '—', note: 'Label above, value on the right, help below ("2 of 3 files").' },
  ],
  sections: [
    {
      title: 'tone',
      items: [
        cell('brand', pg({ value: 45, label: 'Import', showValue: true })),
        cell('success', pg({ value: 100, tone: 'success', label: 'Import complete', showValue: true })),
        cell('warning (> 80 %)', pg({ value: 86, tone: 'warning', label: 'Disk usage', showValue: true })),
        cell('danger (over limit)', pg({ value: 100, tone: 'danger', label: 'SLA breached', valueText: '+25 min', showValue: true })),
      ],
    },
    {
      title: 'size and type',
      items: [
        cell('linear sm · 4px (default)', pg({ value: 62, label: 'Uploading', showValue: true })),
        cell('linear md · 8px', pg({ value: 62, size: 'md', label: 'Upgrade', showValue: true })),
        cell('circular sm · 40px', () => h(DsProgress, { type: 'circular', value: 72, label: 'Resolved within SLA' })),
        cell('circular md · 72px', () => h(DsProgress, { type: 'circular', size: 'md', value: 72, label: 'Resolved within SLA' })),
        cell('circular · warning', () => h(DsProgress, { type: 'circular', value: 88, tone: 'warning', label: 'Licences used' })),
      ],
    },
    {
      title: 'states',
      items: [
        cell('empty (0 %)', pg({ value: 0, label: 'Queued', showValue: true })),
        cell('indeterminate', pg({ indeterminate: true, label: 'Preparing export…' })),
        cell('with help text', pg({ value: 66, label: 'Uploading files', showValue: true, help: '2 of 3 files' })),
      ],
    },
    {
      title: 'in context',
      items: [
        cell('licence card', () =>
          h('div', { style: 'width:300px' }, [
            h(DsCard, { title: 'Technician licences' }, () => [
              h(DsProgress, { value: 88, tone: 'warning', size: 'md', label: '44 of 50 used', showValue: true, help: 'Renew before 30 Jan to add more technicians.' }),
            ]),
          ])
        ),
        cell('KPI tiles', () =>
          h('div', { style: 'display:flex;gap:12px' }, [
            ['Within SLA', 92, 'success'],
            ['First response', 74, 'brand'],
            ['Reopened', 12, 'danger'],
          ].map(([t, v, tone]) =>
            h('div', { style: 'display:flex;align-items:center;gap:10px;padding:12px;border:1px solid var(--border-color);border-radius:8px' }, [
              h(DsProgress, { type: 'circular', value: v, tone, label: t }),
              h('span', { style: 'font-size:12px;color:var(--neutral-regular)' }, t),
            ])
          ))
        ),
      ],
    },
  ],
  guidance: {
    do: [
      'Write the value next to the bar ("44 of 50 used", "62 %").',
      'Use warning near a limit and danger once it is breached.',
      'Use indeterminate for long jobs with no known percentage, with a label saying what is happening.',
    ],
    dont: [
      'Don’t pick bar colours per screen (strokeColor); use tone.',
      'Don’t change bar thickness per screen (strokeWidth); use size.',
      'Don’t use a progress bar for short waits; use Spinner or Skeleton.',
    ],
  },
  migration: [
    { from: '<MProgress> (type, size, format, strokeColor, strokeWidth set per screen)', to: '<Progress> type + tone + size', count: usesOf('MProgress') },
  ],
}
