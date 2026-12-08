<template>
  <FlotoForm ref="formRef" class="flex flex-col flex-1 pb-4" @submit="handleSubmit">
    <MRow :gutter="0" class="mb-4 px-4">
      <MCol :lg="8" :sm="10" auto-size>
        <!-- Two columns, rail and module. The heading sits over the module only, so it starts at
             the card's left edge; the rail runs from the heading down, leaving no gap above it. -->
        <div class="module-access-layout" :class="{ 'has-rail': licensedModules.length }">
          <!-- Styled like the page header's title and subtitle, without its divider. -->
          <div class="module-access-header">
            <div class="min-w-0">
              <h5 class="mb-0">{{ t('module_access') }}</h5>
              <small class="module-access-summary block text-neutral-light">
                {{ moduleAccessSummary }}
              </small>
            </div>
            <!-- Task alone repeats, one entry per set of parent modules. Until it has one, its
                 card's own button adds the first. -->
            <MButton
              v-if="activeModule === constants.TASK && activeEntryCount && !isDisabled"
              id="add-task-entry-btn"
              class="!flex !items-center shrink-0"
              @click="addEntry(constants.TASK)"
            >
              <MIcon name="plus" class="mr-1" />
              {{ t('add_value', { value: t('task_module') }) }}
            </MButton>
          </div>

          <!-- Every licensed module, Task once for all its entries; a tick marks the configured ones.
               The wrapper stretches to the module's row so the rail can stay stuck in view. -->
          <div v-if="licensedModules.length" class="module-rail-col flex flex-col">
            <SectionRail
              class="module-rail"
              :items="licensedModules"
              :active="activeModule"
              :checked="coveredModules"
              @select="selectModule"
            />
          </div>

          <!-- Only the picked module shows. The other entries stay mounted, hidden, because Save
               reads every entry's conditions out of its own builders. -->
          <div class="module-access-list flex flex-col gap-3 min-w-0">
            <AccessScopeModuleEntry
              v-for="(entry, index) in formData.modules"
              v-show="entry.moduleName === activeModule"
              :key="entry.guid"
              :ref="(el) => (entryRefs[entry.guid] = el)"
              v-model="formData.modules[index]"
              :disabled="isDisabled"
              :module-options="licensedModules"
              :taken-task-modules="taskModulesTakenBy(entry)"
              @remove="removeEntry(entry.guid)"
            />

            <!-- Nothing set here, so the module stays closed: not "All", which would open it.
                 An empty state, everything centred: the module, the no-data line, how to add. -->
            <div
              v-if="activeOption && !activeEntryCount"
              class="module-not-configured flex flex-col items-center text-center px-6 py-10 border border-solid border-[var(--border-color)] rounded-lg"
            >
              <span
                class="flex items-center justify-center w-12 h-12 mb-3 rounded-full bg-[var(--primary-faded-bg)]"
              >
                <MIcon :name="activeOption.icon" size="xl" class="text-primary" />
              </span>
              <h6 class="mb-0">{{ activeOption.text }}</h6>
              <small class="block mt-1 text-neutral-light">{{ t('no_data_message') }}</small>
              <MButton
                v-if="!isDisabled"
                id="configure-module-btn"
                class="!flex !items-center mt-4"
                @click="addEntry(activeModule)"
              >
                <MIcon name="plus" class="mr-1" />
                {{ t('add_value', { value: t('view_access') }) }}
              </MButton>
            </div>
          </div>
        </div>
      </MCol>
    </MRow>

    <template #submit>
      <span />
    </template>
  </FlotoForm>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useNotifications } from '@/composables/useNotifications'
import { useLicenseComputed } from '@/state/license/helpers'
import { generateId } from '@/utils/id'
import constants from '@/constants'
import { getLicensedScopeModules } from '../helper/access-scope-available-modules'
import SectionRail from '@/components/section-rail.vue'
import AccessScopeModuleEntry from './access-scope-module-entry.vue'

defineOptions({ name: 'AccessScopeConfigurationForm' })

const props = defineProps({
  defaultValue: { type: Object, required: true },
})

// `invalid`: a submit that saved nothing, so a page submitting from another tab can show why.
const emit = defineEmits(['save', 'module-change', 'invalid'])

const { t } = useI18n()
const { errorNotification } = useNotifications()
const { availableModules } = useLicenseComputed()

const formRef = ref(null)
const entryRefs = {}
const newEntry = (moduleName) => ({
  guid: generateId(),
  moduleName,
  taskModules: [],
  viewAccessType: 'all',
  updateAccessType: null,
  viewAccessQualification: { groups: [], operators: [] },
  updateAccessQualification: { groups: [], operators: [] },
})

// A module nobody configures has no entry, so it is never sent and stays closed.
const formData = ref({
  ...props.defaultValue,
  modules: (props.defaultValue.modules || []).map((m) => ({ ...m, guid: generateId() })),
})

const isDisabled = computed(() => Boolean(formData.value.id) && !formData.value.canEdit)

const licensedModules = computed(() => getLicensedScopeModules(availableModules.value))

const coveredModules = computed(() => [
  ...new Set(formData.value.modules.map((m) => m.moduleName).filter(Boolean)),
])

const closedModules = computed(() =>
  licensedModules.value.filter((m) => !coveredModules.value.includes(m.value))
)

// The rail's pick. Until one is made, the first configured module, else the first module.
const selectedModule = ref(null)
const activeModule = computed(
  () =>
    selectedModule.value ||
    licensedModules.value.find((m) => coveredModules.value.includes(m.value))?.value ||
    licensedModules.value[0]?.value
)
const activeOption = computed(() =>
  licensedModules.value.find((m) => m.value === activeModule.value)
)
const activeEntryCount = computed(
  () => formData.value.modules.filter((m) => m.moduleName === activeModule.value).length
)

const visibleModuleNames = computed(() =>
  licensedModules.value
    .filter((m) => coveredModules.value.includes(m.value))
    .map((m) => m.text)
    .join(', ')
)

// Naming the open modules only helps a partial scope: with none picked there is nothing to
// list, and with every module covered nothing is limited, so both fall back to the hint.
const moduleAccessSummary = computed(() =>
  coveredModules.value.length && closedModules.value.length
    ? t('access_scope_visible_modules', { modules: visibleModuleNames.value })
    : t('module_access_hint')
)

// The parents the other Task entries name. The server only rejects two identical parent sets;
// one parent per entry is stricter, so a task never falls under two of a scope's entries.
function taskModulesTakenBy(entry) {
  return formData.value.modules
    .filter((m) => m.guid !== entry.guid && m.moduleName === constants.TASK)
    .flatMap((m) => m.taskModules || [])
}

// The page scrolls as a whole, so the page resets its scroll on a rail pick; otherwise the
// next module opens wherever the last one was scrolled to.
function selectModule(moduleName) {
  const changed = moduleName !== activeModule.value
  selectedModule.value = moduleName
  if (changed) emit('module-change')
}

// First in the list, so a new Task entry lands on top, under the button that added it.
function addEntry(moduleName) {
  selectedModule.value = moduleName
  formData.value.modules.unshift(newEntry(moduleName))
}

// Pinned first: with no pick made, the fallback would move to another module once this
// module's last entry is gone.
function removeEntry(guid) {
  selectedModule.value = activeModule.value
  formData.value.modules = formData.value.modules.filter((m) => m.guid !== guid)
  delete entryRefs[guid]
}

function submit() {
  // FlotoForm tells no one when a field fails, so ask it separately.
  formRef.value?.validate().catch(() => emit('invalid'))
  formRef.value?.submit()
}

function handleSubmit() {
  if (!formData.value.modules.length) {
    errorNotification({
      message: t('error'),
      description: t('please_add_at_least_one_value', { value: t('module') }),
    })
    emit('invalid')
    return
  }
  const modules = formData.value.modules.map((m) => entryRefs[m.guid]?.collect())
  const failed = formData.value.modules.find((m, index) => !modules[index])
  if (failed) {
    // Only the picked module shows, so open the one whose condition is missing.
    selectedModule.value = failed.moduleName
    errorNotification({
      message: t('error'),
      description: t('workflowModule.condition_is_required'),
    })
    emit('invalid')
    return
  }
  emit('save', { ...formData.value, modules })
}

defineExpose({ submit })
</script>

<style lang="less" scoped>
// Unlike the Hardware tab, the whole page scrolls here, so the rail sticks instead.
// ponytail: 21rem = what the page fixes above its scroll view (header, Name/Description, divider,
// tab bar: ~299px) plus the rail's margins; retune if that block changes, or the rail runs off-screen.
.module-rail {
  position: sticky;
  top: 0;
  max-height: calc(100vh - 21rem);
}

// Column 1: the rail, through both rows. Column 2: heading, then the module. The last column
// is the module's either way, so the heading and card line up with or without a rail.
.module-access-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  // The rail lists every module and outgrows one card; the module row takes that extra
  // height, or the heading would stretch and push the card down.
  grid-template-rows: auto 1fr;
  column-gap: 1rem;

  &.has-rail {
    grid-template-columns: 210px minmax(0, 1fr);
  }
}

// The heading's top margin too, so the rail's top edge lines up with the title.
.module-rail-col {
  grid-column: 1;
  grid-row: 1 / 3;
  margin-top: 0.5rem;
}

.module-access-list {
  grid-column: -2 / -1;
  grid-row: 2;
}

.module-access-header {
  grid-column: -2 / -1;
  grid-row: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin: 0.5rem 0 0.75rem;
}

// The page header's 6px between title and subtitle.
.module-access-summary {
  margin-top: 6px;
}
</style>
