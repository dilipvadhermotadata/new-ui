/**
 * Variant rules: which variant to use for which use case, so every screen is
 * built the same way. Shown at the bottom of both suggested tabs and meant to be
 * handed to UX designers and developers (each page has "Copy rules as Markdown").
 *
 *   RULES[id].dev   DEV SUGGESTED: the developers' library (M* components, as
 *                   documented in their Storybook) with one consistent set of
 *                   variants. No new component: only which props to use.
 *   RULES[id].code  CODE SUGGESTED: the proposed design system (Ds* components,
 *                   specs/<id>.js).
 *
 * A rules doc:
 *   component   the component the rules are for ('<MButton>')
 *   summary     one paragraph (DEV SUGGESTED page header)
 *   today / suggested   short before → after line (DEV SUGGESTED page header)
 *   useCases    [{ title, where, today?, use, code, avoid, count? }]
 *               today: render fn of what DEV documents today (DEV SUGGESTED only)
 *               use:   render fn of the variant to use
 *               code:  the exact markup to write
 *               avoid: what not to use for this case
 *   retire      [{ from, to, count? }]  variants to stop using and their replacement
 *   rules       numbered rules, short imperatives
 *   issues?     library bugs the rules depend on (shown above the rules)
 */
import { h, ref, defineComponent, resolveComponent } from 'vue'
import { used, usesOf, icon, today, variants, row, col } from './helpers'
import DsButton from './DsButton.vue'
import DsAlert from './DsAlert.vue'
import DsAvatar from './DsAvatar.vue'
import DsBadge from './DsBadge.vue'
import DsSelect from './DsSelect.vue'
import { searchRequesters } from './sample-server'
import { DEV_C } from './rules-dev-c'
import { CODE_C } from './rules-code-c'
import { DEV_D } from './rules-dev-d'
import { CODE_D } from './rules-code-d'

// ---- small render helpers ----------------------------------------------------
const mb = (props, label = 'Save', slots = {}) => today('MButton', props, label, slots)
const mbIcon = (props, name, label) => today('MButton', { 'aria-label': label, title: label, ...props }, undefined, { default: icon(name) })
const ds = (C, props, label) => () => h(C, props, label === undefined ? undefined : { default: typeof label === 'function' ? label : () => label })
// The product wraps this whole banner in a link (change-activity-tab.vue) but nothing looks clickable;
// suggested: the link is the words that act, inline and underlined (rule: a link that is part of the sentence).
const CONFLICT = () => ['Change schedule conflict detected. ', h('a', { href: 'javascript:;' }, 'Click here to view.')]
const dsIcon = (props, name, label) => () => h(DsButton, { iconOnly: true, 'aria-label': label, ...props }, { default: icon(name) })
const w = (render, width = 300) => () => h('div', { style: `width:${width}px;max-width:100%` }, [render()])
const box = () => h('span', { style: 'display:inline-block;width:36px;height:36px;border-radius:4px;background:var(--neutral-lighter, #dee5ed)' })
const ASSETS = ['Laptop', 'Laptop charger', 'Monitor', 'Mouse', 'Keyboard'].map((value) => ({ value }))
const alert = (props, text, slots = {}) => today('MAlert', props, text, slots)
const alertMD = (props, title, desc) => today('MAlert', props, undefined, { message: () => title, description: () => desc })
const ac = (props) => today('MAutoComplete', { options: ASSETS, placeholder: 'Search assets…', style: 'width:100%', ...props })
// Server-backed autocomplete with sample data: type → "Loading…" → matching requesters.
const ServerAutoComplete = defineComponent({
  name: 'ServerAutoComplete',
  setup() {
    const options = ref([])
    const loading = ref(false)
    let seq = 0
    const onSearch = async (q) => {
      const id = ++seq
      loading.value = true
      options.value = [{ value: 'Loading…', disabled: true }]
      const rows = await searchRequesters(q)
      if (id !== seq) return // an older answer never replaces a newer one
      loading.value = false
      options.value = rows.length ? rows.map((r) => ({ value: r.label })) : [{ value: 'No requester found', disabled: true }]
    }
    return () => today('MAutoComplete', { options: options.value, loading: loading.value, filterOption: false, placeholder: 'Search requester…', style: 'width:100%', onSearch, onFocus: () => onSearch('') })()
  },
})
const serverAc = () => h(ServerAutoComplete)
const av = (props, text = 'AS') => today('MAvatar', props, undefined, { icon: typeof text === 'function' ? text : () => text })
const badge = (props, slot) => today('MBadge', props, undefined, slot ? { default: slot } : {})

export const RULES = {
  // ==========================================================================
  Button: {
    dev: {
      component: '<MButton>',
      summary:
        'The developers document 16 colour variants, 3 sizes, 3 shapes and the outline, shadow and rounded flags, plus 18 product classes that restyle the button. DEV SUGGESTED keeps the same MButton and picks one variant per job: 4 variants, a danger flag, 2 sizes, and a circle only for icon-only buttons. Nothing new has to be built.',
      today: '16 variants · outline flag · 3 sizes (+ xs, sm, lg that do nothing) · 3 shapes (+ square that does nothing) · shadow and rounded flags · 18 restyling classes',
      suggested: '4 variants (primary · default · transparent · link) + danger · 2 sizes (default · small) · circle only for icon-only',
      useCases: [
        {
          title: 'Main action',
          where: 'Save in a form footer, Create in a dialog, the one main action of a page',
          today: variants([['primary', mb({ variant: 'primary' })], ['primary-alt', mb({ variant: 'primary-alt' })], ['success', mb({ variant: 'success' })]]),
          use: mb({ variant: 'primary' }),
          code: '<MButton variant="primary">Save</MButton>',
          avoid: 'primary-alt, success, a second primary next to it',
          count: used('MButton', 'variant', ['primary', '(not set)', 'primary-alt', 'success']),
        },
        {
          title: 'Other actions',
          where: 'Cancel, Back, Export, Add filter: every action next to the main one',
          today: variants([['default', mb({ variant: 'default' }, 'Cancel')], ['outline', mb({ variant: 'primary', outline: true }, 'Cancel')], ['dashed', mb({ variant: 'dashed' }, 'Cancel')], ['neutral-lightest', mb({ variant: 'neutral-lightest' }, 'Cancel')]]),
          use: mb({ variant: 'default' }, 'Cancel'),
          code: '<MButton variant="default">Cancel</MButton>',
          avoid: 'outline, dashed, info, warning, neutral-lightest',
          count: used('MButton', 'variant', ['default', 'dashed', 'info', 'warning', 'secondary', 'neutral-lightest']) + used('MButton', 'outline', ['true']),
        },
        {
          title: 'Quiet action with text',
          where: 'Refresh, Filter, Show more in toolbars and table headers',
          today: variants([['text', mb({ variant: 'text' }, 'Refresh')], ['neutral', mb({ variant: 'neutral' }, 'Refresh')], ['neutral-light', mb({ variant: 'neutral-light' }, 'Refresh')]]),
          use: mb({ variant: 'transparent', shadow: false }, 'Refresh'),
          code: '<MButton variant="transparent" :shadow="false">Refresh</MButton>',
          avoid: 'text, ghost, neutral, neutral-light',
          count: used('MButton', 'variant', ['text', 'ghost', 'neutral', 'neutral-light']),
        },
        {
          title: 'Icon-only action',
          where: 'Edit, Delete, Download icons in table rows, cards and panel headers',
          today: variants([['circle transparent', mbIcon({ variant: 'transparent', shape: 'circle' }, 'pencil', 'Edit')], ['circle neutral-lighter', mbIcon({ variant: 'neutral-lighter', shape: 'circle' }, 'pencil', 'Edit')], ['square (no effect)', mbIcon({ variant: 'default', shape: 'square' }, 'pencil', 'Edit')]]),
          use: mbIcon({ variant: 'transparent', shape: 'circle', shadow: false }, 'pencil', 'Edit'),
          code: '<MButton variant="transparent" shape="circle" :shadow="false" aria-label="Edit"><MIcon name="pencil" /></MButton>',
          avoid: 'neutral-lighter, neutral, shape="square", classes such as small-icon-button',
          count: used('MButton', 'shape', ['circle', 'square']),
        },
        {
          title: 'Delete or remove',
          where: 'Delete in a confirm dialog, Remove next to other actions',
          today: variants([['error', mb({ variant: 'error' }, 'Delete')], ['danger', mb({ danger: true }, 'Delete')]]),
          use: () => row([mb({ variant: 'primary', danger: true }, 'Delete')(), mb({ variant: 'default', danger: true }, 'Remove')()]),
          code: '<MButton variant="primary" danger>Delete</MButton>  (in a confirm dialog)\n<MButton variant="default" danger>Remove</MButton>  (next to other actions)',
          avoid: 'variant="error", button-error class',
          count: used('MButton', 'variant', ['error']) + used('MButton', 'danger', ['true']),
        },
        {
          title: 'Approve and reject',
          where: 'Approval panels, accept or decline a request',
          today: variants([['button-success tint', mb({ class: 'button-success', style: 'background-color:color-mix(in srgb, var(--secondary-green) 20%, transparent);color:var(--secondary-green);border-color:transparent' }, 'Approve')], ['button-error tint', mb({ class: 'button-error', style: 'background-color:color-mix(in srgb, var(--secondary-red) 20%, transparent);color:var(--secondary-red);border-color:transparent' }, 'Reject')]]),
          use: () => row([mb({ variant: 'primary' }, 'Approve')(), mb({ variant: 'default', danger: true }, 'Reject')()]),
          code: '<MButton variant="primary">Approve</MButton>\n<MButton variant="default" danger>Reject</MButton>',
          avoid: 'success / error tints set with classes and inline styles',
        },
        {
          title: 'Dense rows',
          where: 'Buttons inside tables, filter bars and toolbars',
          today: variants([['small', mb({ variant: 'default', size: 'small' }, 'Apply')], ['sm (no effect)', mb({ variant: 'default', size: 'sm' }, 'Apply')], ['xs (no effect)', mb({ variant: 'default', size: 'xs' }, 'Apply')]]),
          use: mb({ variant: 'default', size: 'small' }, 'Apply'),
          code: '<MButton variant="default" size="small">Apply</MButton>',
          avoid: 'size="sm", "xs", "lg", "large"',
          count: used('MButton', 'size', ['small', 'sm', 'xs']),
        },
        {
          title: 'Action inside text',
          where: 'View details, Show all inside a sentence or a list',
          today: mb({ variant: 'link' }, 'View details'),
          use: mb({ variant: 'link' }, 'View details'),
          code: '<MButton variant="link">View details</MButton>',
          avoid: 'text variant, plain <a> styled as a button',
          count: used('MButton', 'variant', ['link']),
        },
        {
          title: 'Submit a form',
          where: 'The Save button of a form, while the request runs',
          today: variants([['type=submit', mb({ variant: 'primary', type: 'submit' })], ['loading', mb({ variant: 'primary', loading: true }, 'Saving')]]),
          use: mb({ variant: 'primary', type: 'submit', loading: true }, 'Saving'),
          code: '<MButton variant="primary" type="submit" :loading="saving">Save</MButton>',
          avoid: 'type="primary" / "transparent" / "danger" (type is not a colour)',
          count: used('MButton', 'type', ['submit']),
        },
      ],
      retire: [
        { from: 'variant: success · primary-alt', to: 'variant="primary"', count: used('MButton', 'variant', ['success', 'primary-alt']) },
        { from: 'variant: dashed · info · warning · secondary · neutral-lightest, and the outline flag', to: 'variant="default"', count: used('MButton', 'variant', ['dashed', 'info', 'warning', 'secondary', 'neutral-lightest']) + used('MButton', 'outline', ['true']) },
        { from: 'variant: text · ghost · neutral · neutral-light · neutral-lighter · icon · card-action', to: 'variant="transparent" :shadow="false"', count: used('MButton', 'variant', ['text', 'ghost', 'neutral', 'neutral-light', 'neutral-lighter', 'icon', 'card-action']) },
        { from: 'variant: error', to: 'danger flag on primary or default', count: used('MButton', 'variant', ['error']) },
        { from: 'size: sm · xs · lg (no effect today) · large', to: 'size="small" or the default size', count: used('MButton', 'size', ['sm', 'xs', 'lg', 'large']) },
        { from: 'shape: square (no effect) · round', to: 'no shape (4px corners); circle only for icon-only', count: used('MButton', 'shape', ['square', 'round']) },
        { from: 'rounded flag', to: 'leave the default', count: used('MButton', 'rounded', ['true', 'false']) },
        { from: 'type: primary · transparent · danger', to: 'variant (type is only button · submit · reset)', count: used('MButton', 'type', ['primary', 'transparent', 'danger']) },
        { from: 'Classes: small-icon-button ×271, button-neutral-lighter ×21, sidebar-v2-shell-icon-btn ×18, md-text-base ×19, icon-button ×12 …', to: 'the icon-only or quiet rule above; ask the library team for anything missing' },
      ],
      rules: [
        'Use one variant="primary" per area (form footer, dialog, page header). Every other button next to it is variant="default".',
        'Use only four variants: primary, default, transparent and link. Colour variants (success, error, warning, info, neutral…, primary-alt, dashed, text, ghost) are not used: status colour belongs to Alert and Badge.',
        'Destructive actions add the danger flag: variant="primary" danger in a confirm dialog, variant="default" danger next to other actions. Never variant="error".',
        'Icon-only buttons are always variant="transparent" shape="circle" :shadow="false", with an aria-label that names the action and a tooltip.',
        'Quiet buttons with text in toolbars and table headers are variant="transparent" :shadow="false".',
        'Two sizes: the default size everywhere, size="small" only inside tables, filter bars and toolbars. Never sm, xs, lg or large.',
        'Do not change shadow or rounded on primary and default buttons, and do not use shape="round" or "square".',
        'A form’s save button is type="submit" and gets :loading while the request runs. type is never used for colour.',
        'Write the main action first, then the others (left to right in LTR).',
        'Do not restyle a button with classes or inline styles. If a style is missing, ask the library team to add it.',
      ],
    },
    code: {
      component: '<Button>',
      useCases: [
        { title: 'Main action', where: 'Save, Create: one per view', use: ds(DsButton, { variant: 'primary' }, 'Save'), code: '<Button variant="primary">Save</Button>', avoid: 'a second primary in the same view' },
        { title: 'Other actions', where: 'Cancel, Back, Export', use: ds(DsButton, { variant: 'secondary' }, 'Cancel'), code: '<Button variant="secondary">Cancel</Button>', avoid: 'colour variants' },
        { title: 'Quiet actions', where: 'Toolbars, tables, next to content', use: ds(DsButton, { variant: 'tertiary' }, 'Refresh'), code: '<Button variant="tertiary">Refresh</Button>', avoid: 'grey-filled buttons' },
        { title: 'Icon-only', where: 'Row and card actions', use: () => row([dsIcon({ variant: 'tertiary' }, 'pencil', 'Edit')(), dsIcon({ variant: 'tertiary', tone: 'danger' }, 'trash-alt', 'Delete')()], 4), code: '<Button variant="tertiary" icon-only aria-label="Edit"><Icon name="pencil" /></Button>', avoid: 'round buttons, no aria-label' },
        { title: 'Delete or remove', where: 'Destructive actions, confirmed', use: () => row([ds(DsButton, { variant: 'primary', tone: 'danger' }, 'Delete')(), ds(DsButton, { variant: 'secondary', tone: 'danger' }, 'Remove')()]), code: '<Button variant="primary" tone="danger">Delete</Button>', avoid: 'a red colour variant' },
        { title: 'Dense rows', where: 'Tables, filters, toolbars', use: ds(DsButton, { variant: 'secondary', size: 'sm' }, 'Apply'), code: '<Button variant="secondary" size="sm">Apply</Button>', avoid: 'lg in tables' },
        { title: 'Action inside text', where: 'View details inside a sentence', use: ds(DsButton, { variant: 'link' }, 'View details'), code: '<Button variant="link">View details</Button>', avoid: 'tertiary inside text' },
      ],
      rules: [
        'One variant="primary" per view, for the main action. Everything else is secondary, tertiary or link.',
        'secondary for actions next to the main one, tertiary for toolbars, tables and icon buttons, link only inside text.',
        'Destructive actions use tone="danger" on any variant, and are confirmed with a ConfirmDialog.',
        'Icon-only buttons use iconOnly with an aria-label; it is also the tooltip.',
        'size="sm" in tables, filters, popovers and toolbars; md everywhere else. No lg: the live product has no large button.',
        'Use :loading while the action runs; the button keeps its width.',
        'Labels are verbs: "Create request", not "OK".',
        'No colour variants, shadows, round shapes or restyling classes.',
      ],
    },
  },

  // ==========================================================================
  Alert: {
    dev: {
      component: '<MAlert>',
      summary:
        'The developers document four types, banner and full (title + description) layouts, the icon and close flags, two restyling classes and two replacement slots. In the product 73 of 74 alerts are banners, the icon is hidden in 35 and the close icon is replaced in 31. DEV SUGGESTED keeps MAlert and fixes when each layout, the icon and closing are used.',
      today: '4 types · banner or full · icon on/off · closable on/off · #icon and #close-btn replaced · 2 restyling classes',
      suggested: '4 types by meaning · banner for one line, full for title + detail · icon always on · closable only for info and success',
      useCases: [
        {
          title: 'Something failed or is blocked',
          where: 'Bulk update errors on 25 list screens, SSL certificate apply failed, sign-in errors',
          today: variants([['error, icon hidden, class', alert({ type: 'error', banner: true, showIcon: false, closable: false, class: 'bulk-update-alert' }, 'Requests bulk operation failed because of error.')], ['error, closable', alert({ type: 'error', banner: true }, 'Requests bulk operation failed because of error.')]]),
          use: w(alert({ type: 'error', banner: true, closable: false }, 'Requests bulk operation failed because of error.'), 360),
          code: '<MAlert type="error" banner :closable="false">Requests bulk operation failed because of error.</MAlert>',
          avoid: ':show-icon="false", closable errors, bulk-update-alert class',
          count: used('MAlert', 'type', ['error']),
        },
        {
          title: 'Something to check',
          where: 'Change schedule conflict, SSL certificate applied to only some services, licence expiry on the dashboard',
          today: variants([['warning, class', alert({ type: 'warning', banner: true, closable: false, class: 'light-warning-alert' }, 'Change schedule conflict detected. Click here to view.')]]),
          use: w(alert({ type: 'warning', banner: true, closable: false }, CONFLICT), 360),
          code: '<MAlert type="warning" banner :closable="false">Change schedule conflict detected. <a :href="scheduleConflictHref" target="_blank">Click here to view.</a></MAlert>',
          avoid: 'light-warning-alert class',
          count: used('MAlert', 'type', ['warning']),
        },
        {
          title: 'A notice the user may close',
          where: 'Dashboard: configure security questions',
          today: variants([['info', alert({ type: 'info', banner: true }, 'Configure Security Questions?')]]),
          use: w(alert({ type: 'info', banner: true }, 'Configure Security Questions?'), 360),
          code: '<MAlert type="info" banner @close="hideNotice">Configure Security Questions?</MAlert>',
          avoid: 'info for errors or warnings',
          count: used('MAlert', 'type', ['info']),
        },
        {
          title: 'A finished result',
          where: 'SSL certificate dialog: applied to all services. The only success alert the live product shows (the success banners on the sign-in pages are never filled)',
          today: variants([['success, icon hidden', alert({ type: 'success', banner: true, showIcon: false, closable: false }, 'SSL certificate applied successfully.')]]),
          use: w(alert({ type: 'success', banner: true, closable: false }, 'SSL certificate applied successfully.'), 390),
          code: '<MAlert type="success" banner :closable="false">SSL certificate applied successfully.</MAlert>',
          avoid: ':show-icon="false"; a title (#message / #description): no live screen uses one; an alert for a quick "Saved"',
          count: used('MAlert', 'type', ['success']),
        },
      ],
      retire: [
        { from: ':show-icon="false"', to: 'leave the icon on', count: used('MAlert', 'showIcon', ['false']) },
        { from: '#close-btn slot (own close icon) ×31', to: 'the default close control' },
        { from: '#icon slot (own type icon) ×3', to: 'the icon of the type' },
        { from: 'class="bulk-update-alert" ×25', to: 'type="error" banner :closable="false"' },
        { from: 'class="light-warning-alert" ×1', to: 'type="warning" banner :closable="false"' },
        { from: 'closable error and warning alerts', to: ':closable="false" (they go away when the condition is fixed)' },
      ],
      rules: [
        'Pick the type by meaning: error = something failed or is blocked, warning = something to check, info = a notice, success = a finished result that must stay visible.',
        'One line of text: banner, with the text in the default slot. No title (#message / #description): no live screen uses one.',
        'Always show the icon of the type. Never :show-icon="false".',
        'At most one link in an alert, right after the text, in the text colour, bold and underlined (not blue, not in the tone colour: too light on the tint).',
        'All four types look the same apart from colour: light tinted background, thin border, coloured icon and close control, normal text. No solid filled alerts (error included, see the library issue).',
        'error and warning alerts about a condition that is still true use :closable="false"; they disappear when the condition is fixed. info and success alerts may be closed.',
        'Do not replace the close control (#close-btn) or the type icon (#icon), and do not restyle with classes.',
        'Put the alert next to what it is about; show at most one alert per area, the most serious one.',
        'Do not use an alert for field validation (show it under the field) or for a quick "Saved" (use a toast notification).',
        'Listen to @close when the page keeps state about the alert.',
      ],
      issues: [
        'Library bug, also on the developers’ page: the error banner is filled with solid red and draws its icon and close control in that same red, so neither can be seen, and it does not match warning, info and success. Fix to ask for: draw error like the other three types (light red background, red border, red icon and close, normal text). The DEV SUGGESTED column and the rules show the error alert with this fix; the DEV TODAY column shows it as it is today.',
      ],
    },
    code: {
      component: '<Alert>',
      useCases: [
        { title: 'Something failed or is blocked', where: 'Bulk update errors on 25 list screens, SSL certificate apply failed, sign-in errors', use: w(ds(DsAlert, { tone: 'danger' }, 'SSL certificate apply failed.'), 360), code: '<Alert tone="danger">SSL certificate apply failed.</Alert>', avoid: 'dismissible errors; warning for a real failure' },
        { title: 'Needs attention, nothing has failed yet', where: 'SSL certificate applied to only some services, change schedule conflict, licence expiry on the dashboard', use: () => col([w(ds(DsAlert, { tone: 'warning' }, 'SSL certificate applied to some services.'), 390)(), w(ds(DsAlert, { tone: 'warning' }, CONFLICT), 390)()], 8), code: '<Alert tone="warning">SSL certificate applied to some services.</Alert>\n<Alert tone="warning">Change schedule conflict detected. <a :href="scheduleConflictHref" target="_blank">Click here to view.</a></Alert>', avoid: 'danger for a partial result or something only unusual; hiding the icon' },
        { title: 'Notice the user may close', where: 'Dashboard: configure security questions', use: w(ds(DsAlert, { tone: 'info', dismissible: true }, 'Configure Security Questions?'), 360), code: '<Alert tone="info" dismissible>Configure Security Questions?</Alert>', avoid: 'a banner for a tip; info for a problem' },
        { title: 'A finished result', where: 'SSL certificate dialog: applied to all services. The only success alert the live product shows (the success banners on the sign-in pages are never filled)', use: w(ds(DsAlert, { tone: 'success' }, 'SSL certificate applied successfully.'), 390), code: '<Alert tone="success">SSL certificate applied successfully.</Alert>', avoid: 'a title (no live screen uses one); a success alert for a quick "Saved" (use Toast)' },
        { title: 'Whole page or panel (banner)', where: 'Top of a page: bulk update errors above a list, change schedule conflict. Banner is the position; the tone still follows the meaning.', use: () => col([w(ds(DsAlert, { tone: 'danger', variant: 'banner' }, 'Requests bulk operation failed because of error.'), 360)(), w(ds(DsAlert, { tone: 'warning', variant: 'banner' }, CONFLICT), 360)()], 8), code: '<Alert tone="danger" variant="banner">Requests bulk operation failed because of error.</Alert>\n<Alert tone="warning" variant="banner">Change schedule conflict detected. <a :href="scheduleConflictHref" target="_blank">Click here to view.</a></Alert>', avoid: 'more than one banner per page; a banner inside the content' },
      ],
      colors: [
        { tone: 'danger', meaning: 'Failed or blocked', token: '--secondary-red', light: '#EC5B5B', dark: '#EC5B5B', fillLight: '#FDEBEB', fillDark: '#221926', borderLight: '#FAD6D6', borderDark: '#40232E', icon: 'circle-x' },
        { tone: 'warning', meaning: 'Needs attention, not failed', token: '--secondary-orange', light: '#F47C22', dark: '#FA9950', fillLight: '#FEEFE4', fillDark: '#242025', borderLight: '#FCDEC8', borderDark: '#44322B', icon: 'circle-alert' },
        { tone: 'info', meaning: 'A notice', token: '--blue-600', light: '#155DFC', dark: '#155DFC', fillLight: '#E3ECFF', fillDark: '#09193A', borderLight: '#C4D6FE', borderDark: '#0A2356', icon: 'info' },
        { tone: 'success', meaning: 'A finished result', token: '--green-600', light: '#16A34A', dark: '#16A34A', fillLight: '#E3F4E9', fillDark: '#092224', borderLight: '#C5E8D2', borderDark: '#0B352A', icon: 'circle-check' },
      ],
      colorsNote: 'One formula for every tone: background = the tone colour at 12% (color-mix(in srgb, var(--token) 12%, transparent)), border = the same colour at 25%, icon and close = the tone colour at 100%, text = --page-text-color (#1D2A3E light, #CAD3E2 dark). Hex values are the result on the page background (#FFFFFF light, #07101F dark). Always write the token in code, never the hex. Checked against the live build (172.20.21.18): the tokens are the same; today info and success already use 12% and 25%, warning uses 14% and 30%, and error is a solid #F17A73 (--secondary-red-light) block with its icon in the same colour, so the icon cannot be seen. Suggested: the one 12% / 25% formula for all four.',
      rules: [
        'tone by meaning only: danger = failed or blocked, warning = needs attention but nothing has failed, info = a notice, success = a finished result. Never pick a tone for its colour.',
        'variant is the position, not the meaning: inline next to the content it is about; banner only at the top of a page, drawer or dialog, one per page. A banner uses the same tone it would have inline.',
        'Colours come only from the tone (see "Colours per tone" at the bottom): tinted background, thin border, coloured icon, normal text. No solid filled alerts, no custom colours or classes.',
        'The icon is on by default, so colour never carries the meaning alone. Turn it off (:icon="false") only for a bulk-error banner directly above its list, where the words already say it; the text then starts at a 16 px inset, in line with the list below.',
        'At most one action ("View error details", "Retry") in the #action slot: plain words with a small arrow (no box, no blue) at the end of the row, before the close control, in the text colour, semi-bold; underline on hover. Icon and text 8 px apart. A link that is part of the sentence ("Learn more") stays inline in the text.',
        'dismissible only for info. danger and warning stay until the condition is fixed; success stays until the user leaves the page.',
        'Not for field validation (show it under the field) or a quick "Saved" (use Toast).',
      ],
    },
  },

  // ==========================================================================
  AutoComplete: {
    dev: {
      component: '<MAutoComplete>',
      summary:
        'The developers document three sizes, the clear, border, loading and backfill options, and three settings that have no effect (:value, v-model and an #options slot). DEV SUGGESTED keeps MAutoComplete for free text with hints and fixes how options, the value and the size are passed.',
      today: '3 sizes · border on/off · clear on/off · :value, v-model and #options that do nothing',
      suggested: '2 sizes (default · small) · border and clear always on · options from @search · value read from @change, prefilled with default-value',
      useCases: [
        {
          title: 'Free text with suggestions',
          where: 'Tags, keys, names: any value is allowed',
          today: variants([['middle', w(ac({ size: 'middle' }), 180)], ['large', w(ac({ size: 'large' }), 180)]]),
          use: w(ac({}), 240),
          code: '<MAutoComplete :options="options" placeholder="Search assets…" @search="onSearch" @change="onChange" />',
          avoid: 'size="large" or "middle"',
          count: usesOf('MAutoComplete'),
        },
        {
          title: 'Prefilled value',
          where: 'Editing a saved value',
          today: variants([[':value (not shown)', w(ac({ value: 'Laptop' }), 180)], ['default-value', w(ac({ defaultValue: 'Laptop' }), 180)]]),
          use: w(ac({ defaultValue: 'Laptop' }), 240),
          code: '<MAutoComplete default-value="Laptop" :options="options" @change="onChange" />',
          avoid: ':value and v-model (they do not reach the field)',
          count: used('MAutoComplete', 'value', ['(dynamic)']),
        },
        {
          title: 'Tag-like input',
          where: 'Arrow keys copy the highlighted suggestion into the field',
          today: w(ac({ backfill: true }), 180),
          use: w(ac({ backfill: true }), 240),
          code: '<MAutoComplete :backfill="true" :options="options" @search="onSearch" />',
          avoid: 'backfill on normal search fields',
          count: used('MAutoComplete', 'backfill', ['true']),
        },
        {
          title: 'Suggestions from the server',
          where: 'Searching while the user types',
          today: w(serverAc, 180),
          use: w(serverAc, 240),
          code: '<MAutoComplete :loading="searching" :options="options" @search="onSearch" />',
          avoid: 'an empty list while loading',
          count: used('MAutoComplete', 'loading', ['(dynamic)']),
        },
        {
          title: 'Dense filter or table',
          where: 'Filter bars and table cells',
          today: w(ac({ size: 'small' }), 180),
          use: w(ac({ size: 'small' }), 200),
          code: '<MAutoComplete size="small" :options="options" @search="onSearch" />',
          avoid: 'size="small" in normal forms',
          count: used('MAutoComplete', 'size', ['small']),
        },
        {
          title: 'Only listed values are valid',
          where: 'Status, priority, technician',
          today: w(ac({}), 180),
          use: w(today('MSelect', { options: ASSETS.map((o) => ({ ...o, label: o.value })), placeholder: 'Select asset', style: 'width:100%' }), 240),
          code: '<MSelect :options="options" placeholder="Select asset" />',
          avoid: 'MAutoComplete: it accepts any typed text',
        },
      ],
      retire: [
        { from: ':value ×2 · v-model ×2', to: 'default-value to prefill, @change to read' },
        { from: '#options slot ×4 (the list stays empty)', to: ':options="[{ value, label }]"' },
        { from: ':bordered="false"', to: 'keep the border', count: used('MAutoComplete', 'bordered', ['false']) },
        { from: ':allow-clear="false"', to: 'keep the clear icon', count: used('MAutoComplete', 'allowClear', ['false']) },
        { from: 'size="large" · "middle"', to: 'the default size' },
      ],
      rules: [
        'Use MAutoComplete only when any typed text is allowed. When the value must come from a list, use MSelect.',
        'Pass options as { value, label } objects owned by the parent, and update them in @search (filter locally or call the server).',
        'Read the value from @change and prefill with default-value. Never use :value or v-model: they do not reach the field.',
        'Pass suggestions with :options. Never put options in an #options slot.',
        'Keep the border and the clear icon (the defaults).',
        'Two sizes: the default in forms, size="small" only in filter bars and tables.',
        'Suggestions from the server: on @search set :loading and show a "Loading…" row, then replace :options with the answer; ignore an older answer that arrives after a newer one.',
        'Use :backfill="true" only for tag-like inputs.',
        'The placeholder names what to type: "Search assets…".',
      ],
    },
    code: {
      component: '<Select searchable>',
      useCases: [
        { title: 'Pick from a long list', where: 'More than 8 options', use: w(() => h(DsSelect, { options: ASSETS.map((o) => ({ value: o.value, label: o.value })), searchable: true, placeholder: 'Select asset' }), 240), code: '<Select searchable :options="assetOptions" placeholder="Select asset" />', avoid: 'a separate autocomplete component' },
        { title: 'Pick from a short list', where: '8 options or fewer', use: w(() => h(DsSelect, { options: ASSETS.slice(0, 3).map((o) => ({ value: o.value, label: o.value })), placeholder: 'Select asset' }), 240), code: '<Select :options="options" placeholder="Select asset" />', avoid: 'searchable on short lists' },
        { title: 'Suggestions from the server', where: 'Type-ahead search', use: w(() => h(DsSelect, { loadOptions: searchRequesters, searchable: true, placeholder: 'Search requester' }), 240), code: '<Select searchable :load-options="searchRequesters" />', avoid: 'loading all options at once' },
        { title: 'Dense filter or table', where: 'Filter bars', use: w(() => h(DsSelect, { options: ASSETS.map((o) => ({ value: o.value, label: o.value })), size: 'sm', placeholder: 'Asset' }), 180), code: '<Select size="sm" :options="options" />', avoid: 'sm in normal forms' },
      ],
      rules: [
        'Every list uses Select; type-ahead is Select searchable (combobox mode where a new value is allowed, such as an email address).',
        'Turn on searchable when there are more than 8 options.',
        'Options come from a data adapter as [{ value, label }], never from a picker component per domain.',
        'Options from the server: pass load-options (query → options). The list shows "Loading…" while it waits, then the results; never an empty list or a spinner that does not stop.',
        'clearable only for optional fields.',
        'size="sm" in filter bars and tables, md everywhere else.',
        'The placeholder names the thing: "Select asset", "Search requester".',
      ],
    },
  },

  // ==========================================================================
  Avatar: {
    dev: {
      component: '<MAvatar>',
      summary:
        'The developers document circle and square shapes with initials, an icon or an image, in sizes 24 to 64 (default 50). Every avatar in the product is square. DEV SUGGESTED keeps MAvatar, square everywhere, with four sizes, each for one place.',
      today: '2 shapes · 5 documented sizes (default 50) · initials, icon or image',
      suggested: 'square only · 4 sizes: 24 · 32 · 40 · 64 · initials always given as the fallback',
      useCases: [
        {
          title: 'Person with a photo',
          where: 'Requester, technician, approver',
          today: variants([['circle 40', av({ shape: 'circle', size: 40, src: 'https://i.pravatar.cc/100?img=12' })], ['square 40', av({ shape: 'square', size: 40, src: 'https://i.pravatar.cc/100?img=12' })]]),
          use: av({ shape: 'square', size: 32, src: 'https://i.pravatar.cc/100?img=12', alt: 'Aarav Shah' }),
          code: '<MAvatar shape="square" :size="32" :src="user.avatar" :alt="user.name">\n  <template #icon>AS</template>\n</MAvatar>',
          avoid: 'shape="circle", no initials fallback',
          count: used('MAvatar', 'src', ['(dynamic)']),
        },
        {
          title: 'Person without a photo',
          where: 'Users with no picture',
          today: variants([['circle initials', av({ shape: 'circle', size: 40 }, 'KP')], ['square initials', av({ shape: 'square', size: 40 }, 'KP')]]),
          use: av({ shape: 'square', size: 32 }, 'KP'),
          code: '<MAvatar shape="square" :size="32"><template #icon>KP</template></MAvatar>',
          avoid: 'a person icon when the name is known',
        },
        {
          title: 'Unknown or system user',
          where: 'Automation, deleted user, email requester',
          today: av({ shape: 'circle', size: 40 }, icon('user')),
          use: av({ shape: 'square', size: 32 }, icon('user')),
          code: '<MAvatar shape="square" :size="32"><template #icon><MIcon name="user" /></template></MAvatar>',
          avoid: 'the icon prop (use the #icon slot)',
        },
        {
          title: 'Size by place',
          where: '24 tables, lists, fields · 32 comments and cards · 40 drawer and detail headers · 64 profile page',
          today: variants([24, 32, 40, 50, 64].map((s) => [String(s), av({ size: s }, 'KP')])),
          use: () => row([24, 32, 40, 64].map((s) => av({ shape: 'square', size: s }, 'KP')())),
          code: '<MAvatar shape="square" :size="24">…</MAvatar>   (tables, lists, fields)\n:size="32" comments and cards · :size="40" headers · :size="64" profile',
          avoid: 'the default 50, other pixel sizes (25, 30, 35, 70)',
        },
      ],
      retire: [
        { from: 'shape="circle" (the default)', to: 'shape="square", as every avatar in the product' },
        { from: 'size 50 (the default) and other pixel sizes', to: '24 · 32 · 40 · 64' },
        { from: 'icon prop', to: '#icon slot' },
        { from: 'image without #icon fallback', to: 'initials in #icon' },
      ],
      rules: [
        'Always shape="square": every avatar in the product is square. Never mix shapes.',
        'Always set the size from the scale: 24 in tables, lists and fields; 32 in comments and cards; 40 in drawer and detail headers; 64 on the profile page. Never rely on the default 50.',
        'Always give the initials in #icon, also when there is an image: they show if the image fails.',
        'Set alt to the person’s name.',
        'Use the person icon only when no name is known (automation, deleted user).',
        'An avatar does not react to clicks. Wrap it in a link or a dropdown for a profile or a menu.',
        'Use Badge for counts and status, not the avatar.',
      ],
    },
    code: {
      component: '<Avatar>',
      useCases: [
        { title: 'Tables, lists, fields', where: 'Assignee column, requester field', use: () => h(DsAvatar, { name: 'Aarav Shah', size: 'sm' }), code: '<Avatar name="Aarav Shah" size="sm" :src="user.avatar" />', avoid: 'pixel sizes' },
        { title: 'Conversation and cards', where: 'Comments, chat', use: () => h(DsAvatar, { name: 'Priya Nair', size: 'md' }), code: '<Avatar name="Priya Nair" size="md" />', avoid: 'pixel sizes' },
        { title: 'Headers', where: 'Requester, header user menu', use: () => h(DsAvatar, { name: 'Priya Nair', size: 'md' }), code: '<Avatar name="Priya Nair" size="md" />', avoid: 'lg (40): no live screen uses it' },
        { title: 'Profile page', where: 'User profile header', use: () => h(DsAvatar, { name: 'Priya Nair', size: 'xl' }), code: '<Avatar name="Priya Nair" size="xl" />', avoid: '' },
      ],
      rules: [
        'Always pass name, even with an image: it gives the initials, alt text and tooltip.',
        'Keep avatars square; circle only for non-person marks.',
        'Three sizes, from the live product: sm (24) in lists, tables and fields (replaces 20, 24, 25 and small); md (32) in headers, cards and conversation; xl (64) on the profile page (replaces 70).',
      ],
    },
  },

  // ==========================================================================
  Badge: {
    dev: {
      component: '<MBadge>',
      summary:
        'The developers document counts (with overflow and show-zero), a dot, five status dots with text, offset and a free colour. DEV SUGGESTED keeps MBadge and gives each form one job: count for numbers the user acts on, dot for "something new", status for state next to a name, with the library’s own colours.',
      today: 'count · dot · 5 status dots · free colour · offset · overflow-count · show-zero',
      suggested: 'count · dot · status + text, each for one job · default colours only · overflow 99 · no zero',
      useCases: [
        {
          title: 'Number to act on',
          where: 'Unread notifications, pending approvals on a bell or menu item',
          today: variants([['count', badge({ count: 5 }, box)], ['color #108ee9', badge({ count: 5, color: '#108ee9' }, box)]]),
          use: badge({ count: 5 }, box),
          code: '<MBadge :count="unread"><MIcon name="bell" /></MBadge>',
          avoid: 'color="#hex", number-style',
          count: used('MBadge', 'count', ['(dynamic)', '2']),
        },
        {
          title: 'Large numbers',
          where: 'Counts that can grow',
          today: variants([['overflow 99', badge({ count: 120 }, box)], ['overflow 999', badge({ count: 1200, overflowCount: 999 }, box)]]),
          use: badge({ count: 120 }, box),
          code: '<MBadge :count="pending">…</MBadge>   (shows 99+)',
          avoid: ':overflow-count="999"',
          count: used('MBadge', 'overflowCount', ['999']),
        },
        {
          title: 'Something new, number not important',
          where: 'New activity on a tab or menu item',
          today: badge({ dot: true }, box),
          use: badge({ dot: true }, box),
          code: '<MBadge dot><MIcon name="bell" /></MBadge>',
          avoid: 'a count of 1 to mean "new"',
        },
        {
          title: 'State next to a name or row',
          where: 'Online, Failed, In progress',
          today: () => row(['success', 'processing', 'default', 'error', 'warning'].map((s) => badge({ status: s, text: s })())),
          use: () => row([badge({ status: 'success', text: 'Online' })(), badge({ status: 'error', text: 'Failed' })(), badge({ status: 'processing', text: 'In progress' })()]),
          code: '<MBadge status="success" text="Online" />',
          avoid: 'a status dot without text',
        },
        {
          title: 'Zero',
          where: 'Nothing pending',
          today: badge({ count: 0, showZero: true }, box),
          use: badge({ count: 0 }, box),
          code: '<MBadge :count="0">…</MBadge>   (nothing is shown)',
          avoid: 'show-zero, unless zero is the information',
          count: used('MBadge', 'showZero', ['true']),
        },
      ],
      retire: [
        { from: 'color="#108ee9" (and any free colour)', to: 'the default count colour or a status', count: used('MBadge', 'color', ['#108ee9']) },
        { from: ':overflow-count="999"', to: 'the default 99 (shows 99+)', count: used('MBadge', 'overflowCount', ['999']) },
        { from: 'show-zero', to: 'leave it off', count: used('MBadge', 'showZero', ['true']) },
        { from: 'offset per screen · number-style', to: 'the default position and style' },
      ],
      rules: [
        'count for a number the user acts on (unread, pending); dot when something is new and the number does not matter; status with text for a state next to a name or a row.',
        'Never show a zero count: leave show-zero off unless zero itself is the information.',
        'Keep the library’s colours: red for counts and the five status colours. Never set color or number-style.',
        'Keep overflow-count at the default 99.',
        'A status dot always has text next to it.',
        'Do not move a badge with offset per screen.',
        'A badge is not a label or a chip: use Tag for labels and filters.',
      ],
    },
    code: {
      component: '<Badge>',
      useCases: [
        { title: 'Status in a table', where: 'Request status, SLA state', use: () => row([h(DsBadge, { tone: 'info', dot: true }, () => 'In progress'), h(DsBadge, { tone: 'success', dot: true }, () => 'Resolved')]), code: '<Badge tone="info" dot>In progress</Badge>', avoid: 'hex colours' },
        { title: 'One key status per view', where: 'Detail page header', use: () => h(DsBadge, { tone: 'danger', appearance: 'solid' }, () => 'Overdue'), code: '<Badge tone="danger" appearance="solid">Overdue</Badge>', avoid: 'more than one solid badge per row' },
        { title: 'User tags and filters', where: 'Tags, applied filters', use: () => h(DsBadge, { tone: 'neutral', appearance: 'outline', removable: true }, () => 'VPN'), code: '<Badge appearance="outline" removable>VPN</Badge>', avoid: 'clickable badges' },
        { title: 'Count', where: 'Header notifications, chat unread, pending surveys, selected modules', use: () => h(DsBadge, { tone: 'brand', count: 120 }), code: '<Badge tone="brand" :count="pending" />', avoid: 'a badge as a character counter (SMS box): that is plain text' },
      ],
      rules: [
        'tone is meaning, not decoration: success = done or healthy, warning = needs attention, danger = failed or overdue, info = in progress, brand = counts, neutral = everything else.',
        'Map every product status to one tone, once, in a shared table.',
        'appearance="subtle" in tables and lists, "solid" for one key status per view, "outline" for user tags and filters.',
        'size="sm" in dense tables and next to titles; md elsewhere.',
        'Colour always comes with text. No dot-only badges: the live product has none.',
        'Badges are not clickable; use Button, Link or a filter chip in Select.',
      ],
    },
  },
}

// ---- Alert at live size: the same widths and real markup as the live product screens.
// Real text and markup from the product (components/item-selection-list/ticket-list.vue and the English strings).
const BULK = 'Requests bulk operation failed because of error.'
const bulkToday = () => today('MAlert', { type: 'error', banner: true, showIcon: false, class: 'bulk-update-alert' }, () => [
  h('span', { class: 'ml-2 text-secondary-red' }, BULK),
  h('b', { class: 'text-underline ml-2 text-secondary-red inline-flex items-center whitespace-nowrap', style: 'text-decoration: underline' }, [h('span', null, 'View error details'), h(resolveComponent('MIcon'), { name: 'chevron-right', class: 'ml-1' })]),
])()
const viewErrors = () => h('a', { href: 'javascript:;' }, 'View error details')
const LIVE_TODAY = {
  list: bulkToday,
  dashboard: () => today('MAlert', { type: 'warning', banner: true }, 'License Will Expired At')(),
  signin: () => h('div', { style: 'display:flex;flex-direction:column;gap:16px' }, [
    today('MAlert', { type: 'error', banner: true, showIcon: false, closable: false }, () => h('div', { class: '!mx-3' }, 'Invalid Credentials, Please try again.'))(),
  ]),
}
const LIVE_CONTEXTS = [
  { key: 'list', title: 'List page, above the list', where: 'Bulk update errors on 25 list screens (requests, assets, projects …)', width: null },
  { key: 'dashboard', title: 'Dashboard, top of the page', where: 'Licence expiring. The real text today is "License Will Expired At": the string has no place for the date (copy bug to report)', width: null },
  { key: 'signin', title: 'Sign-in card', where: 'Login, forgot and reset password, MFA: inside the 440 px card (390 px for content). Only error banners are shown here', width: 390 },
]
const LIVE_DEV = {
  list: () => alert({ type: 'error', banner: true, closable: false }, () => [BULK, ' ', viewErrors()])(),
  dashboard: () => alert({ type: 'warning', banner: true, closable: false }, 'License Will Expired At')(),
  signin: () => h('div', { style: 'display:flex;flex-direction:column;gap:16px' }, [
    alert({ type: 'error', banner: true, closable: false }, 'Invalid Credentials, Please try again.')(),
  ]),
}
const LIVE_CODE = {
  list: () => h(DsAlert, { tone: 'danger' }, { default: () => BULK, action: viewErrors }),
  dashboard: () => h(DsAlert, { tone: 'warning', variant: 'banner' }, () => 'License Will Expired At'),
  signin: () => h('div', { style: 'display:flex;flex-direction:column;gap:16px' }, [
    h(DsAlert, { tone: 'danger' }, () => 'Invalid Credentials, Please try again.'),
  ]),
}
// Not attached to the rules: a before/after comparison is review material, not a rule (the tabs already compare).
// Kept here so it can be shown in a review page if needed: RULES.Alert.code.liveSize = …
void LIVE_CONTEXTS, LIVE_TODAY, LIVE_DEV, LIVE_CODE

// C components: DEV SUGGESTED (rules-dev-c.js) and CODE SUGGESTED (rules-code-c.js).
for (const [id, dev] of Object.entries(DEV_C)) RULES[id] = { ...(RULES[id] || {}), dev }
for (const [id, code] of Object.entries(CODE_C)) RULES[id] = { ...(RULES[id] || {}), code }

// D components + Empty States: DEV SUGGESTED (rules-dev-d.js) and CODE SUGGESTED (rules-code-d.js).
for (const [id, dev] of Object.entries(DEV_D)) RULES[id] = { ...(RULES[id] || {}), dev }
for (const [id, code] of Object.entries(CODE_D)) RULES[id] = { ...(RULES[id] || {}), code }

/** Rules for a component id ('Button'), or null. */
export const rulesFor = (id) => RULES[id] || null
