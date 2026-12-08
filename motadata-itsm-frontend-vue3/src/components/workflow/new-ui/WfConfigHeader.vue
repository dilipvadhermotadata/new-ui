<template>
  <!-- Header for a node config drawer in the redesign:
         • optional breadcrumb back-link ("Go to <source> Node")
         • optional delete action
         • tinted node icon + type label
         • one-line subtitle + Doc link
       Presentational; the node-type drives icon/colour via the shared tokens. -->
  <div
    class="wf-config-header flex flex-col w-full whitespace-normal"
    :class="{ 'wf-config-header--collapsed': collapsed }"
  >
    <div
      v-if="backLabel || sourceLabel || isTrigger || canClose || (canDelete && !viewMode)"
      class="wf-config-header__top flex items-center justify-between"
    >
      <div class="wf-config-header__left relative flex items-center min-w-0">
        <!-- Back-link chip: "Go to <source> Node" normally, or a verbatim backLabel
             (e.g. "Back to loop" for a loop's first inner node, which has no source).
             Collapses to icon-only on scroll; the label then shows on hover. -->
        <MTooltip v-if="backLabel || sourceLabel" placement="bottom">
          <template #trigger>
            <MButton
              variant="transparent"
              :shadow="false"
              class="wf-goto-link !h-6 !flex inline-flex items-center cursor-pointer"
              @click="$emit('back')"
            >
              <MIcon name="chevron-left" size="md" />
              <span class="wf-goto-text"
                ><span class="wf-goto-text-in">{{
                  backLabel || __t('go_to_node', { name: sourceLabel })
                }}</span></span
              >
            </MButton>
          </template>
          <template v-if="collapsed">{{
            backLabel || __t('go_to_node', { name: sourceLabel })
          }}</template>
        </MTooltip>
        <!-- Trigger has no source node — show a non-clickable "workflow starts here"
             marker in the back-link slot, led by a play icon. -->
        <MTooltip v-else-if="isTrigger" placement="bottom">
          <template #trigger>
            <MButton
              variant="transparent"
              :shadow="false"
              class="wf-goto-link wf-start-marker !h-6 !flex inline-flex items-center"
            >
              <MIcon name="play" size="md" />
              <span class="wf-goto-text"
                ><span class="wf-goto-text-in">{{ __t('workflow_starts_here') }}</span></span
              >
            </MButton>
          </template>
          <template v-if="collapsed">{{ __t('workflow_starts_here') }}</template>
        </MTooltip>
        <span v-else />

        <!-- Node icon + type label. While expanded the block below shows it; on scroll
             the header collapses and this copy slides in beside the pill. -->
        <div class="wf-config-header__inline">
          <div class="wf-config-header__inline-in flex items-center gap-2">
            <WfNodeIcon :node-type="nodeType" />
            <span
              class="text-(length:--wf-text-14) font-medium wf-text-primary whitespace-nowrap"
              >{{ t(meta.labelKey) }}</span
            >
          </div>
        </div>
      </div>

      <!-- Delete + close controls — plain icon buttons with the default button
           hover (no custom outlined box / border-on-hover). -->
      <div class="flex items-center gap-1.5 shrink-0">
        <FlotoDeleteBtn
          v-if="canDelete && !viewMode"
          only-icon
          variant="neutral-lighter"
          size="lg"
          :message="__t('delete_node_confirm')"
          @confirm="$emit('delete')"
        >
          <template #trigger>
            <MButton class="wf-delete-btn" variant="neutral-lighter" :shadow="false" shape="circle">
              <MIcon name="trash-alt" class="text-secondary-red" size="md" />
            </MButton>
          </template>
        </FlotoDeleteBtn>
        <MButton
          v-if="canClose"
          variant="neutral-lighter"
          :shadow="false"
          shape="circle"
          @click="$emit('close')"
        >
          <MIcon name="times" size="md" />
        </MButton>
      </div>
    </div>

    <!-- Expanded block: node icon + title + subtitle. Collapses away on scroll. -->
    <div class="wf-config-header__expanded">
      <div class="wf-config-header__expanded-in">
        <div class="flex items-center gap-2 mt-3 mb-1.5">
          <WfNodeIcon :node-type="nodeType" />
          <span class="text-(length:--wf-text-14) font-medium wf-text-primary">{{
            t(meta.labelKey)
          }}</span>
        </div>

        <p
          v-if="meta.subtitleKey"
          class="m-0 text-sm !font-normal leading-normal break-words whitespace-normal page-secondary-text-color"
        >
          {{ meta.subtitleKey ? __t(meta.subtitleKey) : '' }}
          <a
            v-if="docLink"
            :href="docLink"
            target="_blank"
            rel="noopener"
            class="ml-1 text-[var(--page-link-color)] text-sm inline-flex items-center gap-1 shrink-0 !underline hover:underline"
          >
            {{ t('doc') }}
            <MIcon name="external-link" size="xs" />
          </a>
        </p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { NODE_TYPES } from '@constants/workflowTypes'
import WfNodeIcon from './WfNodeIcon.vue'
import { getNodeConfigMeta } from './data/node-config-meta'

defineOptions({ name: 'WfConfigHeader' })

const { t, __t } = useI18n()

const props = defineProps({
  // NODE_TYPES value — drives icon, accent colour, label and subtitle.
  nodeType: { type: String, required: true },
  // Optional documentation URL; shows the "Doc" link when present.
  docLink: { type: String, default: '' },
  // Source node's type label — renders the "Go to <source> Node" breadcrumb.
  sourceLabel: { type: String, default: '' },
  // Verbatim back-link text that overrides the "Go to <source>" formatting — used
  // for a loop's first inner node, which has no source node ("Back to loop").
  backLabel: { type: String, default: '' },
  // Whether the delete action is available (trigger can't be deleted).
  canDelete: { type: Boolean, default: false },
  // Whether the close control is shown in the header.
  canClose: { type: Boolean, default: false },
  viewMode: { type: Boolean, default: false },
  // Scroll-driven condensed state: pill → icon, node title inline, subtitle hidden.
  collapsed: { type: Boolean, default: false },
})

defineEmits(['back', 'delete', 'close'])

const meta = computed(() => getNodeConfigMeta(props.nodeType))
const isTrigger = computed(() => props.nodeType === NODE_TYPES.trigger)
</script>

<style scoped lang="less" src="./WfConfigHeader.less"></style>
