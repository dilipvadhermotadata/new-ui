import { computed, unref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import {
  useDeploymentPolicyComputed,
  useDeploymentPolicyMethods,
} from '@/state/deployment-policy/helpers'
import {
  remoteDeployStageOptions,
  remoteDeployStageColor,
} from '@/modules/remote-deployment/helpers/options-map'

/**
 * Display values the meta row and the sidebar share, so the two can't render the
 * same stage, task type or policy differently.
 */
export function useAssetConfigurationDisplay(resource) {
  const { t, tc } = useI18n()
  const { deploymentPolicyOptions } = useDeploymentPolicyComputed()
  const { fetchDeploymentPolicies } = useDeploymentPolicyMethods()

  // The legacy row mounted a disabled DeploymentPolicyPicker, whose mount fetched
  // the policies; the store dedupes, so asking again is free.
  fetchDeploymentPolicies()

  const STAGE_LABEL = Object.fromEntries(remoteDeployStageOptions().map((o) => [o.key, o.text]))
  const STAGE_COLOR = remoteDeployStageColor()

  const r = computed(() => unref(resource) || {})

  const stageLabel = computed(() => {
    const stage = r.value.remoteDeployStage
    return stage ? STAGE_LABEL[stage] || stage : '---'
  })
  const stageColor = computed(() => STAGE_COLOR[r.value.remoteDeployStage])

  // Legacy printed the raw origin through tc(), so the label is unchanged.
  const originLabel = computed(() => (r.value.origin ? tc(r.value.origin) : '---'))

  const deploymentPolicyLabel = computed(() => {
    const id = r.value.deploymentPolicyId
    if (!id) return '---'
    return ((deploymentPolicyOptions.value || []).find((o) => o.key === id) || {}).text || '---'
  })

  const configurationTypeLabel = computed(() =>
    r.value.assetConfiguration
      ? t('asset_configuration_type_configuration', {
          configuration: t(r.value.assetConfiguration),
        })
      : undefined
  )

  return {
    stageLabel,
    stageColor,
    originLabel,
    deploymentPolicyLabel,
    configurationTypeLabel,
  }
}
