<template>
  <div class="access-scope-module-entry">
    <!-- The module is picked on the form's rail, so the title row only names it. -->
    <div class="entry-header">
      <div class="flex items-center gap-2 min-w-0 min-h-8">
        <MIcon v-if="moduleOption?.icon" :name="moduleOption.icon" class="text-primary" />
        <h6 class="mb-0 truncate">{{ moduleLabel }}</h6>
      </div>
      <div class="flex items-center gap-2 h-8">
        <MTag :closable="false" :variant="accessBadge.variant">{{ accessBadge.text }}</MTag>
        <MTooltip v-if="!disabled">
          <template #trigger>
            <MButton
              variant="transparent"
              class="small-icon-button"
              :shadow="false"
              @click="emit('remove')"
            >
              <MIcon name="trash-alt" class="text-secondary-red" />
            </MButton>
          </template>
          {{ t('remove_module') }}
        </MTooltip>
      </div>
    </div>

    <div class="entry-body">
      <MRow v-if="entry.moduleName === constants.TASK" :gutter="16">
        <MCol :size="6">
          <FlotoFormItem :label="t('task_module')">
            <FlotoDropdownPicker
              :model-value="entry.taskModules"
              as-input
              multiple
              mode="multiple"
              :get-popup-container="bodyContainer"
              :disabled="disabled"
              :options="taskModuleOptions"
              :placeholder="t('select')"
              @update:model-value="update({ taskModules: $event })"
            />
            <small class="block text-neutral-light">{{ t('task_module_hint') }}</small>
          </FlotoFormItem>
        </MCol>
      </MRow>

      <template v-if="entry.moduleName">
        <div>
          <span class="access-label">{{ t('view_access') }}</span>
          <div class="custom-scope-conditon">
            <FlotoFormItem>
              <MRadioGroup
                :model-value="entry.viewAccessType"
                as-button
                :disabled="disabled"
                :options="accessOptions"
                @update:model-value="changeViewAccess"
              />
            </FlotoFormItem>
            <FlotoFormItem
              v-if="entry.viewAccessType === CONDITION_BASED_ACCESS"
              :label="tc('condition')"
            >
              <QualificationList
                ref="viewQualificationList"
                :key="`view-${entry.moduleName}`"
                :module-name="qualificationModuleName"
                :model-value="entry.viewAccessQualification.groups"
                :disabled="disabled"
                :operators="entry.viewAccessQualification.operators"
                :qualification-options="qualificationOptions"
                :available-asset-type="getAssetTypeSystemName[entry.moduleName]"
                @update:model-value="update({ viewAccessQualification: $event })"
              />
            </FlotoFormItem>
          </div>
        </div>
        <div class="mt-3">
          <MButton
            v-if="!entry.updateAccessType"
            id="add-update-access-btn"
            :disabled="disabled"
            variant="primary"
            outline
            class="!flex items-center"
            @click="update({ updateAccessType: 'all' })"
          >
            <MIcon class="mx-1 text-neutral" name="plus-circle" />
            <span class="text-neutral">{{ t('add_update_access') }}</span>
          </MButton>
          <div v-else>
            <!-- Flex row: inline flow baseline-aligns the icon, leaving it ~2px above the
                 label's centre. -->
            <div class="access-label flex items-center">
              {{ t('update_access') }}
              <MTooltip>
                <template #trigger>
                  <MIcon class="text-primary mx-2" name="info-circle" size="lg" />
                </template>
                {{ tc('update_access_info') }}
              </MTooltip>
            </div>
            <div class="custom-scope-conditon">
              <div class="flex justify-between items-start">
                <FlotoFormItem>
                  <MRadioGroup
                    :model-value="entry.updateAccessType"
                    :disabled="disabled"
                    as-button
                    :options="accessOptions"
                    @update:model-value="changeUpdateAccess"
                  />
                </FlotoFormItem>
                <span
                  v-if="!disabled"
                  class="remove-update-access -mt-2 -mr-2 text-neutral-light cursor-pointer"
                  @click="changeUpdateAccess(null)"
                >
                  <MIcon name="times" size="lg" />
                </span>
              </div>
              <FlotoFormItem
                v-if="entry.updateAccessType === CONDITION_BASED_ACCESS"
                :label="tc('condition')"
              >
                <QualificationList
                  ref="updateQualificationList"
                  :key="`update-${entry.moduleName}`"
                  :module-name="qualificationModuleName"
                  :disabled="disabled"
                  :model-value="entry.updateAccessQualification.groups"
                  :operators="entry.updateAccessQualification.operators"
                  :qualification-options="qualificationOptions"
                  :available-asset-type="getAssetTypeSystemName[entry.moduleName]"
                  :max-days="365"
                  @update:model-value="update({ updateAccessQualification: $event })"
                />
              </FlotoFormItem>
            </div>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import QualificationList from '@/components/qualification/qualification-list.vue'
import { getAssetTypeSystemName } from '@/modules/asset/helpers/asset-type'
import { useInitTicketModule } from '@/modules/ticket/composables/useInitTicketModule'
import { useInitAssetModule } from '@/modules/asset/composables/useInitAssetModule'
import { useInitCmdbModule } from '@/modules/cmdb/composables/useInitCmdbModule'
import { useInitTaskModule } from '@/modules/my-tasks/composables/useInitTaskModule'
import { useInitPurchaseModule } from '@/modules/purchase/composables/useInitPurchaseModule'
import constants from '@/constants'
import { getSupportedDataApi } from '../access-scope-api.js'
import { taskSourceModules } from '../helper/access-scope-available-modules.js'

defineOptions({ name: 'AccessScopeModuleEntry' })

const props = defineProps({
  modelValue: { type: Object, required: true },
  moduleOptions: { type: Array, required: true },
  // Task parents other Task entries already name; each parent belongs to one entry only.
  takenTaskModules: { type: Array, default: () => [] },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'remove'])

const { t, tc } = useI18n()

const CONDITION_BASED_ACCESS = 'condition_based_access'
const TICKET_MODULES = [constants.REQUEST, constants.PROBLEM, constants.CHANGE, constants.RELEASE]
const ASSET_MODULES = [
  constants.ASSET_HARDWARE,
  constants.ASSET_SOFTWARE,
  constants.ASSET_NON_IT,
  constants.ASSET_CONSUMABLE,
]

const initTicketModule = useInitTicketModule()
const initAssetModule = useInitAssetModule()
const initCmdbModule = useInitCmdbModule()
const initTaskModule = useInitTaskModule()
const initPurchaseModule = useInitPurchaseModule()

// The condition builders are unmounted while "All" is picked, so every edit is written back to
// the entry; otherwise switching back would rebuild them from the conditions first loaded.
const viewQualificationList = ref(null)
const updateQualificationList = ref(null)
const qualificationOptions = ref([])

// Entries sit low in a short scroll container; mounted there the popup is squeezed to the
// container top and closes, so mount it on the body instead.
const bodyContainer = () => document.body

const entry = computed(() => props.modelValue)

// Asset sub-types share the Asset qualification inputs, narrowed by available-asset-type.
const qualificationModuleName = computed(() =>
  ASSET_MODULES.includes(entry.value.moduleName) ? constants.ASSET : entry.value.moduleName
)

const accessOptions = computed(() => [
  { text: t('all_value', { value: tc(entry.value.moduleName) }), value: 'all' },
  { text: t('condition_based_access'), value: CONDITION_BASED_ACCESS },
])

const moduleOption = computed(() =>
  props.moduleOptions.find((m) => m.value === entry.value.moduleName)
)
const moduleLabel = computed(() => moduleOption.value?.text || tc(entry.value.moduleName))

// Header pill sums the entry up: the widest of view/update access.
const accessBadge = computed(() => {
  const conditional = [entry.value.viewAccessType, entry.value.updateAccessType].includes(
    CONDITION_BASED_ACCESS
  )
  return conditional
    ? { text: t('condition_based_access'), variant: 'warning' }
    : { text: t('all_value', { value: moduleLabel.value }), variant: 'success' }
})

const taskModuleOptions = computed(() =>
  taskSourceModules
    // Keep the entry's own picks: a scope saved before this rule may still share one.
    .filter((m) => !props.takenTaskModules.includes(m) || entry.value.taskModules?.includes(m))
    .map((m) => ({ key: m, value: m, text: tc(m) }))
)

// ponytail: project, contract and software license have no compatible init composable;
// add their store setup here if their condition pickers need it.
function initModuleData(moduleName) {
  if (TICKET_MODULES.includes(moduleName)) return initTicketModule(moduleName, false)
  if (ASSET_MODULES.includes(moduleName)) return initAssetModule(moduleName, false)
  if (moduleName === constants.CMDB) return initCmdbModule(false)
  if (moduleName === constants.TASK) return initTaskModule(moduleName, false)
  if (moduleName === constants.PURCHASE) return initPurchaseModule(moduleName, false)
}

watch(
  () => entry.value.moduleName,
  (moduleName) => {
    qualificationOptions.value = []
    if (!moduleName) return
    initModuleData(moduleName)
    getSupportedDataApi(moduleName).then((data) => {
      if (entry.value.moduleName === moduleName) qualificationOptions.value = data
    })
  },
  { immediate: true }
)

// View and update access are chosen independently. The server still applies the view
// condition before the update one, so "Update: All" never reaches records the view hides.
function update(patch) {
  emit('update:modelValue', { ...entry.value, ...patch })
}

// A condition belongs to Condition Based only: leaving it drops the condition, so All never
// carries one and coming back starts clean.
function changeViewAccess(viewAccessType) {
  update({ viewAccessType, viewAccessQualification: { groups: [], operators: [] } })
}

function changeUpdateAccess(updateAccessType) {
  update({ updateAccessType, updateAccessQualification: { groups: [], operators: [] } })
}

// Returns the entry with its conditions read out of the builders, or null when a required
// condition is missing.
function collect() {
  const view =
    entry.value.viewAccessType === CONDITION_BASED_ACCESS
      ? viewQualificationList.value?.collectQualifications()
      : null
  const updateQual =
    entry.value.updateAccessType === CONDITION_BASED_ACCESS
      ? updateQualificationList.value?.collectQualifications()
      : null

  if (
    (entry.value.viewAccessType === CONDITION_BASED_ACCESS && !view?.groups.length) ||
    (entry.value.updateAccessType === CONDITION_BASED_ACCESS && !updateQual?.groups.length)
  ) {
    return null
  }

  return {
    ...entry.value,
    viewAccessQualification: view,
    updateAccessQualification: updateQual,
  }
}

defineExpose({ collect })
</script>

<style lang="less" scoped>
// Each module is its own card; the form's list gap separates them.
.access-scope-module-entry {
  border: 1px solid var(--border-color);
  border-radius: 8px;
}

.entry-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.5rem 1rem;
}

.entry-body {
  padding: 0 1rem 1rem;
}

// A step under the card's 14px title and above the grey 12px field labels, so the two
// sections of a card read as headings rather than body text.
.access-label {
  font-weight: 500;
  color: var(--page-text-color);
}

.custom-scope-conditon {
  padding: 1rem;
  margin-top: 0.5rem;
  border-radius: 8px;
  border: 1px solid var(--border-color);
}
</style>
