<template>
  <MPopover
    v-model:open="open"
    trigger="click"
    placement="bottomLeft"
    overlay-class-name="relationship-filter-overlay"
    :get-popup-container="getPopupContainer"
  >
    <template #trigger>
      <!-- justify-start: the toolbar can shrink this button below its content,
           and centred overflow spills the funnel icon outside the border. -->
      <MButton
        size="small"
        variant="neutral-lighter"
        :shadow="false"
        class="relationship-filter__trigger shrink-0 !px-2.5 !gap-1.5 !inline-flex !items-center !justify-start !h-8 !leading-none !rounded !text-[length:var(--text-body)] !font-medium [&_svg]:!w-[14px] [&_svg]:!h-[14px] [&>.anticon]:!mx-0 [&>span]:!mx-0"
      >
        <MIcon name="filter" size="sm" class="shrink-0 text-[color:var(--detail-text-secondary)]" />
        <span class="whitespace-nowrap max-w-[200px] truncate">{{ triggerLabel }}</span>
        <MIcon
          name="chevron-down"
          size="sm"
          class="shrink-0 text-[color:var(--detail-text-muted)]"
        />
      </MButton>
    </template>

    <template #content>
      <div class="w-[280px]">
        <MTab
          v-model:activeKey="activeTab"
          size="small"
          class="relationship-filter__tabs border-b border-[color:var(--border-color)]"
        >
          <MTabPane v-for="tab in TABS" :key="tab.id">
            <template #tab>
              <span>{{ t(tab.labelKey) }}</span>
            </template>
          </MTabPane>
        </MTab>

        <div
          v-if="chips.length"
          class="flex flex-wrap gap-1.5 pt-3 px-4 pb-2.5 border-b border-[color:var(--border-color)]"
        >
          <span
            v-for="chip in chips"
            :key="`${chip.kind}:${chip.id}`"
            class="relationship-filter__chip inline-flex items-center gap-1 py-0.5 pl-2 pr-1 rounded border border-[color:var(--border-color)] bg-[var(--detail-surface)] text-[length:var(--text-caption)] text-[color:var(--page-text-color)]"
          >
            {{ chip.label }}
            <MIcon
              name="times"
              size="xs"
              class="text-[color:var(--neutral-regular)] cursor-pointer"
              @click="removeChip(chip)"
            />
          </span>
        </div>

        <div class="max-h-[320px] overflow-y-auto py-1">
          <MButton
            variant="transparent"
            :shadow="false"
            class="relationship-filter__opt"
            @click="clearActiveTab"
          >
            <!-- pointer-events-none: visual only — the row MButton owns the click. -->
            <MCheckbox :checked="!tabHasSelection" class="pointer-events-none" />
            <span class="flex-1">{{ t('all') }}</span>
          </MButton>

          <template v-if="activeTab === 'node'">
            <MButton
              v-for="nt in nodeTypes"
              :key="nt.id"
              variant="transparent"
              :shadow="false"
              class="relationship-filter__opt"
              @click="toggleModel(nt.id)"
            >
              <MCheckbox :checked="draftModels.includes(nt.id)" class="pointer-events-none" />
              <span class="flex-1">{{ t(nt.labelKey) }}</span>
            </MButton>
            <MButton
              variant="transparent"
              :shadow="false"
              class="relationship-filter__opt"
              @click="draftIssues = !draftIssues"
            >
              <MCheckbox :checked="draftIssues" class="pointer-events-none" />
              <span class="flex-1">{{ t('active_issues') }}</span>
            </MButton>
          </template>

          <template v-else>
            <MButton
              v-for="rel in relationTypes"
              :key="rel"
              variant="transparent"
              :shadow="false"
              class="relationship-filter__opt"
              @click="toggleRelation(rel)"
            >
              <MCheckbox :checked="draftRelations.includes(rel)" class="pointer-events-none" />
              <span class="flex-1">{{ rel }}</span>
            </MButton>
            <FlotoNoData v-if="!relationTypes.length" size="small" />
          </template>
        </div>

        <div
          class="flex items-center justify-between py-2.5 px-4 border-t border-[color:var(--border-color)]"
        >
          <MButton
            variant="transparent"
            :shadow="false"
            class="!h-auto !p-0 !border-0 !font-medium !text-[length:var(--text-sm)] !text-[color:var(--primary)]"
            @click="clearAll"
          >
            {{ t('clear_all') }}
          </MButton>
          <MButton variant="primary" size="small" :shadow="false" @click="apply">
            {{ t('done') }}
          </MButton>
        </div>
      </div>
    </template>
  </MPopover>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'RelationshipFilter' })

const props = defineProps({
  // { models: string[], relations: string[], activeIssues: boolean }
  modelValue: { type: Object, required: true },
  nodeTypes: { type: Array, default: () => [] },
  relationTypes: { type: Array, default: () => [] },
  getPopupContainer: { type: Function, default: undefined },
})

const emit = defineEmits(['update:modelValue'])

const { t } = useI18n()

const TABS = [
  { id: 'node', labelKey: 'node_type' },
  { id: 'connection', labelKey: 'connection' },
]

const open = ref(false)
const activeTab = ref('node')

// Edits stay local until Done, so an abandoned popover changes nothing.
const draftModels = ref([])
const draftRelations = ref([])
const draftIssues = ref(false)

const syncDraft = () => {
  draftModels.value = [...(props.modelValue.models || [])]
  draftRelations.value = [...(props.modelValue.relations || [])]
  draftIssues.value = Boolean(props.modelValue.activeIssues)
}
watch(open, (isOpen) => isOpen && syncDraft(), { immediate: true })

const xor = (arr, id) => (arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id])
const toggleModel = (id) => (draftModels.value = xor(draftModels.value, id))
const toggleRelation = (id) => (draftRelations.value = xor(draftRelations.value, id))

const labelFor = (id) => {
  const nt = props.nodeTypes.find((n) => n.id === id)
  return nt ? t(nt.labelKey) : id
}

const chips = computed(() => [
  ...draftModels.value.map((id) => ({ kind: 'model', id, label: labelFor(id) })),
  ...(draftIssues.value ? [{ kind: 'issues', id: 'issues', label: t('active_issues') }] : []),
  ...draftRelations.value.map((id) => ({ kind: 'relation', id, label: id })),
])

const removeChip = (chip) => {
  if (chip.kind === 'issues') draftIssues.value = false
  else if (chip.kind === 'model') toggleModel(chip.id)
  else toggleRelation(chip.id)
}

const tabHasSelection = computed(() =>
  activeTab.value === 'node'
    ? draftModels.value.length > 0 || draftIssues.value
    : draftRelations.value.length > 0
)

const clearActiveTab = () => {
  if (activeTab.value === 'node') {
    draftModels.value = []
    draftIssues.value = false
  } else {
    draftRelations.value = []
  }
}

const clearAll = () => {
  draftModels.value = []
  draftRelations.value = []
  draftIssues.value = false
}

const apply = () => {
  emit('update:modelValue', {
    models: [...draftModels.value],
    relations: [...draftRelations.value],
    activeIssues: draftIssues.value,
  })
  open.value = false
}

// Trigger reads "Hardware Asset +4" — first selection plus a count.
const triggerLabel = computed(() => {
  const applied = [
    ...(props.modelValue.models || []).map(labelFor),
    ...((props.modelValue.activeIssues ? [t('active_issues')] : []) || []),
    ...(props.modelValue.relations || []),
  ]
  if (!applied.length) return t('all')
  return applied.length === 1 ? applied[0] : `${applied[0]} +${applied.length - 1}`
})
</script>

<style scoped>
/* Ant injects its tab CSS after Tailwind, so utilities on <MTab> lose. */
.relationship-filter__tabs :deep(.ant-tabs-nav) {
  margin: 0;
  padding: 0;
}

.relationship-filter__tabs :deep(.ant-tabs-nav-list) {
  width: 100%;
}

/* Two equal tabs across the full 280px, 13px medium, 2px underline. */
.relationship-filter__tabs :deep(.ant-tabs-tab) {
  flex: 1;
  justify-content: center;
  margin: 0;
  padding: 10px 0;
  font-size: var(--text-body);
  font-weight: 500;
}

.relationship-filter__tabs :deep(.ant-tabs-ink-bar) {
  height: 2px;
}

/* Shared by the four option rows; !important where it fights MButton's own rules. */
.relationship-filter__opt {
  display: flex !important;
  align-items: center;
  justify-content: flex-start !important;
  column-gap: 10px;
  width: 100%;
  height: 36px !important;
  padding: 8px 16px !important;
  border: 0 !important;
  border-radius: 0 !important;
  font-size: var(--text-body);
  text-align: left;
  color: var(--detail-text) !important;
}

.relationship-filter__opt:hover {
  background: var(--list-menu-hover);
}
</style>
