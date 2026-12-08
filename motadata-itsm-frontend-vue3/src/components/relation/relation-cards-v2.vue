<template>
  <!-- card-list, not card: these are stacked full-width cards, and `card` lays
       its placeholders out as a 3-column grid that matches nothing here. -->
  <FlotoContentLoader :loading="loading" skeleton="card-list">
    <div v-if="cards.length">
      <DetailCard
        v-for="card in cards"
        :key="card.key"
        hover-actions
        class="rel-card"
        :class="{ 'is-navigable': card.href }"
        @click="openCard(card)"
      >
        <template #header>
          <!-- Real anchor, not just the card's click handler: keeps ctrl/middle
               click and "open in new tab" working on the title. -->
          <component
            :is="card.href ? 'a' : 'span'"
            v-bind="
              card.href ? { href: card.href, target: '_blank', rel: 'noopener noreferrer' } : {}
            "
            class="flex items-center gap-2 min-w-0 flex-1"
            @click.stop
          >
            <span v-if="card.id" class="resource-name-pill rel-id">{{ card.id }}</span>
            <span class="rel-title" :title="card.title">{{ card.title }}</span>
          </component>
        </template>
        <template v-if="!disabled" #header-actions>
          <span @click.stop>
            <FlotoDeleteBtn
              only-icon
              size="lg"
              :border="false"
              :message="t('confirm_remove_item', { item: tc('relation') })"
              @confirm="emit('remove', card.item)"
            />
          </span>
        </template>
        <template #meta>
          <!-- Per-module fields, as the old relation tables' columns; a field
               with no value shows --- so every card of a type keeps one shape. -->
          <span v-for="m in card.meta" :key="m.key" class="rel-meta">
            <span class="rel-meta-label">{{ m.label }}:</span>
            <!-- Interactive values keep their clicks off the card. -->
            <span v-if="m.userId" @click.stop>
              <FlotoUserDrawer show-avatar :size="18" :user-id="m.userId" :disabled="true" />
            </span>
            <span v-else-if="m.component" @click.stop>
              <component :is="m.component" class="rel-meta-value" v-bind="m.props" />
            </span>
            <template v-else>
              <FlotoDot v-if="m.color" :bg="m.color" />
              <!-- nosemgrep: semgrep.no-value-in-template -->
              <span class="rel-meta-value" :class="{ 'is-empty': m.value === NO_VALUE }">
                {{ m.value }}
              </span>
            </template>
          </span>
        </template>
      </DetailCard>
    </div>
    <DetailEmptyState
      v-else
      icon="lucide-link"
      :title="t('no_relations_yet')"
      :subtitle="t('no_relations_yet_subtitle', { module: tc(moduleName) })"
    />
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'
import { useStatusComputed } from '@/state/status/helpers'
import { usePriorityComputed } from '@/state/priority/helpers'
import constants from '@/constants'
import datetime from '@/filters/datetime'
import { KnowledgeStatusOptions } from '@/utils/status'
import projectStatusOptions from '@modules/project/helpers/status'
import DetailCard from '@/components/detail-card/detail-card.vue'
import DetailEmptyState from '@/components/detail-empty-state/detail-empty-state.vue'
import ContractTypePicker from '@/components/data-picker/contract-type-picker.vue'
import VendorPicker from '@/components/data-picker/vendor-picker.vue'

defineOptions({ name: 'RelationCardsV2' })

const props = defineProps({
  fetchFn: { type: Function, required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['remove'])

const NO_VALUE = '---'

const { t, tc } = useI18n()
const router = useRouter()
const { getModuleRoute } = useModulesStore()
const {
  requestStatus,
  problemStatus,
  changeStatus,
  releaseStatus,
  assetStatus,
  cmdbStatus,
  purchaseStatus,
} = useStatusComputed()
const { priorities } = usePriorityComputed()

const items = ref([])
// Starts true: the fetch is kicked off in onMounted, so a `false` seed renders
// the empty state for one frame before the skeleton ever appears.
const loading = ref(true)

const TICKET_MODULES = [constants.REQUEST, constants.PROBLEM, constants.CHANGE, constants.RELEASE]
const isTicketModule = computed(() => TICKET_MODULES.includes(props.moduleName))
const isCmdb = computed(() => props.moduleName === constants.CMDB)

// Every list transform carries the display id in `name` (SR-37, CNT-4, AST-1)
// and the title in `subject` / `displayName`; CIs use their own ci* pair.
const cardId = (item) => (isCmdb.value && item.ciName) || item.name || ''

const cardTitle = (item) =>
  (isCmdb.value && item.ciDisplayName) || item.subject || item.displayName || item.title || '—'

// The status getters project to { key, text, color } (not { id, name }), so the
// lookup has to accept both shapes or it never matches.
const statusListForModule = computed(() => {
  const byModule = {
    [constants.REQUEST]: requestStatus,
    [constants.PROBLEM]: problemStatus,
    [constants.CHANGE]: changeStatus,
    [constants.RELEASE]: releaseStatus,
    [constants.ASSET]: assetStatus,
    [constants.CMDB]: cmdbStatus,
    [constants.PURCHASE]: purchaseStatus,
  }
  return byModule[props.moduleName]?.value || []
})

const findOption = (list, id) =>
  id === undefined || id === null ? undefined : (list || []).find((o) => (o.key ?? o.id) === id)

const field = (key, label, value, color) => ({
  key,
  label,
  value: value === undefined || value === null || value === '' ? NO_VALUE : value,
  color: value ? color : undefined,
})

const optionField = (key, label, list, id) => {
  const option = findOption(list, id)
  return field(key, label, option?.text ?? option?.name, option?.color)
}

const userField = (key, label, userId) =>
  userId ? { key, label, userId } : field(key, label, t('unassigned'))

const pickerField = (key, label, component, modelValue, extra = {}) =>
  modelValue === undefined || modelValue === null
    ? field(key, label)
    : {
        key,
        label,
        component,
        props: { modelValue, disabled: true, placeholder: NO_VALUE, ...extra },
      }

const dateField = (key, label, value, withTime = false) =>
  field(key, label, value ? datetime(value, undefined, withTime) : undefined)

const statusField = (item) => {
  const entry = findOption(
    statusListForModule.value,
    isCmdb.value ? item.ciStatusId : item.statusId
  )
  return field(
    'status',
    t('status'),
    item.statusName ||
      (typeof item.status === 'string' ? item.status : undefined) ||
      entry?.text ||
      entry?.name,
    item.statusColor || entry?.color
  )
}

const priorityField = (item) =>
  optionField('priority', t('priority'), priorities.value, item.priorityId)

const CONTRACT_STATUS_KEYS = ['not_started', 'active', 'expired', 'cancelled']
const knowledgeStatuses = KnowledgeStatusOptions()
const projectStatuses = projectStatusOptions()

// Mirrors the columns each module's old relation table showed.
const metaItems = (item) => {
  const m = props.moduleName
  if (isTicketModule.value) {
    return [
      userField('assignee', t('assignee'), item.technicianId),
      statusField(item),
      priorityField(item),
    ]
  }
  if (m === constants.CONTRACT) {
    return [
      field('number', t('contract_number'), item.contractNumber),
      pickerField('type', t('contract_type'), ContractTypePicker, item.contractTypeId),
      field(
        'status',
        t('status'),
        CONTRACT_STATUS_KEYS.includes(item.contractStatus) ? tc(item.contractStatus) : undefined
      ),
      dateField('start', t('contract_start_date'), item.activationStartTime),
      dateField('end', t('contract_end_date'), item.activationEndTime),
      pickerField('vendor', tc('vendor'), VendorPicker, item.vendorId, { textOnly: true }),
    ]
  }
  if (m === constants.PURCHASE) {
    return [
      field('order', t('order_number'), item.orderNumber),
      statusField(item),
      pickerField('vendor', tc('vendor'), VendorPicker, item.vendorId, { textOnly: true }),
      dateField('required_by', tc('required_by'), item.requiredByTime),
    ]
  }
  if (m === constants.PROJECT) {
    return [
      optionField('status', t('project_status'), projectStatuses, item.projectStatus),
      priorityField(item),
      pickerField('type', tc('project_type'), 'FlotoProjectTypePicker', item.projectTypeId),
      dateField('start', tc('start_date'), item.startDate, true),
      dateField('end', tc('end_date'), item.endDate, true),
    ]
  }
  if (m === constants.KNOWLEDGE) {
    return [
      userField('author', t('author'), item.owner),
      optionField('status', t('status'), knowledgeStatuses, item.status),
    ]
  }
  if (m === constants.ASSET || isCmdb.value) {
    return [
      isCmdb.value
        ? pickerField('type', tc('ci_type'), 'FlotoCITypePicker', item.ciTypeId)
        : pickerField('type', tc('asset_type'), 'FlotoAssetTypePicker', item.assetTypeId),
      statusField(item),
    ]
  }
  return [statusField(item)]
}

// Detail route of the related record. Mirrors what the V1 selection lists put
// behind ResourceListTitle — without it the cards render as dead text.
const cardRoute = (item) => {
  const m = props.moduleName
  if (isTicketModule.value) {
    return getModuleRoute('ticket', 'view', { params: { id: item.id, ticketType: m } })
  }
  if (m === constants.ASSET || m === constants.CMDB) {
    // Asset relations can carry a compound `id:model` id, same as asset-list.
    const [id, model] = String(item.id).split(':')
    return m === constants.CMDB
      ? getModuleRoute('cmdb', 'view', { params: { id, ciType: constants.CMDB } })
      : getModuleRoute('asset', 'view', { params: { id, assetType: model || item.model || m } })
  }
  if (m === constants.KNOWLEDGE) {
    return getModuleRoute(constants.KNOWLEDGE, 'read', { params: { id: item.id } })
  }
  if ([constants.CONTRACT, constants.PURCHASE, constants.PROJECT].includes(m)) {
    return getModuleRoute(m, 'view', { params: { id: item.id } })
  }
  return undefined
}

// resolve() throws on a route the running app doesn't register (module not
// licensed / not installed) — an unlinkable card is better than a dead tab.
const cardHref = (item) => {
  const route = cardRoute(item)
  if (!route || !route.name) return ''
  try {
    return router.resolve(route).href
  } catch {
    return ''
  }
}

const cards = computed(() =>
  items.value.map((item) => ({
    key: item.relationId || item.id,
    item,
    id: cardId(item),
    title: cardTitle(item),
    href: cardHref(item),
    meta: metaItems(item),
  }))
)

const openCard = (card) => {
  if (card.href) window.open(card.href, '_blank', 'noopener')
}

const load = () => {
  loading.value = true
  return Promise.resolve(props.fetchFn(null, [], 100, 0))
    .then((data) => {
      items.value = (data && data.items) || []
    })
    .catch(() => {})
    .finally(() => {
      loading.value = false
    })
}

defineExpose({ refresh: load })

onMounted(load)
</script>

<style scoped>
/* Measured off the reference: card pad 12px (not the 12/14 a task row uses),
   id and title both 14px/21 w600 on one line 8px apart, meta row 12px/18 w500
   labels with 13px/19.5 w500 values. */
/* Reference inset is a uniform 12px; DetailCard's flat default is 12px 14px
   (a task row needs the extra horizontal room). Carries the same class count
   plus the :not() so it outranks that default rather than relying on which
   component's stylesheet happens to load last. */
.rel-card.detail-card.is-bordered.is-padded:not(.detail-card--collapsible) {
  padding: 12px;
}

.rel-card :deep(.detail-card__head) {
  align-items: center;
}

.rel-card.is-navigable {
  cursor: pointer;
}

/* Hover reads as a fill, not an accented border — the border stays flat so a
   hovered card doesn't shift against the ones around it. */
.rel-card.detail-card:hover {
  background: var(--detail-surface);
}

/* The title is a real <a>; it must not pick up the global link colour — it is
   still the card title. */
.rel-card a:hover .rel-title {
  color: var(--primary);
}

.rel-id {
  flex-shrink: 0;
  margin-right: 0;
}

.rel-title {
  overflow: hidden;
  color: var(--detail-text);
  font-size: var(--text-base);
  font-weight: 600;
  line-height: 21px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rel-meta {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.rel-meta-label {
  color: var(--detail-text-muted);
  font-size: var(--text-sm);
  font-weight: 500;
  line-height: 18px;
}

.rel-meta-value {
  color: var(--detail-text);
  font-size: var(--text-body);
  font-weight: 500;
  line-height: 19.5px;
}

.rel-meta-value.is-empty {
  color: var(--neutral-regular);
  font-weight: 400;
}

/* The user drawer renders as a link by default; here it is the assignee value,
   so it matches the other meta values. */
.rel-meta :deep(a),
.rel-meta :deep(.user-name) {
  color: var(--detail-text);
  font-size: var(--text-body);
  font-weight: 500;
  line-height: 19.5px;
}
</style>
