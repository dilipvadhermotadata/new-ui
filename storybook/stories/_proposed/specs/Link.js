/**
 * Suggested: Link. Replaces FlotoAnchorLink, FlotoAnchorLinks and FlotoDownloadLink.
 * (FlotoLink used as a button is covered by Button.)
 */
import { h } from 'vue'
import DsLink from '../DsLink.vue'
import DsButton from '../DsButton.vue'
import { used, usesOf, today, icon } from '../helpers'

const l = (props, text = 'View request') => () => h(DsLink, props, () => text)
// A product template rendered as-is (the real components, globally registered).
const tpl = (template) => { const C = { template }; return () => h(C) }
const p = (children) => h('p', { style: 'margin:0;font-size:13px;line-height:1.6;max-width:340px' }, children)

export default {
  id: 'Link',
  group: 'Navigation',
  component: 'DsLink',
  replaces: ['FlotoAnchorLink', 'FlotoAnchorLinks', 'FlotoDownloadLink'],
  title: 'Link',
  summary:
    'Links go somewhere; buttons do something. Three variants, blue (--page-link-color) with a clear hover and focus. External and download links say so with an icon.',
  before: `${usesOf('FlotoAnchorLink') + usesOf('FlotoAnchorLinks') + usesOf('FlotoDownloadLink')} uses · 3 components · href="javascript:;" used as a button · plus ${usesOf('FlotoLink')} FlotoLink (half of them styled as buttons)`,
  after: '3 variants · external · download · disabled',
  api: [
    { prop: 'href / to', values: 'URL · route', default: '—', note: 'Always a real destination. No javascript:; links: use a Button.' },
    { prop: 'variant', values: 'inline · standalone · subtle', default: 'standalone', note: 'inline inside sentences (always underlined), standalone on its own, subtle for metadata (requester name in a row).' },
    { prop: 'external', values: 'boolean', default: 'false', note: 'New tab + icon + rel="noopener noreferrer".' },
    { prop: 'download', values: 'file name', default: '—', note: 'Download icon before the text (replaces FlotoDownloadLink).' },
    { prop: 'disabled', values: 'boolean', default: 'false', note: 'Text colour, no pointer, aria-disabled.' },
  ],
  useCases: [
    {
      title: 'Action inside a sentence',
      where: '"Clear all" after filters, "Mark all as read", "Show more"',
      today: tpl('<p style="margin:0;font-size:13px">3 filters applied. <FlotoAnchorLink>Clear all</FlotoAnchorLink></p>'),
      todayNote: 'A link with no destination that behaves like a button.',
      suggested: () => p(['3 filters applied. ', h(DsButton, { variant: 'link' }, () => 'Clear all')]),
      change: 'Same blue look, but it becomes a real button (link style), so keyboard and screen readers treat it as an action.',
      count: used('FlotoAnchorLink', 'href', ['(not set)', 'javascript:;']),
    },
    {
      title: 'Action link with an icon',
      where: '"+ Add another approver", "+ Add condition"',
      today: tpl('<FlotoAnchorLink class="inline-flex items-center gap-1"><MIcon name="plus-circle" /> Add another approver</FlotoAnchorLink>'),
      todayNote: 'Icon and spacing are added by hand on each screen.',
      suggested: () => h(DsButton, { variant: 'link' }, { default: () => 'Add another approver', leading: icon('plus-circle') }),
      change: 'Link-style Button with a built-in icon slot: same icon size and gap everywhere, no hand-made spacing.',
    },
    {
      title: 'Opens another website',
      where: 'Knowledge base, vendor portal, documentation',
      today: tpl('<FlotoAnchorLink href="https://docs.motadata.com" target="_blank" rel="noopener noreferrer">Knowledge base</FlotoAnchorLink>'),
      todayNote: 'Opens a new tab with no visual hint.',
      suggested: () => h(DsLink, { href: 'https://docs.motadata.com', external: true }, () => 'Knowledge base'),
      change: 'Adds an "opens in a new tab" icon so users know they are leaving the page.',
      count: used('FlotoAnchorLink', 'target', ['_blank']),
    },
    {
      title: 'Disabled link',
      where: 'Actions the user has no permission for',
      today: tpl('<FlotoAnchorLink disabled>Reopen request</FlotoAnchorLink>'),
      todayNote: 'The disabled setting does not change the look: it still shows as a normal blue link.',
      suggested: () => h(DsLink, { disabled: true }, () => 'Reopen request'),
      change: 'One disabled look in grey text, not clickable, and announced as disabled.',
      count: used('FlotoAnchorLink', 'disabled', ['(dynamic)', 'true']),
    },
    {
      title: 'Download a file',
      where: 'Attachments, exported reports, invoices',
      from: ['FlotoDownloadLink'],
      today: tpl('<FlotoDownloadLink url="#" file-name="invoice-0091.pdf" title="invoice-0091.pdf" />'),
      todayNote: 'Looks like any other link; a spinner appears only after clicking.',
      suggested: () => h(DsLink, { download: 'invoice-0091.pdf' }, () => 'invoice-0091.pdf'),
      change: 'A download icon before the file name shows it is a file, before anyone clicks.',
      count: usesOf('FlotoDownloadLink'),
    },
    {
      title: 'Download in the background',
      where: 'Large exports that are prepared on the server',
      from: ['FlotoDownloadLink'],
      today: tpl('<FlotoDownloadLink url="#" file-name="requests.xlsx" title="Export (requests.xlsx)" allow-background-download />'),
      todayNote: 'Same link; the file is generated, then downloaded.',
      suggested: () => h(DsLink, { download: 'requests.xlsx' }, () => 'Export (requests.xlsx)'),
      change: 'Gets the same download icon; the file is still prepared on the server first.',
      count: used('FlotoDownloadLink', 'allowBackgroundDownload', ['true', '(dynamic)']),
    },
  ],
  sections: [
    {
      title: 'variant',
      items: [
        { label: 'standalone', render: l({}) },
        { label: 'subtle', render: l({ variant: 'subtle' }, 'Priya Sharma') },
        { label: 'inline', render: () => p(['The laptop was replaced under ', h(DsLink, { variant: 'inline' }, () => 'contract CT-0091'), '. See the asset record for details.']) },
      ],
    },
    {
      title: 'states',
      items: [
        { label: 'default', render: l({}) },
        { label: 'hover', render: l({ forceState: 'hover' }) },
        { label: 'focus', render: l({ forceState: 'focus' }) },
        { label: 'disabled', render: l({ disabled: true }) },
      ],
    },
    {
      title: 'options',
      items: [
        { label: 'external', render: l({ external: true, href: 'https://docs.motadata.com' }, 'Knowledge base') },
        { label: 'download', render: l({ download: 'invoice-0091.pdf' }, 'invoice-0091.pdf') },
      ],
    },
  ],
  guidance: {
    do: [
      'Use link text that names the destination (“View request REQ-1042”).',
      'Mark external links and downloads.',
      'Use subtle links for names and IDs in dense tables.',
    ],
    dont: [
      'Don’t use href="javascript:;" for actions; use a tertiary Button.',
      'Don’t style a link as a button or a button as a link.',
      'Don’t write “click here”.',
    ],
  },
  migration: [
    { from: '<FlotoAnchorLink> (no href: acts as a button)', to: '<Button variant="link"> or <Link :to>', count: used('FlotoAnchorLink', 'href', ['(not set)', 'javascript:;']) },
    { from: '<FlotoAnchorLink :href> · target="_blank"', to: '<Link :href external>', count: used('FlotoAnchorLink', 'href', ['(dynamic)']) },
    { from: '<FlotoDownloadLink>', to: '<Link :href :download>', count: usesOf('FlotoDownloadLink') },
    { from: '<FlotoAnchorLinks>', to: 'list of <Link>', count: usesOf('FlotoAnchorLinks') },
    { from: '<FlotoLink> without as-button (router link)', to: '<Link :to>', count: usesOf('FlotoLink') - used('FlotoLink', 'asButton', ['true']) },
  ],
}
