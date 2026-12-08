<template>
  <div ref="listRef" class="flex flex-col branch-list">
    <TransitionGroup name="placeholder">
      <div
        v-for="(branch, idx) in branches"
        :key="branch.branchId"
        :data-wf-item="branch.branchId"
        class="flex flex-col branch-item"
      >
        <BranchInput
          :key="branch.branchId"
          :model-value="branch"
          :index="idx"
          :collapsed="isCollapsed(branch)"
          :supported-qualification-data="supportedQualificationData"
          :available-asset-type="availableAssetType"
          :source-node-model="sourceNodeModel"
          :can-remove="branches.length > 1"
          @toggle-collapse="toggleCollapse(branch.branchId)"
          @update:model-value="handleChange(branch.branchId, $event)"
          @remove="handleRemoveBranch(branch.branchId)"
          @duplicate="handleDuplicateBranch(branch.branchId)"
        />
      </div>
    </TransitionGroup>
    <div class="flex">
      <MButton
        id="wf-add-btn"
        variant="default"
        class="floto-btn main-add-btn mb-1.5"
        @click="addNewBranch"
      >
        <MIcon name="plus" size="sm" aria-hidden="true" /> {{ t('add_branch') }}
      </MButton>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import cloneDeep from 'lodash/cloneDeep'
import { useI18n } from '@/composables/useI18n'
import { generateId } from '@utils/id'
import { clampWorkflowScroll, scrollToWorkflowItem } from '../helpers/scroll-to-item'
import BranchInput from './branch-input.vue'

defineOptions({ name: 'BranchList' })

const { t, __t } = useI18n()

const props = defineProps({
  modelValue: { type: Array, required: true },
  supportedQualificationData: { type: Array, default: () => [] },
  availableAssetType: { type: String, default: '' },
  sourceNodeModel: { type: String, default: '' },
})

const emit = defineEmits(['update:modelValue'])

// A branch is collapsed iff its id is in here — so "expanded" needs no bookkeeping and
// newly added / duplicated branches are open by default.
const collapsedBranches = reactive(new Set())
const listRef = ref(null)

const branches = computed({
  get() {
    return props.modelValue
  },
  set(val) {
    emit('update:modelValue', val)
  },
})

const isComplete = (b) =>
  !!b?.description &&
  (b.conditionType === 'expression' ? !!b.expression : !!b.condition?.groups?.length)

// Seeded once, when the node opens: every branch after the first starts collapsed, so a
// node with dozens of branches doesn't build dozens of qualification builders at once. An
// incomplete branch stays open — a collapsed body never registers its validation rules.
// Guarded on the list being populated, since the drawer can swap modelValue in after mount.
let seeded = false
function seedCollapsed(list) {
  // `< 2` also guards the one-shot against a placeholder single branch arriving first —
  // there is nothing to collapse below two, so don't spend the seed on it.
  if (seeded || (list || []).length < 2) return
  seeded = true
  list.forEach((b, i) => {
    if (i && isComplete(b)) collapsedBranches.add(b.branchId)
  })
}
seedCollapsed(props.modelValue)
watch(() => props.modelValue, seedCollapsed)

const isCollapsed = (branch) => collapsedBranches.has(branch.branchId)

function toggleCollapse(branchId) {
  if (!collapsedBranches.delete(branchId)) collapsedBranches.add(branchId)
}

function handleRemoveBranch(branchId) {
  branches.value = (branches.value || []).filter((b) => b.branchId !== branchId)
  collapsedBranches.delete(branchId)
  clampWorkflowScroll(listRef.value)
}

// Duplicate a branch: deep-clone its condition, give it a fresh branchId (else the two
// share a key and edits bleed across), a "(copy)" name, and insert it right after the
// original — expanded so the user can tweak it.
function handleDuplicateBranch(branchId) {
  const arr = branches.value || []
  const idx = arr.findIndex((b) => b.branchId === branchId)
  if (idx === -1) return
  const src = arr[idx]
  const copy = {
    ...cloneDeep(src),
    branchId: generateId(),
    description: `${t('copy_of_name', { name: src.description })}`,
  }
  branches.value = [...arr.slice(0, idx + 1), copy, ...arr.slice(idx + 1)]
  scrollToWorkflowItem(listRef.value, copy.branchId)
}

function handleChange(branchId, change) {
  const arr = branches.value || []
  const idx = arr.findIndex((b) => b.branchId === branchId)
  if (idx !== -1) {
    branches.value = [...arr.slice(0, idx), { ...arr[idx], ...change }, ...arr.slice(idx + 1)]
  }
}

function addNewBranch() {
  const newBranch = {
    branchId: generateId(),
    description: `${__t('branch_number', { number: (branches.value || []).length + 1 })}`,
    conditionType: 'qualification',
    condition: { groups: [], operators: [], qualType: 'batchQual' },
  }
  branches.value = [...(branches.value || []), newBranch]
}
</script>
