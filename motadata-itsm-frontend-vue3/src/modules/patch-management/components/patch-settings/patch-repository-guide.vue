<template>
  <!-- admin-side-panel: keeps our px-* off the shell's page-gutter flattening (admin-ui.less). -->
  <div
    class="patch-repository-guide admin-side-panel px-2 border-l border-neutral-lighter flex-shrink-0 w-[320px]"
  >
    <MRow :gutter="0" class="px-2 pt-3">
      <MCol>
        <h6 class="text-neutral! !text-lg font-semibold m-0">
          {{ tc('patch_repository_guide') }}
        </h6>
        <p class="text-neutral-darker text-sm mt-1 mb-0">
          {{ tc('setup_and_prerequisites_for_patch_sync') }}
        </p>
      </MCol>
    </MRow>
    <FlotoScrollView suppress-x>
      <div class="px-2 pt-3">
        <MCollapse
          v-model:active-key="activeKeys"
          ghost
          expand-icon-position="end"
          class="patch-repository-guide-collapse"
        >
          <MCollapsePanel key="overview" :header="tc('overview')">
            <p class="text-neutral-darker text-sm mb-2">
              {{ tc('patch_repository_overview_p1') }}
            </p>
            <p class="text-neutral-darker text-sm mb-2">
              {{ tc('patch_repository_overview_p2') }}
            </p>
            <p class="text-neutral-darker text-sm mb-0">
              {{ tc('patch_repository_overview_p3') }}
            </p>
          </MCollapsePanel>

          <MCollapsePanel key="prerequisites" :header="tc('prerequisites')">
            <div class="mb-3">
              <div class="text-neutral-darker font-semibold text-sm mb-1">
                {{ tc('internet_connected_environment') }}
              </div>
              <ul class="text-neutral-darker text-sm pl-4 mb-0 list-disc">
                <li class="mb-1">{{ tc('prereq_internet_outbound_or_proxy') }}</li>
                <li class="mb-1">
                  <i18n-t keypath="prereq_patch_central_url_accessible" tag="span">
                    <template v-slot:url>
                      <code
                        class="px-1 py-0.5 mx-0.5 bg-neutral-lightest border border-neutral-lighter rounded font-mono text-[11px] text-neutral-darker"
                      >
                        patchcatalog.motadataserviceops.com
                      </code>
                    </template>
                  </i18n-t>
                </li>
                <li class="mb-1">{{ tc('prereq_whitelisted_urls') }}</li>
                <li class="mb-1">{{ tc('prereq_patch_categories_selected') }}</li>
                <li class="mb-1">{{ tc('prereq_patch_sync_os_configured') }}</li>
                <li class="mb-1">{{ tc('prereq_windows_update_service_enabled') }}</li>
              </ul>
            </div>
            <div>
              <div class="text-neutral-darker font-semibold text-sm mb-1">
                {{ tc('air_gap_environment') }}
              </div>
              <ul class="text-neutral-darker text-sm pl-4 mb-0 list-disc">
                <li class="mb-1">{{ tc('prereq_patch_db_file_generated') }}</li>
                <li class="mb-1">
                  <i18n-t keypath="prereq_patch_db_file_placed" tag="span">
                    <template v-slot:path>
                      <code
                        class="px-1 py-0.5 mx-0.5 bg-neutral-lightest border border-neutral-lighter rounded font-mono text-[11px] text-neutral-darker"
                      >
                        /opt/flotomate/main-server/config
                      </code>
                    </template>
                  </i18n-t>
                </li>
                <li class="mb-1">{{ tc('prereq_enable_schedule_disabled') }}</li>
              </ul>
            </div>
          </MCollapsePanel>
        </MCollapse>
      </div>
    </FlotoScrollView>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'PatchRepositoryGuide' })

const { tc } = useI18n()

// AC: Overview SHALL be expanded by default on page load.
const activeKeys = ref(['overview'])
</script>

<style lang="less" scoped>
.patch-repository-guide-collapse {
  :deep(.ant-collapse-item) {
    > .ant-collapse-header {
      padding: 12px 0 !important;
      font-weight: 500;
      align-items: center;
    }

    &.ant-collapse-item-active > .ant-collapse-header,
    &.ant-collapse-item-active > .ant-collapse-header .ant-collapse-header-text {
      color: var(--color-primary) !important;
    }

    > .ant-collapse-content > .ant-collapse-content-box {
      padding: 0 0 12px 0 !important;
    }
  }
}
</style>
