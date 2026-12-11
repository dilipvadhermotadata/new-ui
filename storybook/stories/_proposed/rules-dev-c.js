/**
 * DEV SUGGESTED for the C components (Card, Checkbox, Collapse, Comment, ConfirmBtn, Confirm Dialog):
 * the developers' library as documented on their site (motadata-ui-storybook), made
 * consistent. Same M* components, no new code; only which props and slots to use.
 * Same shape as RULES[id].dev in rules.js (merged there).
 *
 * Sources: the developers' docs pages (description, behaviour, rules, all variants with
 * product class counts) and the product's own use, from usage.json and the product
 * source (motadata-itsm-frontend-vue3/src, 2026-12-09). Nothing the product does not
 * use is defined (MCardMeta, MCardGrid, card loading, ok-type primary, deep replies).
 */
import { h, resolveComponent } from 'vue'
import { used, usesOf, today, variants, row } from './helpers'
import { stage } from './specs/Dialog'

const C = (name) => resolveComponent(name)
const box = (w, children) => () => h('div', { style: `width:${w}px;max-width:100%` }, [children()])
const text = (t, style = '') => h('div', { style: `font-size:13px;${style}` }, t)

// ---- Card ----------------------------------------------------------------------
const card = (props, title, body, slots = {}) =>
  today('MCard', props, undefined, {
    ...(title ? { header: () => title } : {}),
    default: () => (typeof body === 'function' ? body() : text(body)),
    ...slots,
  })

// ---- Checkbox ------------------------------------------------------------------
const cb = (props, label) => today('MCheckbox', props, label)

// ---- Collapse ------------------------------------------------------------------
const PANELS = ['General', 'Notifications', 'Security']
const collapse = (props, panelProps = () => ({})) =>
  today('MCollapse', { defaultActiveKey: 'General', ...props }, undefined, {
    default: () => PANELS.map((p) => h(C('MCollapsePanel'), { key: p, header: p, ...panelProps(p) }, { default: () => text(`${p} settings.`) })),
  })

// ---- Comment -------------------------------------------------------------------
const initials = (t) => () => h(C('MAvatar'), { shape: 'square', size: 32 }, { icon: () => t })
const comment = (props, slots) => today('MComment', props, undefined, slots)

export const DEV_C = {
  // ==========================================================================
  Card: {
    component: '<MCard>',
    summary:
      'The developers document MCard with border, shadow, hoverable, inner and loading options, plus MCardMeta and MCardGrid. The product uses it 45 times, mostly as a plain bordered box with a title, and restyles it with seven different classes. DEV SUGGESTED keeps the plain card, the inner card and the shadow flag, each for one job, and drops the classes.',
    today: 'bordered or not · shadow flag or card-shadow class · hoverable · type=inner · 7 product classes (overview-card, pii-card, knowledge-card, m-interactive-card, manage-pii-card …) · head/body inline styles',
    suggested: 'plain bordered card with #header · type="inner" inside a card · shadow only on a plain page background · hoverable only when the whole card is clickable · no classes',
    useCases: [
      {
        title: 'A block of related content',
        where: 'Summary, details or a list on a page: one topic per card',
        today: variants([
          ['bordered', card({}, 'Incident summary', '12 open incidents')],
          ['overview-card', card({ class: 'overview-card overview-stat' }, 'Incident summary', '12 open incidents')],
          ['pii-card', card({ class: 'pii-card knowledge-card' }, 'Incident summary', '12 open incidents')],
        ]),
        use: box(280, card({}, 'Incident summary', '12 open incidents · 3 breaching SLA')),
        code: '<MCard>\n  <template #header>Incident summary</template>\n  …\n</MCard>',
        avoid: 'overview-card, pii-card, knowledge-card and other classes; bodyStyle',
        count: usesOf('MCard'),
      },
      {
        title: 'One action for the card',
        where: '"More", "View all" at the right of the title',
        today: card({}, 'Incident summary', '12 open incidents', { extra: () => h('a', null, 'More') }),
        use: box(300, card({}, 'Incidents', '12 open incidents', { extra: () => h('a', null, 'View all') })),
        code: '<MCard>\n  <template #header>Incident summary</template>\n  <template #extra><a @click="viewAll">View all</a></template>\n</MCard>',
        avoid: 'several actions in #extra (use a menu)',
      },
      {
        title: 'A card inside a card',
        where: 'Sub-sections of an asset or configuration card',
        today: card({ type: 'inner', shadow: true }, 'Hardware', 'CPU · Memory · Disk'),
        use: box(280, card({}, 'Asset', () => card({ type: 'inner' }, 'Hardware', 'CPU · Memory · Disk')())),
        code: '<MCard type="inner">\n  <template #header>Hardware</template>\n</MCard>',
        avoid: 'a plain card nested in a card; shadow on an inner card',
        count: used('MCard', 'type', ['inner']),
      },
      {
        title: 'A card on a plain background',
        where: 'Sign-in and survey pages, where the card is the page',
        today: variants([
          ['class card-shadow', card({ bordered: false, class: 'rounded-lg card-shadow' }, 'Sign in', 'Use your work account.')],
          ['shadow flag', card({ shadow: true }, 'Sign in', 'Use your work account.')],
        ]),
        use: box(280, card({ bordered: false, shadow: true }, 'Sign in', 'Use your work account.')),
        code: '<MCard :bordered="false" shadow>…</MCard>',
        avoid: 'card-shadow or rounded-lg classes; shadow on cards inside a page',
        count: used('MCard', 'shadow', ['true', '(dynamic)']) + 3,
      },
      {
        title: 'A card the user clicks',
        where: 'Choosing one option from tiles (templates, integrations)',
        today: variants([
          ['m-interactive-card', card({ class: 'm-interactive-card' }, 'Email', 'Send by email')],
          ['hoverable', card({ hoverable: true }, 'Email', 'Send by email')],
        ]),
        use: box(220, card({ hoverable: true }, 'Email', 'Send by email')),
        code: '<MCard hoverable role="button" tabindex="0" @click="pick(\'email\')">…</MCard>',
        avoid: 'hoverable on a card that does nothing on click; m-interactive-card class',
        count: 3,
      },
    ],
    retire: [
      { from: 'class card-shadow · rounded-lg', to: ':bordered="false" shadow', count: 6 },
      { from: 'class overview-card · overview-stat · pii-card · knowledge-card', to: 'plain <MCard> with #header', count: 13 },
      { from: 'class m-interactive-card (· is-highlighted · is-flat)', to: 'hoverable, only for a clickable card', count: 3 },
      { from: 'class manage-pii-card (no visible effect)', to: 'remove it', count: 5 },
      { from: 'bodyStyle · headStyle inline styles', to: 'the default padding', count: used('MCard', 'bodyStyle', ['(dynamic)']) },
    ],
    rules: [
      'One card is one topic. Give it a title in #header.',
      'Put at most one action in #extra, such as "View all". More actions go in a menu.',
      'Nest a card inside a card only with type="inner", and never add a shadow to it.',
      'Use shadow (with :bordered="false") only when the card sits on a plain page background, such as sign-in. Cards inside a page keep the border.',
      'Use hoverable only when the whole card is clickable, and make it reachable by keyboard.',
      'Do not restyle a card with classes or bodyStyle/headStyle. If a look is missing, ask the library team.',
    ],
  },

  // ==========================================================================
  Checkbox: {
    component: '<MCheckbox>',
    summary:
      'The developers document MCheckbox (v-model or :checked, indeterminate, disabled, an info colour) and MCheckboxGroup. The product uses MCheckbox 192 times and MCheckboxGroup 14 times, binding the state three different ways. DEV SUGGESTED keeps the same components with one way to bind, one way to show "some selected", and the label always in the slot.',
    today: 'v-model · :checked + @change · v-model:checked · indeterminate · disabled · variant info · size sm (no effect) · vertical-checkbox class',
    suggested: 'v-model for a form value · :checked + @change only for row selection · indeterminate only on "select all" · label in the slot (or aria-label) · default colour',
    useCases: [
      {
        title: 'A yes/no option in a form',
        where: '"Notify requester", "Include asset user", "Block unknown users"',
        today: variants([
          [':checked + @change', cb({ checked: true }, 'Notify requester')],
          ['variant=info', cb({ checked: true, variant: 'info' }, 'Notify requester')],
        ]),
        use: cb({ checked: true }, 'Notify requester'),
        code: '<MCheckbox v-model="form.notifyRequester">Notify requester</MCheckbox>',
        avoid: ':checked + @change for a form value, variant="info"',
        count: usesOf('MCheckbox'),
      },
      {
        title: 'Select rows in a list',
        where: 'Selection column in tables and pick lists',
        today: cb({ checked: true }),
        use: () => row([cb({ checked: true, 'aria-label': 'Select INC-1024' })(), text('INC-1024 · Mail server down')], 8),
        code: '<MCheckbox :checked="isSelected(item.id)" :aria-label="`Select ${item.name}`"\n  @change="toggle(item.id)" />',
        avoid: 'a row checkbox without aria-label',
        count: 17,
      },
      {
        title: 'Select all',
        where: 'Header of a selectable list: some rows ticked',
        today: cb({ checked: false, indeterminate: true }, 'Select all'),
        use: cb({ checked: false, indeterminate: true }, 'Select all'),
        code: '<MCheckbox :checked="allSelected" :indeterminate="someSelected && !allSelected"\n  @change="toggleAll">Select all</MCheckbox>',
        avoid: 'indeterminate anywhere else',
        count: used('MCheckbox', 'indeterminate', ['(dynamic)']),
      },
      {
        title: 'Several related choices',
        where: 'Pick the days, channels or modules that apply',
        today: variants([['vertical-checkbox class', cb({ class: 'vertical-checkbox', checked: true }, 'Email')]]),
        use: today('MCheckboxGroup', { options: [{ label: 'Email', value: 'email' }, { label: 'SMS', value: 'sms' }, { label: 'Portal', value: 'portal' }], defaultValue: ['email'] }),
        code: "<MCheckboxGroup v-model=\"channels\"\n  :options=\"[{ label: 'Email', value: 'email' }, { label: 'SMS', value: 'sms' }]\" />",
        avoid: 'a v-for of separate MCheckbox; vertical-checkbox class',
        count: usesOf('MCheckboxGroup'),
      },
      {
        title: 'Not available',
        where: 'Option locked in edit mode or by a licence',
        today: cb({ checked: true, disabled: true }, 'Auto-assign'),
        use: cb({ checked: true, disabled: true, title: 'Cannot be changed after the request is created' }, 'Auto-assign'),
        code: '<MCheckbox v-model="form.autoAssign" :disabled="isUpdateMode"\n  title="Cannot be changed after the request is created">Auto-assign</MCheckbox>',
        avoid: 'hiding the option instead; disabled without a reason',
        count: used('MCheckbox', 'disabled', ['(dynamic)', 'true']),
      },
    ],
    retire: [
      { from: 'v-model together with :checked', to: 'one of them: v-model wins and :checked is ignored' },
      { from: 'variant="info"', to: 'the default checked colour' },
      { from: 'size="sm" (MCheckbox has no size)', to: 'remove it', count: used('MCheckbox', 'size', ['sm']) },
      { from: 'class vertical-checkbox', to: 'MCheckboxGroup', count: 2 },
    ],
    rules: [
      'A form value uses v-model. :checked with @change is only for selecting rows, where the parent keeps the list of selected ids.',
      'Never pass v-model and :checked together.',
      'The label goes in the default slot so a click on the text also toggles. A checkbox without visible text (a row) has an aria-label.',
      'Use indeterminate only on a "select all" box while some, not all, rows are selected.',
      'Use MCheckboxGroup with options for a set of related choices; its v-model is the array of checked values.',
      'A disabled checkbox says why (title or a hint next to it).',
      'Keep the default colour: no variant="info", no size, no classes.',
      'A setting that applies at once is MSwitch; one choice of several is MRadioGroup.',
    ],
  },

  // ==========================================================================
  Collapse: {
    component: '<MCollapse>',
    summary:
      'The developers document MCollapse as accordion panels with border, ghost, arrow position, several-open and disabled panels. The product uses it 51 times with 80 panels, in three looks set by classes (collapse-menu, grey-header, size-large) and with three ways to control which panel is open. DEV SUGGESTED keeps the borderless sections the product uses most, one rule for accordion, and one way to open panels.',
    today: 'bordered · borderless · ghost · arrow start or end · accordion or several open · collapse-menu / grey-header / size-large / sidebar-v2-panel-collapse classes · v-model:activeKey, :active-key or default-active-key · stable-key (no effect)',
    suggested: 'borderless sections (:bordered="false") · :accordion="false" when sections are read together · default-active-key to open the first · header prop for text · no classes',
    useCases: [
      {
        title: 'Sections of a form, drawer or settings page',
        where: 'Export drawer, notification settings, report builder: read together',
        today: variants([
          ['bordered', box(240, collapse({ accordion: false }))],
          ['collapse-menu grey-header', box(240, collapse({ bordered: false, accordion: false, class: 'collapse-menu grey-header' }))],
          ['ghost', box(240, collapse({ ghost: true, accordion: false }))],
        ]),
        use: box(300, collapse({ bordered: false, accordion: false, defaultActiveKey: ['General'] })),
        code: '<MCollapse :bordered="false" :accordion="false" :default-active-key="[\'general\']">\n  <MCollapsePanel key="general" header="General">…</MCollapsePanel>\n  <MCollapsePanel key="security" header="Security">…</MCollapsePanel>\n</MCollapse>',
        avoid: 'collapse-menu, grey-header, size-large classes; ghost',
        count: used('MCollapse', 'accordion', ['false']),
      },
      {
        title: 'One section at a time',
        where: 'Long lists of rules or tools where the user compares one item',
        today: box(240, collapse({ bordered: false, accordion: true, class: 'size-large collapse-menu grey-header' })),
        use: box(300, collapse({ bordered: false })),
        code: '<MCollapse :bordered="false" default-active-key="general">…</MCollapse>',
        avoid: 'accordion for sections the user fills in together',
        count: used('MCollapse', 'accordion', ['true']),
      },
      {
        title: 'Record sidebar panels',
        where: 'Fields and properties panels on the right of a request or asset',
        today: box(240, collapse({ bordered: false, accordion: false, expandIconPosition: 'end', class: 'sidebar-v2-panel-collapse' })),
        use: box(300, collapse({ bordered: false, accordion: false, expandIconPosition: 'end', class: 'sidebar-v2-panel-collapse' })),
        code: '<MCollapse :bordered="false" :accordion="false" expand-icon-position="end"\n  class="sidebar-v2-panel-collapse">…</MCollapse>',
        avoid: 'arrow at the end anywhere else',
        count: 9,
      },
      {
        title: 'Header with a count or an action',
        where: 'Panel header that shows "Pinned (3)" or an Add link',
        today: box(240, () =>
          h(C('MCollapse'), { bordered: false, defaultActiveKey: 'pinned' }, {
            default: () => [h(C('MCollapsePanel'), { key: 'pinned', header: 'Pinned', stableKey: 'pinned' }, { default: () => text('3 pinned fields.') })],
          })
        ),
        use: box(300, () =>
          h(C('MCollapse'), { bordered: false, defaultActiveKey: 'pinned' }, {
            default: () => [
              h(C('MCollapsePanel'), { key: 'pinned', header: 'Pinned (3)' }, { default: () => text('3 pinned fields.'), extra: () => h('a', { onClick: (e) => e.stopPropagation() }, 'Add') }),
            ],
          })
        ),
        code: '<MCollapsePanel key="pinned" header="Pinned (3)">\n  <template #extra><a @click.stop="add">Add</a></template>\n</MCollapsePanel>',
        avoid: 'a #header slot for plain text; stable-key (not a panel prop)',
        count: used('MCollapsePanel', 'header', ['(dynamic)']),
      },
    ],
    retire: [
      { from: 'class collapse-menu · grey-header · size-large (no CSS of its own)', to: ':bordered="false"', count: 31 },
      { from: 'ghost', to: ':bordered="false"', count: used('MCollapse', 'ghost', ['true']) },
      { from: 'expand-icon-position end (outside the record sidebar) · start', to: 'the default arrow position', count: used('MCollapse', 'expandIconPosition', ['end', 'start']) - 9 },
      { from: 'stable-key on MCollapsePanel (no effect)', to: 'key', count: 31 },
      { from: ':active-key without v-model', to: 'default-active-key, or v-model:activeKey when the parent must open panels', count: 21 },
    ],
    rules: [
      'Sections inside a page, drawer or form are borderless: :bordered="false". Do not add classes for other looks.',
      'Use :accordion="false" when the sections are read or filled in together; keep the default accordion only when the user looks at one section at a time.',
      'Open the first or most important panel with default-active-key. Use v-model:activeKey only when the parent has to open or close panels itself.',
      'Give every panel a key and a short, unique header (header prop for text; #header only when it needs an icon).',
      'Put a count in the header text and at most one action in #extra, with @click.stop.',
      'Arrow at the end only in the record sidebar (sidebar-v2-panel-collapse); everywhere else the default arrow.',
      'Use collapsible="disabled" for a section the user cannot reach yet, not to hide it.',
    ],
  },

  // ==========================================================================
  Comment: {
    component: '<MComment>',
    summary:
      'The developers document MComment as one entry of a discussion: avatar, author, time, message, actions and nested replies. The product uses it 3 times, in the request conversation, the reply box and email notifications. DEV SUGGESTED keeps it for conversation entries only, always with an avatar and a readable time, and one level of replies.',
    today: 'author · datetime · avatar-src or #avatar · #content · #actions · nested replies · used as the reply box layout (comment-add-box class)',
    suggested: 'one entry = #avatar (the user avatar) + author + readable time + #content · #actions only for Reply/Edit · replies one level deep',
    useCases: [
      {
        title: 'A message in a conversation',
        where: 'Request conversation, email notification history',
        today: comment({ author: 'Jane Cooper', datetime: '2 hours ago' }, { content: () => text('Restarted the mail service; the queue is draining now.') }),
        use: box(460, comment({ author: 'Jane Cooper', datetime: '2 hours ago' }, { avatar: initials('JC'), content: () => text('Restarted the mail service; the queue is draining now.'), actions: () => [h('a', { key: 'r' }, 'Reply')] })),
        code: '<MComment :author="user.name" :datetime="timeAgo(sent)">\n  <template #avatar><FlotoUserAvatar :user-id="user.id" /></template>\n  <template #content>{{ message }}</template>\n  <template #actions><a @click="reply">Reply</a></template>\n</MComment>',
        avoid: 'raw dates such as 2026-12-09T10:31; an empty avatar',
        count: 2,
      },
      {
        title: 'A reply',
        where: 'Answer to one message',
        today: comment({ author: 'Jane Cooper', datetime: '2 hours ago' }, { avatar: initials('JC'), content: () => text('Restarted the mail service.'), default: () => comment({ author: 'Ravi Patel', datetime: '1 hour ago' }, { content: () => text('Thanks, confirmed.') })() }),
        use: box(460, comment({ author: 'Jane Cooper', datetime: '2 hours ago' }, { avatar: initials('JC'), content: () => text('Restarted the mail service.'), default: () => comment({ author: 'Ravi Patel', datetime: '1 hour ago' }, { avatar: initials('RP'), content: () => text('Thanks, confirmed.') })() })),
        code: '<MComment …>\n  <MComment …reply… />\n</MComment>',
        avoid: 'replies inside replies (link to the thread instead)',
      },
    ],
    retire: [
      { from: 'MComment as the reply box layout (class comment-add-box)', to: 'the user avatar next to an MInput textarea and a Button; MComment is for posted messages', count: 1 },
      { from: 'avatar-src with no fallback', to: '#avatar with FlotoUserAvatar (initials when there is no picture)' },
    ],
    rules: [
      'Use MComment for a posted message only. The box where the user writes is an input with a Button, not a comment.',
      'Always show the avatar in #avatar with FlotoUserAvatar, so users without a picture get initials.',
      'Show the time as text the reader understands ("2 hours ago"); format it before passing it in.',
      'Keep #actions to one or two short links (Reply, Edit).',
      'Nest replies one level deep. Longer threads link to a thread view.',
    ],
  },

  // ==========================================================================
  ConfirmBtn: {
    component: '<MConfirmBtn>',
    summary:
      'The developers document MConfirmBtn as a small question bubble that asks before one action, with placement, ok-type, texts and a custom trigger. In the product it is used once, inside the delete button FlotoDeleteBtn, and that delete button is on 221 screens. DEV SUGGESTED keeps it for deletes through FlotoDeleteBtn, with one question, one placement and the danger button.',
    today: '12 placements · ok-type danger, primary or default · custom #title and #icon · ok-text / cancel-text · overlay-style · used directly or through FlotoDeleteBtn',
    suggested: 'FlotoDeleteBtn only-icon for every delete · the default placement · ok-type danger · translated question that names the item · the action runs only in @confirm',
    useCases: [
      {
        title: 'Delete a row, card or list item',
        where: 'Trash icon on table rows, list items, chips, approvers, attachments (221 delete buttons)',
        today: variants([
          ['only-icon ×165', today('FlotoDeleteBtn', { onlyIcon: true, message: 'Delete this request?' })],
          ['bordered default ×56', today('FlotoDeleteBtn', { message: 'Delete this request?' })],
          ['MConfirmBtn default trigger', today('MConfirmBtn', { placement: 'rightBottom' })],
        ]),
        use: today('FlotoDeleteBtn', { onlyIcon: true, message: 'Delete INC-1024?', ariaLabel: 'Delete INC-1024' }),
        code: "<FlotoDeleteBtn only-icon :message=\"t('delete_confirm', { name: item.name })\"\n  :aria-label=\"`Delete ${item.name}`\" @confirm=\"remove(item.id)\" />",
        avoid: 'the bordered trash button; deleting on the click itself; a new MConfirmBtn per screen',
        count: 221,
      },
      {
        title: 'Delete that is not allowed now',
        where: 'Item in use, no permission',
        today: today('FlotoDeleteBtn', { onlyIcon: true, disabled: true, message: 'Delete?' }),
        use: today('FlotoDeleteBtn', { onlyIcon: true, disabled: true, message: 'Delete?', title: 'In use by 3 requests' }),
        code: '<FlotoDeleteBtn only-icon :disabled="item.inUse" title="In use by 3 requests"\n  :message="…" @confirm="remove(item.id)" />',
        avoid: 'hiding the delete button without a reason',
      },
    ],
    retire: [
      { from: 'FlotoDeleteBtn without only-icon (bordered red trash button)', to: 'only-icon, the same look on every screen', count: 56 },
      { from: 'ok-type primary or default', to: 'the default danger: confirmations are for deletes and other destructive actions' },
      { from: 'placement per screen', to: 'the delete button default (bottomRight); change it only at the edge of the screen' },
      { from: 'max-width per screen (FlotoDeleteBtn) · overlay-style', to: 'the default bubble width', count: 9 },
      { from: 'a form or long text in the bubble', to: 'MModal' },
    ],
    rules: [
      'Every delete uses FlotoDeleteBtn, which asks with MConfirmBtn. Do not build another confirm.',
      'Run the delete only in @confirm, never on the click of the button.',
      'Always pass message as a translated question that names what is deleted, on one line. Keep the confirm button red (ok-type danger, the default).',
      'Use only-icon everywhere, with an aria-label naming the item. Do not use the bordered trash button.',
      'Keep the default placement; change it only when the bubble would leave the screen.',
      'A disabled delete says why (title).',
      'If the user has to type or choose something first, use MModal instead.',
    ],
  },

  // Confirm Dialog: the developers document FlotoConfirmModal (App components/Overlays). The confirm()
  // service from @ui/services is never called in the product. Counts: grep of the 160 FlotoConfirmModal
  // blocks in motadata-itsm-frontend-vue3/src (2026-12-11).
  ConfirmDialog: {
    component: '<FlotoConfirmModal>',
    summary:
      'The developers document FlotoConfirmModal: a centred box with a large icon, the question and Yes / No buttons. The product uses it 160 times in 157 files, almost always with a 2x icon (154) and a message. The icon colour changes per screen (primary 76, red 44, orange 15, green 14) and 5 screens write their own buttons. DEV SUGGESTED keeps FlotoConfirmModal with one icon size, the colour by meaning, a question that names the item, and the default buttons with processing.',
    today: 'icon slot (2x, colour per screen) · message slot · Yes / No (Yes first, not red) · processing · prevent-auto-close-on-confirm · no-icon-shadow · own #actions on 5 screens · confirm() service never called',
    suggested: 'FlotoConfirmModal for every whole-record confirm · 2x icon coloured by meaning (red delete, orange warning, primary other) · the message names the item · default buttons · processing while the server works',
    useCases: [
      {
        title: 'Confirm a delete',
        where: 'Delete a request, user, rule or attachment (trash icon, red)',
        today: variants([
          ['trash · red', stage(today('FlotoConfirmModal', { modelValue: true }, undefined, {
            icon: () => h(C('MIcon'), { name: 'trash-alt', class: 'w-full text-secondary-red', size: '2x' }),
            message: () => 'Are you sure you want to delete INC-1042?',
          }), { scale: 0.4 })],
          ['trash · primary', stage(today('FlotoConfirmModal', { modelValue: true }, undefined, {
            icon: () => h(C('MIcon'), { name: 'trash-alt', class: 'w-full text-primary', size: '2x' }),
            message: () => 'Are you sure you want to delete INC-1042?',
          }), { scale: 0.4 })],
        ]),
        use: stage(today('FlotoConfirmModal', { modelValue: true }, undefined, {
          icon: () => h(C('MIcon'), { name: 'trash-alt', class: 'w-full text-secondary-red', size: '2x' }),
          message: () => 'Delete INC-1042? Its notes and 2 attachments are deleted too.',
        })),
        code: "<FlotoConfirmModal v-model=\"showDelete\" :processing=\"deleting\" prevent-auto-close-on-confirm @confirm=\"remove\">\n  <template #icon><MIcon name=\"trash-alt\" class=\"w-full text-secondary-red\" size=\"2x\" /></template>\n  <template #message>{{ t('delete_confirm', { name: request.name }) }}</template>\n</FlotoConfirmModal>",
        avoid: 'a primary-coloured trash icon; a message that does not name the item; deleting before @confirm',
        count: 44,
      },
      {
        title: 'Confirm another action',
        where: 'Archive, restore, enable or disable, send (icon of the action)',
        today: variants([
          ['archive · primary', stage(today('FlotoConfirmModal', { modelValue: true }, undefined, {
            icon: () => h(C('MIcon'), { name: 'file-archive', class: 'w-full text-primary', size: '2x' }),
            message: () => 'Archive INC-1042?',
          }), { scale: 0.4 })],
          ['warning · orange', stage(today('FlotoConfirmModal', { modelValue: true }, undefined, {
            icon: () => h(C('MIcon'), { name: 'exclamation-triangle', class: 'w-full text-secondary-orange', size: '2x' }),
            message: () => 'Disable the SLA for all P1 requests?',
          }), { scale: 0.4 })],
        ]),
        use: stage(today('FlotoConfirmModal', { modelValue: true }, undefined, {
          icon: () => h(C('MIcon'), { name: 'file-archive', class: 'w-full text-primary', size: '2x' }),
          message: () => 'Archive INC-1042? It moves out of the open list.',
        })),
        code: "<FlotoConfirmModal v-model=\"showArchive\" @confirm=\"archive\">\n  <template #icon><MIcon name=\"file-archive\" class=\"w-full text-primary\" size=\"2x\" /></template>\n  <template #message>{{ t('archive_confirm', { name: request.name }) }}</template>\n</FlotoConfirmModal>",
        avoid: 'orange or green for an action that is not a warning or a success',
        count: 76,
      },
      {
        title: 'While it is working',
        where: 'After Yes, until the server answers',
        today: stage(today('FlotoConfirmModal', { modelValue: true, processing: true }, undefined, {
          icon: () => h(C('MIcon'), { name: 'trash-alt', class: 'w-full text-secondary-red', size: '2x' }),
          message: () => 'Delete INC-1042?',
        })),
        use: stage(today('FlotoConfirmModal', { modelValue: true, processing: true }, undefined, {
          icon: () => h(C('MIcon'), { name: 'trash-alt', class: 'w-full text-secondary-red', size: '2x' }),
          message: () => 'Delete INC-1042?',
        })),
        code: '<FlotoConfirmModal v-model="showDelete" :processing="deleting" prevent-auto-close-on-confirm @confirm="remove">',
        avoid: 'closing the box before the server answers; a second click on Yes',
        count: used('FlotoConfirmModal', 'processing', ['(dynamic)']),
      },
    ],
    retire: [
      { from: 'own #actions buttons', to: 'the default Yes / No with processing', count: 5 },
      { from: 'icon colour that does not match the meaning (primary trash, green warning)', to: 'red for deletes, orange for warnings, primary for other actions' },
      { from: 'icon sizes other than 2x', to: 'size="2x"', count: 160 - 154 },
      { from: 'confirm() from @ui/services', to: 'FlotoConfirmModal (confirm() is never called in the product)', count: 0 },
    ],
    rules: [
      'Confirm deleting or changing a whole record with FlotoConfirmModal. A delete in a row or list uses FlotoDeleteBtn (ConfirmBtn) instead.',
      'Always fill #icon and #message. The icon is size="2x" with class="w-full"; red (text-secondary-red) for deletes, orange for warnings, primary for every other action.',
      'The message is a translated question that names the item ("Delete INC-1042?"); one more sentence at most for what else happens.',
      'Use the default Yes / No buttons. Do not write #actions.',
      'When the action calls the server, pass :processing and prevent-auto-close-on-confirm, and close the box when the call ends.',
      'Run the action only in @confirm.',
    ],
    issues: [
      'Yes comes before No and is not red, even for a delete. Fix to ask for: Cancel first and a red (danger) action button named with a verb.',
      'No disappears while processing, so the buttons jump.',
    ],
  },
}
