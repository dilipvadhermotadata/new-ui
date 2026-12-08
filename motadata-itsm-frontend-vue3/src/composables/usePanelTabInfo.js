import { watch, toValue } from 'vue'
import { useOpenPanels } from '@/composables/useOpenPanels'

// Patches and CVEs wait on an explicit decision; until one lands the hover card
// says so, in the same orange the meta bar uses for an outstanding approval.
export function approvalPendingNote(approvalStatus, t) {
  if (!approvalStatus || ['approved', 'declined'].includes(approvalStatus)) return undefined
  return { label: t('approval_pending_undecided'), color: 'var(--secondary-orange)' }
}

// Fields a record might carry its human title under, best first. Every panel
// module has its own record shape (a ticket has `subject`, a task has
// `subject`, an endpoint has `displayName`, a patch has `title`…), and none of
// them share a base component, so the shape is probed rather than declared.
// `description` is deliberately absent: on several modules it holds authored
// rich text, which would put raw HTML in the tab and the hover card.
const TITLE_FIELDS = ['subject', 'displayName', 'title', 'summary']

// Most modules put their display id on `name`, but not all — a purchase order
// leaves `name` empty and carries PO-2608-133 on `displayName`, which is why
// its tab sat on the shimmer even though it already called setPanelName.
const ID_FIELDS = ['name', 'displayName']

function firstNonEmpty(record, fields, exclude) {
  for (const f of fields) {
    const v = record[f]
    if (typeof v === 'string' && v.trim() && v.trim() !== exclude) return v.trim()
  }
  return null
}

// The id and the title are probed from the same record, and on some modules the
// same field serves both (a purchase order's displayName is its id, and its
// `subject` is an alias of that field) — so the title skips whatever the id
// already used rather than printing the id twice in one card.
function readLabels(record, mapped) {
  const name = mapped.name || firstNonEmpty(record, ID_FIELDS)
  const subject = 'subject' in mapped ? mapped.subject : firstNonEmpty(record, TITLE_FIELDS, name)
  return { name, subject }
}

/**
 * Keeps a split-view tab's label and hover card in sync with a module's record.
 *
 * Every module that can open in the panel needs this: without it the tab has no
 * name and sits on its loading shimmer forever, because the router guard opens
 * panels before any record has been fetched. Six of the ten registered panel
 * modules were in exactly that state.
 *
 * `map` is the module's one piece of local knowledge — it turns that module's
 * record into the chips the card shows. Modules with nothing extra to say can
 * omit it and still get a correctly labelled tab.
 *
 * @param {string|import('vue').Ref<string>} moduleName panel module key
 * @param {import('vue').Ref<object>|(() => object)} resource the module's record
 * @param {(record: object) => { name?: string, subject?: string|null,
 *   meta?: { entries: Array<{ key: string, label: string, prefix?: string,
 *                             color?: string, user?: boolean }>,
 *            note?: { label: string, color?: string } } | null }} [map]
 */
export function usePanelTabInfo(moduleName, resource, map) {
  const { setPanelName } = useOpenPanels()

  const publish = () => {
    const record = toValue(resource)
    if (!record || !record.id) return
    const mapped = (map ? map(record) : null) || {}
    // Without a display id there is nothing to label a tab with, so leave the
    // shimmer up rather than render an empty chip.
    const { name, subject } = readLabels(record, mapped)
    if (!name) return
    // Only pass meta when the module actually produced one — undefined means
    // "leave whatever is stored", so a module without chips can't wipe them.
    if (mapped.meta === undefined) {
      setPanelName(record.id, toValue(moduleName), name, subject)
      return
    }
    setPanelName(record.id, toValue(moduleName), name, subject, mapped.meta)
  }

  // Watched on a value digest rather than the record object: several modules
  // replace their record ref wholesale on every save, which would otherwise
  // republish (and re-splice the panel list) on changes the tab can't show.
  watch(
    () => {
      const record = toValue(resource)
      if (!record || !record.id) return ''
      const mapped = (map ? map(record) : null) || {}
      const { name, subject } = readLabels(record, mapped)
      return JSON.stringify([record.id, name, subject, mapped.meta ?? null])
    },
    publish,
    { immediate: true }
  )
}
