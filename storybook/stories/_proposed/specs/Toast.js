/**
 * Suggested: Toast. Replaces the notification helpers (useNotifications():
 * errorNotification, successNotification, infoNotification), which are
 * functions, not components, so `replaces` is empty.
 */
import { h, computed, defineComponent } from 'vue'
// The product's notifications and toasts are ant-design-vue notification /
// message calls; their panels are rendered here as they look on screen.
import NotificationPanel from 'ant-design-vue/es/notification/PurePanel'
import { PureContent } from 'ant-design-vue/es/message/PurePanel'
import Notice from 'ant-design-vue/es/vc-notification/Notice'
import useMessageStyle from 'ant-design-vue/es/message/style'
import { useConfigContextInject } from 'ant-design-vue/es/config-provider/context'
import DsToast from '../DsToast.vue'
import { col } from '../helpers'

// Counted with grep in motadata-itsm-frontend-vue3/src (not in usage.json).
const CALLS = { files: 208, error: 127, success: 33, info: 5, successToast: 87, errorToast: 50 }

const toast = (props) => () => h(DsToast, props)
/** Today: the corner card from successNotification / errorNotification / infoNotification. */
const notice = (type, message, description) => () => h('div', { style: 'width:384px' }, [h(NotificationPanel, { type, message, description })])
/** Today: the short line at the top of the screen from successToast / errorToast. */
// ant's message PurePanel returns a vnode from setup() (renders nothing), so build it from the same parts.
const MsgPanel = defineComponent({
  props: ['type'],
  setup(props, { slots }) {
    const { getPrefixCls } = useConfigContextInject()
    const prefixCls = computed(() => getPrefixCls('message'))
    const [, hashId] = useMessageStyle(prefixCls)
    return () => h(Notice, { prefixCls: prefixCls.value, class: [hashId.value, `${prefixCls.value}-notice-pure-panel`], noticeKey: 'pure', duration: null }, {
      default: () => [h(PureContent, { prefixCls: prefixCls.value, type: props.type }, { default: () => slots.default?.() })],
    })
  },
})
const msg = (type, text) => () => h(MsgPanel, { type }, () => text)

export default {
  id: 'Toast',
  group: 'Feedback',
  component: 'DsToast',
  replaces: [],
  // Not a component today: shown instead of the replaces list (needs SuggestedView support).
  replacesText: `useNotifications() helpers · ${CALLS.error + CALLS.success + CALLS.info} calls in ${CALLS.files} files · successToast / errorToast ${CALLS.successToast + CALLS.errorToast} calls`,
  title: 'Toast',
  summary:
    'A short message that confirms what the user just did, with an optional Undo. It appears bottom-left, stacks up to three, and closes by itself after 5 seconds. Failures that need action stay until closed.',
  before: `useNotifications() in ${CALLS.files} files · errorNotification ${CALLS.error} · successNotification ${CALLS.success} · infoNotification ${CALLS.info} · plus successToast ${CALLS.successToast} · errorToast ${CALLS.errorToast} (top-centre line): two styles, two places`,
  after: '1 toast · 4 tones · optional action · one place, one duration',
  useCases: [
    {
      title: 'Confirm a save',
      where: 'Request saved, Settings updated',
      today: notice('success', 'Request INC-1042 saved', ''),
      todayNote: 'A dark card in the top-right corner with a tick icon; closes after 3 seconds.',
      suggested: toast({ tone: 'success', message: 'Request INC-1042 saved.' }),
      change: 'A compact toast at the bottom-left that names the record and stays 5 seconds.',
      count: CALLS.success,
    },
    {
      title: 'Short confirmation line',
      where: 'Copied, Added to favourites, Assigned',
      today: msg('success', 'Request INC-1042 assigned to Network team'),
      todayNote: 'A second style: a small line at the top centre of the screen.',
      suggested: toast({ tone: 'success', message: 'INC-1042 assigned to Network team.' }),
      change: 'Uses the same toast as every other confirmation, in the same place.',
      count: CALLS.successToast,
    },
    {
      title: 'Something failed',
      where: 'Save failed, Could not load, Permission denied',
      today: notice('error', 'Could not save the request', 'Group "Network team" is inactive.'),
      todayNote: 'The same dark card with a cross icon; it disappears after 3 seconds, even for errors.',
      suggested: toast({ tone: 'danger', message: 'Could not save the request. Try again.', action: 'Retry', duration: 0 }),
      change: 'Stays until it is closed and offers Retry, so the error cannot be missed.',
      count: CALLS.error,
    },
    {
      title: 'Short error line',
      where: 'Upload failed, Invalid value',
      today: msg('error', 'Could not assign technician: group is inactive'),
      todayNote: 'The same top-centre line with a red icon; also closes after 3 seconds.',
      suggested: toast({ tone: 'danger', message: 'Could not assign the technician: the group is inactive.', duration: 0 }),
      change: 'Same red toast as other failures, kept until closed.',
      count: CALLS.errorToast,
    },
    {
      title: 'Information',
      where: 'Export started, Sync queued',
      today: notice('info', 'Export started', 'You will get an email when the file is ready.'),
      todayNote: 'The same dark card with an info icon, top-right corner.',
      suggested: toast({ tone: 'neutral', message: 'Export started. You will get an email when it is ready.' }),
      change: 'Neutral grey toast in the same place and size as the others.',
      count: CALLS.info,
    },
  ],
  api: [
    { prop: 'tone', values: 'neutral · success · warning · danger', default: 'neutral', note: 'success after a save; danger when the action failed.' },
    { prop: 'message', values: 'string', default: '—', note: 'One sentence, past tense, names the thing: "Request INC-1042 saved".' },
    { prop: 'action', values: 'string', default: '—', note: 'One action: Undo, View, Retry. Never two.' },
    { prop: 'duration', values: 'ms · 0', default: '5000', note: 'danger toasts and toasts with an action use 0 (stay until closed).' },
    { prop: 'toast.show({ … })', values: 'function', default: '—', note: 'Replaces errorNotification / successNotification / infoNotification.' },
  ],
  sections: [
    {
      title: 'tone',
      items: [
        { label: 'neutral', render: toast({ tone: 'neutral', message: 'Request INC-1042 moved to Pending.' }) },
        { label: 'success', render: toast({ tone: 'success', message: 'Request INC-1042 saved.' }) },
        { label: 'warning', render: toast({ tone: 'warning', message: '2 of 5 attachments were too large and were skipped.' }) },
        { label: 'danger', render: toast({ tone: 'danger', message: 'Could not save the request. Try again.', action: 'Retry', duration: 0 }) },
      ],
    },
    {
      title: 'with action',
      hint: 'one action, the toast stays until it is used or closed',
      items: [
        { label: 'undo', render: toast({ tone: 'neutral', message: '3 requests deleted.', action: 'Undo', duration: 0 }) },
        { label: 'view', render: toast({ tone: 'success', message: 'Change CHG-208 created.', action: 'View' }) },
      ],
    },
    {
      title: 'in context',
      hint: 'bottom-left of the screen, newest at the bottom, max 3',
      items: [
        {
          label: 'stack',
          render: () =>
            h('div', { style: 'position:relative;width:420px;height:200px;border:1px solid var(--border-color);border-radius:8px;background:var(--neutral-lightest)' }, [
              h('div', { style: 'position:absolute;left:16px;bottom:16px' }, [
                col([
                  h(DsToast, { tone: 'success', message: 'Request INC-1041 saved.' }),
                  h(DsToast, { tone: 'neutral', message: '3 requests deleted.', action: 'Undo' }),
                ], 8),
              ]),
            ]),
        },
      ],
    },
  ],
  guidance: {
    do: [
      'Use a toast to confirm an action the user just took.',
      'Offer Undo instead of a confirm dialog for actions that can be undone.',
      'Name the object: "Request INC-1042 saved", not "Saved successfully".',
      'Keep a failure toast open until the user closes it.',
    ],
    dont: [
      'Don’t use a toast for form validation errors: show them on the fields.',
      'Don’t show a toast for every background refresh.',
      'Don’t put more than one action or any links in the message text.',
      'Don’t show "Success!" with no detail.',
    ],
  },
  migration: [
    { from: 'errorNotification({ message })', to: 'toast.show({ tone: "danger", message, duration: 0 })', count: CALLS.error },
    { from: 'successNotification({ message })', to: 'toast.show({ tone: "success", message })', count: CALLS.success },
    { from: 'infoNotification({ message })', to: 'toast.show({ message })', count: CALLS.info },
    { from: 'successToast(text) (top-centre line)', to: 'toast.show({ tone: "success", message })', count: CALLS.successToast },
    { from: 'errorToast(text) (top-centre line)', to: 'toast.show({ tone: "danger", message, duration: 0 })', count: CALLS.errorToast },
  ],
}
