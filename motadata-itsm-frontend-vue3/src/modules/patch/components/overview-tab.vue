<template>
  <FlotoContentLoader :loading="initialLoading">
    <template #waiting>
      <FlotoOverviewSkeleton :sections="SKELETON_SECTIONS" />
    </template>
    <OverviewLayout :sections="sections" @navigate="navigate">
      <!-- FlotoCardList-based row previews, not chart cards — same boxed-row
           layout the asset overview's Users/Current Location cards use
           (.overview-inner-grid/.overview-inner-card), not the shared layout's
           generic tiles/rows card body, so this stays on the slot escape hatch. -->
      <template #products-files>
        <div class="overview-grid overview-grid--two">
          <OverviewAffectedProductsCard :resource="resource" @navigate="navigate" />
          <OverviewFilesCard
            :resource="resource"
            :resource-id="resourceId"
            :update-api="updateApi"
            @navigate="navigate"
            @refresh="emit('refresh', $event)"
          />
        </div>
      </template>
    </OverviewLayout>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import Constants from '@constants'
import { useI18n } from '@/composables/useI18n'
import { useLicenseComputed } from '@state/license/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import {
  buildFlatQualificationStructure,
  buildRelationalQualificationStructure,
} from '@/data/qualification'
import { searchVulnApi } from '@/modules/vulnerability/vulnerability-api'
import { searchComputerBasedOnPatchApi } from '@/modules/computer/computer-api'
import { searchInstallationCommnadApi } from '../patch-api'
import OverviewLayout from '@components/overview/overview-layout.vue'
import OverviewAffectedProductsCard from './overview/overview-affected-products-card.vue'
import OverviewFilesCard from './overview/overview-files-card.vue'

defineOptions({ name: 'PatchOverviewTab' })

const props = defineProps({
  resourceId: { type: [String, Number], required: true },
  moduleName: { type: String, required: true },
  resource: { type: Object, required: true },
  // Passed by detail-v2.vue's v-bind alongside disabled/resource-id; the
  // Files card needs it to support delete the same way the sidebar panel does.
  updateApi: { type: Function, required: true },
  // Passed by detail-v2.vue's v-bind="tabComponentProps" to every tab
  // component alongside disabled; suppresses navigation the same way
  // other tabs use v-if="!disabled" to suppress actions.
  disabled: { type: Boolean, default: false },
  // Ids of tabs the user can actually see; a card without a reachable tab
  // renders as plain text instead of a dead link — same contract as the
  // asset overview's visibleTabIds.
  visibleTabIds: { type: Array, default: () => [] },
})

const emit = defineEmits(['navigate-tab', 'open-panel', 'refresh'])

const { t, tc } = useI18n()
const { availableModules } = useLicenseComputed()
const { myAllowedModules } = usePreferenceComputed()

// Same gating detail.vue uses to decide whether the Vulnerabilities tab
// exists at all — a card for a tab that isn't reachable would be a dead end.
const hasVulnAccess = computed(
  () =>
    (availableModules.value || []).indexOf(Constants.VULN) >= 0 &&
    (myAllowedModules.value || []).indexOf(Constants.VULN) >= 0 &&
    props.resource.platform === 'windows'
)

const canOpen = (tabId) => !props.disabled && (props.visibleTabIds || []).includes(tabId)

const navigate = (target) => {
  if (props.disabled) {
    return
  }
  if (target.startsWith('panel:')) {
    emit('open-panel', target.slice('panel:'.length))
  } else if (canOpen(target)) {
    emit('navigate-tab', target)
  }
}

// Mirrors the loaded layout: description, three chart cards, two row cards.
const SKELETON_SECTIONS = [
  { kind: 'text', count: 1 },
  { kind: 'preview', count: 3 },
  { kind: 'card', count: 2 },
]
// First open holds the whole tab on one skeleton; a later refresh only
// swaps the card that is refetching, so the rest of the tab stays readable.
const initialLoading = ref(true)

// Each breakdown card owns its own numbers (null until loaded).
const vulnCounts = ref({ approved: null, declined: null })
const endpointCounts = ref({ missing: null, installed: null, ignored: null })
const deploymentCounts = ref({ success: null, failed: null, inProgress: null, others: null })
// Separate from the counts: a failed request also leaves them null.
const vulnLoading = ref(true)
const endpointLoading = ref(true)
const deploymentLoading = ref(true)

const vulnTotal = computed(() => {
  const { approved, declined } = vulnCounts.value
  return approved === null && declined === null ? null : (approved || 0) + (declined || 0)
})

const endpointTotal = computed(() => {
  const { missing, installed, ignored } = endpointCounts.value
  return missing === null && installed === null && ignored === null
    ? null
    : (missing || 0) + (installed || 0) + (ignored || 0)
})

const deploymentTotal = computed(() => {
  const { success, failed, inProgress, others } = deploymentCounts.value
  return success === null && failed === null && inProgress === null && others === null
    ? null
    : (success || 0) + (failed || 0) + (inProgress || 0) + (others || 0)
})

function loadVulnCounts() {
  if (!hasVulnAccess.value) {
    vulnLoading.value = false
    return Promise.resolve()
  }
  vulnLoading.value = true
  const relatedQual = buildRelationalQualificationStructure(
    'patch_related_cve',
    'equal',
    String(props.resource.kbId),
    'string',
    'variable'
  )
  const countFor = (status) => {
    const criterias = buildFlatQualificationStructure([
      relatedQual,
      buildRelationalQualificationStructure(
        'cve.approvalStatus',
        'in',
        [status],
        'enum',
        'property'
      ),
    ])
    return searchVulnApi({}, criterias, 1, 0, 'id')
      .then((data) => data.total || 0)
      .catch(() => null)
  }
  return Promise.all([countFor('approved'), countFor('declined')]).then(([approved, declined]) => {
    vulnCounts.value = { approved, declined }
    vulnLoading.value = false
  })
}

function loadEndpointCounts() {
  if (!canOpen('endpoint')) {
    endpointLoading.value = false
    return Promise.resolve()
  }
  endpointLoading.value = true
  const countFor = (mode) =>
    searchComputerBasedOnPatchApi(props.resourceId, mode, {}, { quals: [] }, 1, 0)
      .then((data) => data.total || 0)
      .catch(() => null)
  return Promise.all([countFor('missing'), countFor('installed'), countFor('ignored')]).then(
    ([missing, installed, ignored]) => {
      endpointCounts.value = { missing, installed, ignored }
      endpointLoading.value = false
    }
  )
}

function loadDeploymentCounts() {
  if (!canOpen('installation')) {
    deploymentLoading.value = false
    return Promise.resolve()
  }
  deploymentLoading.value = true
  const countFor = (state) => {
    const quals = state
      ? [buildRelationalQualificationStructure('state', 'equal', state, 'enum', 'db')]
      : []
    return searchInstallationCommnadApi(props.resourceId, 'patch', { quals }, 1, 0)
      .then((data) => data.total || 0)
      .catch(() => null)
  }
  return Promise.all([
    countFor(),
    countFor('success'),
    countFor('failed'),
    countFor('in_progress'),
  ]).then(([total, success, failed, inProgress]) => {
    // "Others" (yet-to-receive, cancelled, not-applicable, …) is whatever's
    // left after the 3 named states — commandStateOptions has too many
    // values to query individually for a snapshot card.
    const others =
      total === null || success === null || failed === null || inProgress === null
        ? null
        : Math.max(0, total - success - failed - inProgress)
    deploymentCounts.value = { success, failed, inProgress, others }
    deploymentLoading.value = false
  })
}

onMounted(() => {
  Promise.all([loadVulnCounts(), loadEndpointCounts(), loadDeploymentCounts()]).finally(() => {
    initialLoading.value = false
  })
})
watch(() => props.resourceId, loadEndpointCounts)
watch(() => props.resourceId, loadDeploymentCounts)
watch(() => props.resource.kbId, loadVulnCounts)

const sections = computed(() =>
  [
    {
      type: 'breakdown',
      id: 'snapshot-charts',
      columns: 3,
      cards: [
        hasVulnAccess.value && {
          id: 'vulnerabilities',
          title: tc('vulnerability', 2),
          icon: 'shield-check',
          color: 'var(--secondary-red)',
          variant: 'donut',
          total: vulnTotal.value,
          loading: vulnLoading.value,
          tab: canOpen('vulnerabilities') ? 'vulnerabilities' : undefined,
          legend: [
            {
              label: t('approved'),
              count: vulnCounts.value.approved || 0,
              color: 'var(--secondary-green)',
            },
            {
              label: t('declined'),
              count: vulnCounts.value.declined || 0,
              color: 'var(--neutral-regular)',
            },
          ],
        },
        {
          id: 'endpoints',
          title: tc('endpoint', 2),
          icon: 'monitor',
          color: 'var(--page-link-color)',
          variant: 'progress',
          total: endpointTotal.value,
          loading: endpointLoading.value,
          tab: canOpen('endpoint') ? 'endpoint' : undefined,
          legend: [
            {
              label: t('missing'),
              count: endpointCounts.value.missing || 0,
              color: 'var(--secondary-orange)',
            },
            {
              label: t('installed'),
              count: endpointCounts.value.installed || 0,
              color: 'var(--secondary-green)',
            },
            {
              label: t('ignored'),
              count: endpointCounts.value.ignored || 0,
              color: 'var(--neutral-regular)',
            },
          ],
        },
        {
          id: 'deployment',
          title: t('deployment'),
          icon: 'download',
          color: 'var(--chart-indigo)',
          variant: 'bar',
          total: deploymentTotal.value,
          loading: deploymentLoading.value,
          tab: canOpen('installation') ? 'installation' : undefined,
          legend: [
            {
              label: t('success'),
              count: deploymentCounts.value.success || 0,
              color: 'var(--secondary-green)',
            },
            {
              label: t('failed'),
              count: deploymentCounts.value.failed || 0,
              color: 'var(--secondary-red)',
            },
            {
              label: t('in_progress'),
              count: deploymentCounts.value.inProgress || 0,
              color: 'var(--secondary-orange)',
            },
            {
              label: t('others'),
              count: deploymentCounts.value.others || 0,
              color: 'var(--neutral-regular)',
            },
          ],
        },
      ].filter(Boolean),
    },
    { type: 'slot', id: 'products-files' },
  ].filter(Boolean)
)
</script>
