<template>
  <div class="expr-fn-panel">
    <!-- LEFT: search + tabs + categorised list -->
    <div class="expr-fn-left">
      <div class="expr-fn-search">
        <MIcon name="search" size="md" class="expr-fn-search__icon" />
        <input
          v-model="search"
          class="expr-fn-search__input"
          :placeholder="__t('search_functions_or_operators')"
          spellcheck="false"
        />
      </div>

      <div class="expr-fn-tabs">
        <MButton
          v-for="tab in TABS"
          :key="tab.key"
          variant="transparent"
          :class="['expr-fn-tab', { 'is-active': activeTab === tab.key }]"
          @click="activeTab = tab.key"
        >
          {{ __t(tab.label) }}
        </MButton>
      </div>

      <div class="expr-fn-list">
        <MCollapse
          v-if="groups.length"
          class="expr-fn-collapse"
          :active-key="activeKeys"
          :accordion="false"
          :bordered="false"
          expand-icon-position="end"
          @change="onCollapseChange"
        >
          <MCollapsePanel v-for="group in groups" :key="catKey(group)" :header="group.label">
            <MButton
              v-for="item in group.items"
              :key="group.kind + item.key"
              variant="transparent"
              :class="['expr-fn-item', { 'is-active': selected && selected.key === item.key }]"
              @mouseenter="preview(item, group.kind)"
              @click="insert(item, group.kind)"
            >
              {{ item.displayName }}
            </MButton>
          </MCollapsePanel>
        </MCollapse>

        <FlotoNoData v-else size="small" />
      </div>
    </div>

    <!-- RIGHT: detail of the hovered/selected item -->
    <div class="expr-fn-detail">
      <template v-if="selected">
        <div class="expr-fn-detail__head">
          <span class="expr-fn-detail__name">{{ selected.name }}</span>
          <MButton
            variant="default"
            class="border !border-[var(--page-text-color)] border-solid !px-2"
            @click="insert(selected, selectedKind)"
            size="small"
          >
            {{ t('insert') }}
          </MButton>
        </div>

        <p v-if="selected.description" class="expr-fn-detail__desc">{{ selected.description }}</p>

        <div class="expr-fn-detail__label">{{ __t('syntax') }}</div>
        <div class="expr-fn-detail__syntax">{{ syntaxOf(selected) }}</div>

        <template v-if="outputTypeOf(selected)">
          <div class="expr-fn-detail__label">{{ t('output_type') }}</div>
          <div class="expr-fn-detail__syntax">{{ outputTypeOf(selected) }}</div>
        </template>

        <template v-if="paramsOf(selected).length">
          <div class="expr-fn-detail__label">{{ __t('parameters') }}</div>
          <div class="expr-fn-detail__params">
            <div class="expr-fn-detail__prow expr-fn-detail__prow--head">
              <span>{{ t('name') }}</span>
              <span>{{ t('type') }}</span>
              <span>{{ t('description') }}</span>
            </div>
            <div v-for="(p, i) in paramsOf(selected)" :key="i" class="expr-fn-detail__prow">
              <span class="expr-fn-detail__pname">{{ p.name || p.key || `arg${i + 1}` }}</span>
              <span
                ><span class="expr-fn-detail__ptype">{{ p.type || p.dataType || '—' }}</span></span
              >
              <span class="expr-fn-detail__pdesc">{{ p.description || '' }}</span>
            </div>
          </div>
        </template>

        <template v-if="examplesOf(selected).length">
          <div class="expr-fn-detail__label">{{ t('example') }}</div>

          <div
            v-for="(ex, i) in examplesOf(selected)"
            :key="i"
            class="expr-fn-detail__syntax expr-fn-detail__example"
          >
            <span>{{ ex.method }}</span>
            <template v-if="ex.result">
              <span class="expr-fn-detail__ex-arrow">→</span>
              <span>{{ ex.result }}</span>
            </template>
          </div>
        </template>
      </template>

      <div v-else class="expr-fn-detail__placeholder">
        {{ __t('hover_an_item_on_the_left_to_preview') }}
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, inject, ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'FunctionsAndOperatorsPanel' })

const { t, __t } = useI18n()
const expressionContext = inject('expressionContext')

const TABS = [
  { key: 'all', label: 'all' },
  { key: 'functions', label: 'functions' },
  { key: 'operators', label: 'operators' },
]

const activeTab = ref('all')
const search = ref('')
const selected = ref(null)
const selectedKind = ref('function')

// Categories the user has collapsed. A category is open unless it's in this set —
// so everything starts expanded, matching the previous flat list. We track the
// COLLAPSED set (not open) so newly-appearing groups default to open.
const collapsedCats = ref(new Set())
const catKey = (group) => group.kind + group.label
// Each search edit re-opens every category so matches show, while headers stay clickable.
watch(search, () => (collapsedCats.value = new Set()))
// MCollapse is controlled by the OPEN keys; derive them from the collapsed set.
const activeKeys = computed(() =>
  groups.value.map(catKey).filter((key) => !collapsedCats.value.has(key))
)
function onCollapseChange(keys) {
  const open = new Set(Array.isArray(keys) ? keys : [keys])
  const next = new Set()
  groups.value.forEach((g) => {
    if (!open.has(catKey(g))) next.add(catKey(g))
  })
  collapsedCats.value = next
}

const functionsAndOperators = computed(() => expressionContext.functionsAndOperators || [])

const groups = computed(() => {
  const q = search.value.trim().toLowerCase()
  const want =
    activeTab.value === 'all'
      ? ['function', 'operator']
      : activeTab.value === 'functions'
        ? ['function']
        : ['operator']

  const matches = (item) =>
    !q ||
    (item.displayName || '').toLowerCase().includes(q) ||
    (item.name || '').toLowerCase().includes(q) ||
    (item.description || '').toLowerCase().includes(q)

  const out = []
  functionsAndOperators.value.forEach((section) => {
    if (!want.includes(section.key)) return
    const kind = section.key === 'function' ? 'function' : 'operator'
    ;(section.tabs || []).forEach((cat) => {
      const items = (cat.tabs || []).filter(matches)
      if (items.length) out.push({ label: cat.label, kind, items })
    })
  })
  return out
})

// Default the detail pane to the first item whenever the list changes.
watch(
  groups,
  (g) => {
    if (!selected.value && g.length && g[0].items.length) {
      selected.value = g[0].items[0]
      selectedKind.value = g[0].kind
    } else if (
      selected.value &&
      !g.some((gr) => gr.items.some((it) => it.key === selected.value.key))
    ) {
      selected.value = g.length ? g[0].items[0] : null
      selectedKind.value = g.length ? g[0].kind : 'function'
    }
  },
  { immediate: true }
)

function preview(item, kind) {
  selected.value = item
  selectedKind.value = kind
}

function paramsOf(item) {
  return item?.parameters || []
}

function syntaxOf(item) {
  const params = paramsOf(item)
    .map((p, i) => p.name || p.key || p.type || `arg${i + 1}`)
    .join(', ')
  return `${item.name}(${params})`
}

// Human-readable output type ("Text (Date)"), falling back to the machine returnType.
function outputTypeOf(item) {
  return item?.returns || item?.returnType || ''
}

// Normalise every example to { method, result }. The API sends an array of
// { method, return } objects (return = the sample output); the generated fallback sends a
// plain method string (no result). Also handles alternate result keys and a single
// "method -> result" string, so the result shows whatever shape the data arrives in.
function examplesOf(item) {
  const raw = item?.examples
  const list = Array.isArray(raw) ? raw : typeof raw === 'string' && raw.trim() ? [raw] : []
  return list
    .map((ex) => {
      if (typeof ex === 'string') {
        const parts = ex.split(/\s*(?:->|→|=>)\s*/)
        return parts.length > 1
          ? { method: parts[0], result: parts.slice(1).join(' → ') }
          : { method: ex }
      }
      return {
        method: ex.method || ex.call || ex.expression,
        result: ex.return ?? ex.result ?? ex.output ?? ex.value,
      }
    })
    .filter((e) => e.method)
}

function insert(item, kind) {
  expressionContext.insertFunction(item, kind)
}
</script>

<style lang="less" scoped src="./FunctionsAndOperatorsPanel.less"></style>
