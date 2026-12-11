<!--
  Proposed EmailThread (Suggested Design System). A ticket's conversation as a normal email thread:
  one flat list in time order (no nesting), grouped under date dividers, as the product's new
  conversation view does (components/conversation/v2).
  Molecule built only from our Avatar, AvatarGroup, Badge, Icon, Button, Tooltip and TextField.

  items   [{ id, kind: 'email' | 'note', author: { name, src?, email }, day, time,
             to?: [email], cc?: [email], subject?, text, quote?, attachments?: [{ name, size }],
             inReplyTo?: id }]
  fold    show only the latest `keep` items behind an "N activities" pill   (default: true)
  keep    items visible when folded                                        (default: 3)

  - An email says whom it went to: "Replied to a, b, Cc: c" on one line; the full list is in the tooltip.
  - Reply / Forward appear on hover or keyboard focus of an email and open the composer under THAT email.
    A reply sent from there names the email it answers ("↩ In reply to Arnav Desai · 2 days ago") with
    the first line of that email, so a reply to an older email is never confused with the latest one.
  - The quoted earlier mail inside an email stays folded behind "•••".
  - Internal notes: Note + Internal badges and a warm bubble with an orange edge. Notes cannot be
    replied to or forwarded (they never leave the team).
-->
<template>
  <section class="ds-et" aria-label="Conversation">
    <div v-if="hidden.length" class="ds-et__rule">
      <button type="button" class="ds-et__pill" :aria-expanded="String(open)" @click="open = !open">
        <DsAvatarGroup :people="hiddenPeople" size="xs" :max="3" />
        <span>{{ open ? 'Show fewer' : `${hidden.length} ${hidden.length === 1 ? 'activity' : 'activities'}` }}</span>
        <DsIcon name="lucide-chevrons-up-down" size="xs" tone="muted" />
      </button>
    </div>

    <ol class="ds-et__list">
      <template v-for="(m, i) in shown" :key="m.id">
        <li v-if="i === 0 || shown[i - 1].day !== m.day" class="ds-et__rule ds-et__day" role="separator">
          <span>{{ m.day }}</span>
        </li>
        <li class="ds-et__item" :class="m.kind === 'note' && 'ds-et__item--note'">
          <article :aria-label="`${m.kind === 'note' ? 'Internal note' : 'Email'} from ${m.author.name}, ${m.time}`">
            <DsAvatar class="ds-et__avatar" :name="m.author.name" :src="m.author.src" :tone="m.author.tone" size="md" />
            <div class="ds-et__body">
              <header class="ds-et__head">
                <b class="ds-et__author">{{ m.author.name }}</b>
                <span class="ds-et__time">{{ m.time }}</span>
                <template v-if="m.kind === 'note'">
                  <DsBadge tone="danger" size="sm"><template #leading><DsIcon name="lucide-file-text" size="xs" /></template>Note</DsBadge>
                  <DsBadge tone="neutral" size="sm"><template #leading><DsIcon name="lucide-lock" size="xs" /></template>Internal</DsBadge>
                </template>
              </header>

              <DsTooltip v-if="m.kind === 'email' && m.to?.length" :content="recipients(m)" placement="bottom" class="ds-et__to-tip">
                <div class="ds-et__to" tabindex="0">{{ recipients(m) }}</div>
              </DsTooltip>

              <div v-if="m.inReplyTo && byId[m.inReplyTo]" class="ds-et__ref">
                <DsIcon name="lucide-reply" size="xs" tone="muted" />
                <span class="ds-et__ref-who">In reply to {{ byId[m.inReplyTo].author.name }} · {{ byId[m.inReplyTo].time }}</span>
                <span class="ds-et__ref-text">“{{ byId[m.inReplyTo].text }}”</span>
              </div>

              <div v-if="m.subject" class="ds-et__subject">{{ m.subject }}</div>

              <div class="ds-et__bubble">
                <p>{{ m.text }}</p>
                <template v-if="m.quote">
                  <button type="button" class="ds-et__trail" :aria-expanded="String(!!quotes[m.id])" :aria-label="quotes[m.id] ? 'Hide quoted text' : 'Show quoted text'" @click="quotes[m.id] = !quotes[m.id]">
                    <DsIcon name="ellipsis-h" size="sm" />
                  </button>
                  <blockquote v-if="quotes[m.id]" class="ds-et__quote">{{ m.quote }}</blockquote>
                </template>
              </div>

              <ul v-if="m.attachments?.length" class="ds-et__files" aria-label="Attachments">
                <li v-for="f in m.attachments" :key="f.name">
                  <a class="ds-et__file" href="javascript:;" :aria-label="`Download ${f.name}, ${f.size}`">
                    <DsIcon name="lucide-file-text" size="md" tone="muted" />
                    <span class="ds-et__file-name">{{ f.name }}</span>
                    <span class="ds-et__file-size">{{ f.size }}</span>
                  </a>
                </li>
              </ul>

              <form v-if="composer?.id === m.id" class="ds-et__composer" @submit.prevent="send(m)">
                <div class="ds-et__composer-head">
                  <DsIcon :name="composer.mode === 'reply' ? 'lucide-reply' : 'lucide-forward'" size="xs" tone="muted" />
                  <span v-if="composer.mode === 'reply'" class="ds-et__composer-to">Reply to <b>{{ replyTo(m).join(', ') }}</b></span>
                  <span v-else>Forward “{{ m.subject || threadSubject || m.text.slice(0, 40) + '…' }}”</span>
                </div>
                <DsTextField v-if="composer.mode === 'forward'" v-model="composer.to" type="email" size="sm" placeholder="To: name@company.com" :input-attrs="{ 'aria-label': 'Forward to' }" />
                <label class="ds-sr-only" :for="`ds-et-${m.id}`">{{ composer.mode === 'reply' ? 'Reply' : 'Message' }}</label>
                <DsTextField :id="`ds-et-${m.id}`" v-model="composer.text" type="textarea" :rows="3" placeholder="Write your reply…" />
                <div class="ds-et__composer-actions">
                  <DsButton variant="tertiary" size="sm" @click="composer = null">Cancel</DsButton>
                  <DsButton variant="primary" size="sm" type="submit" :disabled="!composer.text.trim() || (composer.mode === 'forward' && !composer.to.trim())">
                    {{ composer.mode === 'reply' ? 'Send reply' : 'Forward' }}
                  </DsButton>
                </div>
              </form>
            </div>

            <div v-if="m.kind === 'email'" class="ds-et__actions">
              <DsTooltip content="Reply" placement="bottom">
                <DsButton variant="tertiary" size="sm" icon-only :aria-label="`Reply to ${m.author.name}`" @click="start(m, 'reply')"><DsIcon name="lucide-reply" size="sm" /></DsButton>
              </DsTooltip>
              <DsTooltip content="Forward" placement="bottom">
                <DsButton variant="tertiary" size="sm" icon-only :aria-label="`Forward email from ${m.author.name}`" @click="start(m, 'forward')"><DsIcon name="lucide-forward" size="sm" /></DsButton>
              </DsTooltip>
            </div>
          </article>
        </li>
      </template>
    </ol>
  </section>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import DsAvatar from './DsAvatar.vue'
import DsAvatarGroup from './DsAvatarGroup.vue'
import DsBadge from './DsBadge.vue'
import DsIcon from './DsIcon.vue'
import DsButton from './DsButton.vue'
import DsTooltip from './DsTooltip.vue'
import DsTextField from './DsTextField.vue'

defineOptions({ name: 'DsEmailThread' })
const props = defineProps({
  items: { type: Array, default: () => [] },
  fold: { type: Boolean, default: true },
  keep: { type: Number, default: 3 },
  /** the signed-in technician; author of replies sent from the composer */
  me: { type: Object, default: () => ({ name: 'Arnav Desai', email: 'arnav.desai@motadata.com', tone: 'amber' }) },
})
const emit = defineEmits(['send'])

const list = ref([...props.items])
watch(() => props.items, (v) => (list.value = [...v]))
const open = ref(false)
const quotes = reactive({})
const composer = ref(null)

const byId = computed(() => Object.fromEntries(list.value.map((m) => [m.id, m])))
// The fold point comes from the loaded thread only: replies sent here are added below and never push
// the email being answered (or anything else on screen) behind the pill.
const foldAt = computed(() => (props.fold && props.items.length > props.keep ? props.items.length - props.keep : 0))
const hidden = computed(() => list.value.slice(0, foldAt.value))
const cut = computed(() => (open.value ? 0 : foldAt.value))
const shown = computed(() => list.value.slice(cut.value))
const hiddenPeople = computed(() => [...new Map(hidden.value.map((m) => [m.author.name, { name: m.author.name, src: m.author.src }])).values()])

const recipients = (m) => `${m.forwarded ? 'Forwarded to' : 'Replied to'} ${m.to.join(', ')}${m.cc?.length ? `, Cc: ${m.cc.join(', ')}` : ''}`
// Reply goes to the sender; replying to your own sent email goes to its recipients again (as mail apps do).
const replyTo = (m) => (m.author.email === props.me.email ? m.to || [] : [m.author.email])
const threadSubject = computed(() => list.value.find((x) => x.subject)?.subject)
const start = (m, mode) => (composer.value = { id: m.id, mode, text: '', to: '' })
const send = (m) => {
  const c = composer.value
  const item = {
    id: `local-${Date.now()}`,
    kind: 'email',
    author: props.me,
    day: 'Today',
    time: 'just now',
    to: c.mode === 'reply' ? replyTo(m) : [c.to.trim()],
    forwarded: c.mode === 'forward',
    subject: c.mode === 'forward' ? `Fwd: ${m.subject || threadSubject.value || 'Ticket conversation'}` : undefined,
    text: c.text.trim(),
    inReplyTo: c.mode === 'reply' ? m.id : undefined,
  }
  list.value = [...list.value, item]
  emit('send', item)
  composer.value = null
}
</script>

<style>
.ds-et { --ds-et-border: var(--detail-border, #dfe5ed); --ds-et-muted: var(--detail-text-muted, #7b8fa5); color: var(--page-text-color); font-size: 14px; }
.ds-et__list { list-style: none; margin: 0; padding: 0; }

/* rules: the date dividers and the activity pill sit on one hairline that fades out (solid colours only) */
.ds-et__rule { display: flex; align-items: center; gap: 16px; margin: 8px 0 16px; }
.ds-et__rule::before, .ds-et__rule::after { content: ''; flex: 1; height: 1px; }
.ds-et__rule::before { background: linear-gradient(90deg, var(--page-background-color), var(--ds-et-border)); }
.ds-et__rule::after { background: linear-gradient(90deg, var(--ds-et-border), var(--page-background-color)); }
.ds-et__day span { font-size: 13px; color: var(--ds-et-muted); }
.ds-et__pill {
  display: inline-flex; align-items: center; gap: 8px; height: 32px; padding: 0 12px; cursor: pointer;
  border: 1px solid var(--ds-et-border); border-radius: 4px; background: var(--page-background-color);
  font: inherit; font-size: 13px; color: var(--page-text-color);
}
.ds-et__pill:hover { background: var(--detail-surface, #f9fafb); }
.ds-et__pill:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }

.ds-et__item { margin-bottom: 24px; }
.ds-et__item > article { position: relative; display: flex; gap: 12px; }
.ds-et__body { flex: 1; min-width: 0; }
.ds-et__head { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-height: 24px; }
.ds-et__author { font-weight: 600; }
.ds-et__time { font-size: 12px; color: var(--ds-et-muted); }
.ds-et__to-tip { display: flex; max-width: 100%; }
.ds-et__to { margin-top: 2px; padding-inline-end: 72px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-size: 12px; line-height: 18px; color: var(--ds-et-muted); }
.ds-et__to:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; border-radius: 2px; }
.ds-et__subject { margin-top: 4px; font-weight: 600; }

/* which email this reply answers */
.ds-et__ref { display: flex; align-items: center; gap: 6px; margin-top: 6px; padding: 4px 8px; max-width: 100%; border-inline-start: 2px solid var(--ds-et-border); font-size: 12px; line-height: 18px; color: var(--ds-et-muted); }
.ds-et__ref-who { flex: none; font-weight: 500; }
.ds-et__ref-text { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
[dir='rtl'] .ds-et__ref .ds-icon { transform: scaleX(-1); }

.ds-et__bubble { margin-top: 8px; padding: 12px 16px; border-radius: 8px; background: var(--detail-surface, #f9fafb); line-height: 22px; }
.ds-et__bubble p { margin: 0; }
.ds-et__item--note .ds-et__bubble { background: var(--secondary-orange-lighter, #fff4f0); border-inline-start: 2px solid var(--secondary-orange); }
.ds-et__trail {
  display: inline-flex; align-items: center; justify-content: center; margin-top: 8px; width: 28px; height: 16px; padding: 0; cursor: pointer;
  border: 0; border-radius: 4px; background: var(--neutral-lighter); color: var(--page-text-color);
}
.ds-et__trail:hover { background: var(--border-color-hover, #c3cddf); }
.ds-et__trail:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
.ds-et__quote { margin: 8px 0 0; padding-inline-start: 12px; border-inline-start: 2px solid var(--ds-et-border); color: var(--ds-et-muted); white-space: pre-line; }

.ds-et__files { list-style: none; display: flex; flex-wrap: wrap; gap: 8px; margin: 12px 0 0; padding: 0; }
.ds-et__file {
  display: grid; grid-template-columns: auto 1fr; grid-template-rows: auto auto; column-gap: 10px; align-items: center;
  width: 240px; padding: 8px 12px; border: 1px solid var(--ds-et-border); border-radius: 6px;
  background: var(--page-background-color); color: var(--page-text-color); text-decoration: none;
}
.ds-et__file .ds-icon { grid-row: 1 / 3; }
.ds-et__file-name { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-size: 13px; font-weight: 500; }
.ds-et__file-size { font-size: 12px; color: var(--ds-et-muted); }
.ds-et__file:hover { border-color: var(--border-color-hover, #c3cddf); background: var(--detail-surface, #f9fafb); }
.ds-et__file:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }

/* hover / keyboard actions: hidden with visibility (no opacity), shown while the email is hovered or focused */
.ds-et__actions { position: absolute; top: -4px; inset-inline-end: 0; display: flex; gap: 2px; padding: 2px; border-radius: 6px; background: var(--page-background-color); visibility: hidden; }
.ds-et__item > article:hover .ds-et__actions, .ds-et__item > article:focus-within .ds-et__actions { visibility: visible; }

.ds-et__composer { display: flex; flex-direction: column; gap: 8px; margin-top: 12px; padding: 12px; border: 1px solid var(--ds-et-border); border-radius: 8px; }
.ds-et__composer-head { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--ds-et-muted); }
.ds-et__composer-to { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.ds-et__composer-head b { color: var(--page-text-color); font-weight: 500; }
.ds-et__composer-actions { display: flex; justify-content: flex-end; gap: 8px; }
.ds-sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
</style>
