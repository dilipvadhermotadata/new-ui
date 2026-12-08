/**
 * Suggested: Steps. Progress through a fixed sequence. Replaces MSteps / MStep.
 */
import { h } from 'vue'
import DsSteps from '../DsSteps.vue'
import DsButton from '../DsButton.vue'
import DsCard from '../DsCard.vue'
import { used, usesOf, cell } from '../helpers'

// A product template rendered as-is (the real components, globally registered).
const tpl = (template) => { const C = { template }; return () => h(C) }
const THREE = [{ title: 'Upload' }, { title: 'Map fields' }, { title: 'Review' }]
const ds = (props, w = 340) => () => h('div', { style: `width:${w}px;max-width:100%` }, [h(DsSteps, { steps: THREE, current: 1, ...props })])

const IMPORT = [
  { title: 'Upload file', description: 'CSV or XLSX, max 10 MB' },
  { title: 'Map fields', description: '12 of 14 mapped' },
  { title: 'Review', description: '3 rows need attention' },
  { title: 'Import' },
]
const APPROVAL = [
  { title: 'Submitted', description: 'Priya Shah · 2 Dec, 10:14' },
  { title: 'Manager approval', description: 'Approved by Rohan Iyer' },
  { title: 'CAB review', description: 'Waiting since 3 Dec' },
  { title: 'Implementation' },
]
const steps = (props = {}, w = 640) => () => h('div', { style: `width:${w}px` }, [h(DsSteps, { steps: IMPORT, current: 1, ...props })])

const wizard = () =>
  h('div', { style: 'width:640px' }, [
    h(DsCard, null, () => [
      h(DsSteps, { steps: IMPORT, current: 1, size: 'sm' }),
      h('div', { style: 'height:96px;margin:20px 0;border:1px dashed var(--border-color);border-radius:4px;display:flex;align-items:center;justify-content:center;color:var(--neutral-regular);font-size:13px' }, 'Step content: map CSV columns to request fields'),
      h('div', { style: 'display:flex;justify-content:flex-end;gap:8px' }, [
        h(DsButton, { variant: 'secondary' }, () => 'Back'),
        h(DsButton, { variant: 'primary' }, () => 'Next: Review'),
      ]),
    ]),
  ])

export default {
  id: 'Steps',
  group: 'Navigation',
  component: 'DsSteps',
  replaces: ['MSteps', 'MStep'],
  title: 'Steps',
  summary:
    'Shows where the user is in a fixed sequence: import wizards, approval stages, onboarding. Four states (complete, current, upcoming, error), horizontal for wizards and vertical for timelines of stages. Status is written as text for screen readers, not colour only. Same look as the product’s steps today: 32px round markers, dark for done and current, the title beside the marker.',
  before: `MSteps (${usesOf('MSteps')} uses, current and active both used for the same thing, direction vertical in ${used('MSteps', 'direction', ['vertical'])}, size small in ${used('MSteps', 'size', ['small'])}) + MStep (${usesOf('MStep')})`,
  after: '1 component · horizontal / vertical · 4 states · sm / md',
  api: [
    { prop: 'steps', values: '[{ title, description?, status? }]', default: '[]', note: 'status is derived from current unless set (error, or skipped stages).' },
    { prop: 'current', values: 'number', default: '0', note: 'One prop for the current step (today both current and active are used).' },
    { prop: 'direction', values: 'horizontal · vertical', default: 'horizontal', note: 'horizontal for wizards (max 5 steps); vertical for approval stages and side panels.' },
    { prop: 'size', values: 'sm 24px · md 32px', default: 'md', note: 'sm inside cards, dialogs and drawers.' },
  ],
  useCases: [
    {
      title: 'Import wizard',
      where: 'Import requests or assets from a CSV file',
      today: tpl('<div style="width:340px"><MSteps :active="1"><MStep title="Upload" /><MStep title="Map fields" /><MStep title="Review" /></MSteps></div>'),
      todayNote: 'Large numbered circles with titles beside them; long titles get cut off ("Map fielc"). Two settings do the same thing (active, current).',
      suggested: ds({}),
      change: 'Same markers with the title beside them as today; long titles wrap instead of being cut off; one setting (current).',
      count: usesOf('MSteps'),
    },
    {
      title: 'A step failed',
      where: 'Mapping failed, file has invalid rows',
      today: tpl('<div style="width:340px"><MSteps :active="1" status="error"><MStep title="Upload" /><MStep title="Map fields" description="2 fields unmapped" /><MStep title="Review" /></MSteps></div>'),
      todayNote: 'The failed step turns red with an ×; the reason is squeezed and cut off.',
      suggested: ds({ steps: THREE.map((x, i) => (i === 1 ? { ...x, status: 'error', description: '2 fields unmapped' } : x)) }),
      change: 'Same red ×; the title and the reason are shown in red beside the marker and never squeezed.',
      count: used('MSteps', 'status', ['(dynamic)']),
    },
    {
      title: 'Approval stages',
      where: 'Change approval: Submitted, Manager, CAB',
      today: tpl('<div style="width:300px"><MSteps :active="1" direction="vertical"><MStep title="Submitted" description="Priya Shah" /><MStep title="Manager approval" description="Waiting" /><MStep title="Implementation" /></MSteps></div>'),
      todayNote: 'Vertical steps with large markers.',
      suggested: ds({ direction: 'vertical', steps: [{ title: 'Submitted', description: 'Priya Shah' }, { title: 'Manager approval', description: 'Waiting' }, { title: 'Implementation' }] }, 300),
      change: 'Same vertical layout with the new step markers.',
      count: used('MSteps', 'direction', ['vertical']),
    },
    {
      title: 'Small steps in a dialog',
      where: 'Wizards inside dialogs and drawers',
      today: tpl('<div style="width:340px"><MSteps :active="1" size="small"><MStep title="Template" /><MStep title="Setup" /><MStep title="Review" /></MSteps></div>'),
      todayNote: 'size="small" switches to a different layout (titles beside the markers, joined by dashes).',
      suggested: ds({ size: 'sm', steps: [{ title: 'Template' }, { title: 'Setup' }, { title: 'Review' }] }),
      change: 'The small size keeps the same layout as the normal size, only smaller (24px markers).',
      count: used('MSteps', 'size', ['small']),
    },
  ],
  sections: [
    {
      title: 'states',
      hint: 'complete · current · upcoming · error',
      items: [
        cell('step 2 of 4', steps()),
        cell('error on step 3', steps({ steps: IMPORT.map((s, i) => (i === 2 ? { ...s, status: 'error', description: 'File has 3 invalid rows' } : s)), current: 2 })),
        cell('all complete', steps({ current: 4 })),
      ],
    },
    {
      title: 'direction',
      items: [
        cell('horizontal', steps()),
        cell('vertical · approval stages', () => h('div', { style: 'width:300px' }, [h(DsSteps, { steps: APPROVAL, current: 2, direction: 'vertical' })])),
      ],
    },
    {
      title: 'size',
      items: [
        cell('sm · 24px', steps({ size: 'sm' }, 560)),
        cell('md · 32px', steps({}, 560)),
      ],
    },
    {
      title: 'in context',
      items: [cell('import wizard in a card', wizard)],
    },
  ],
  guidance: {
    do: [
      'Use steps only when the order is fixed and known in advance.',
      'Keep titles short (1–3 words); put details in the description.',
      'Let users go back to completed steps.',
      'Name the next step on the primary button: "Next: Review".',
    ],
    dont: [
      'Don’t use Steps as tabs: steps are progress, not navigation between equal views.',
      'Don’t show more than 5 horizontal steps; group them or go vertical.',
      'Don’t show an error with colour only; describe it in the step description.',
    ],
  },
  migration: [
    { from: '<MSteps :current> or :active (both used)', to: '<Steps :current>', count: usesOf('MSteps') },
    { from: '<MSteps direction="vertical">', to: 'direction="vertical"', count: used('MSteps', 'direction', ['vertical']) },
    { from: '<MSteps size="small">', to: 'size="sm"', count: used('MSteps', 'size', ['small']) },
    { from: '<MStep status>', to: 'steps[].status', count: usesOf('MStep') },
  ],
}
