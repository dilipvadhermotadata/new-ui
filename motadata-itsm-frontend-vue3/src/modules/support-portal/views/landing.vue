<template>
  <!-- Owns its scroll like every other portal page: the layout's split view clips its
       children to the viewport, so an outer scroll view never sees this page overflow. -->
  <div class="flex-1 min-h-0">
    <FlotoScrollView class="h-full">
      <div
        class="flex flex-col min-h-full bg-neutral-lightest pb-2 support-portal-langing"
        :class="{ '-mb-8': chatConfigContext?.config?.enabled }"
      >
        <!-- <div class="flex flex-col support-portal-banner-container"> -->
        <div
          class="flex flex-col support-portal-banner"
          :style="{
            backgroundImage: supportPortalBackground
              ? `url(${supportPortalBackground})`
              : undefined,
            backgroundRepeat: 'no-repeat',
            backgroundPosition: 'center',
            backgroundSize: 'cover',
            minHeight: '330px',
          }"
        >
          <!-- Default "Dark Network" animated banner, shown when no custom background is configured -->
          <DefaultBanner v-if="!supportPortalBackground" />
          <div class="relative z-10 flex flex-col items-center justify-center pb-6 w-full">
            <div class="w-3/2 flex flex-col items-center justify-center pt-12">
              <div class="welcome-message" v-html="branding.greetingMessage"></div>
              <div v-if="allowRequesterToAccessKB" class="search-title !mt-2">
                {{ tc('search_our_support_center_kb') }}
              </div>
            </div>
            <div class="flex flex-col items-center justify-center" style="width: 30%">
              <MInput
                v-if="allowRequesterToAccessKB"
                id="main-content"
                v-model="searchTerm"
                size="large"
                auto-focus
                :placeholder="__t('how_can_we_help_you')"
                class="kb-search-input shadow rounded text-neutral"
                style="min-width: 350px"
                @enterKey="searchKb"
              >
                <template v-slot:suffix>
                  <MIcon name="search" class="text-neutral" />
                </template>
              </MInput>
            </div>
          </div>
        </div>
        <!-- Move this OUTSIDE the banner div -->
        <div
          class="flex justify-center items-center flex-wrap mt-[-60px] z-10 relative"
          style="margin-top: -40px"
        >
          <FlotoLink
            v-if="isAllowedCreateIncident"
            :to="{
              name: 'support-portal.create-request',
            }"
          >
            <div
              class="bg-page rounded-md p-3 mx-2 mb-2 bordered border-neutral-lighter"
              style="min-width: 290px"
            >
              <div class="flex flex-1 items-center">
                <div class="bg-primary-faded px-2 py-2 rounded me-3">
                  <MIcon name="ticket-alt" size="3x" class="text-primary" />
                </div>
                <div class="text-neutral">
                  <h5 class="text-neutral font-semibold mb-0">
                    {{ tc('new_incident') }}
                  </h5>
                  <small class="md-text-sm">{{ tc('new_incident_tag_line') }}</small>
                </div>
              </div>
            </div>
          </FlotoLink>
          <FlotoLink v-if="isAllowedRequestForService" :to="modulesStore.getRoute('service-list')">
            <div
              class="bg-page rounded-md p-3 mx-2 mb-2 bordered border-neutral-lighter"
              style="min-width: 290px"
            >
              <div class="flex flex-1 items-center">
                <div class="bg-primary-faded px-2 py-2 rounded me-3">
                  <MIcon name="shopping-cart" size="3x" class="text-primary" />
                </div>
                <div class="text-neutral">
                  <h5 class="text-neutral font-semibold mb-0">
                    {{ tc('request_service') }}
                  </h5>
                  <small class="md-text-sm">{{ tc('request_service_tag_line') }}</small>
                </div>
              </div>
            </div>
          </FlotoLink>
          <FlotoLink
            v-if="!loggedIn && selfServiceSetting"
            :to="modulesStore.getRoute('self-service')"
          >
            <div
              class="bg-page rounded-md p-3 mx-2 mb-2 bordered border-neutral-lighter"
              style="min-width: 290px"
            >
              <div class="flex flex-1 items-center">
                <div class="bg-primary-faded px-2 py-2 rounded me-3">
                  <MIcon name="ad-self-service" size="3x" class="text-primary" />
                </div>
                <div class="text-neutral">
                  <h5 class="text-neutral font-semibold mb-0">
                    {{ tc('ad_self_service') }}
                  </h5>
                  <small class="md-text-sm">{{ tc('reset_your_password') }}</small>
                </div>
              </div>
            </div>
          </FlotoLink>
          <FlotoLink v-if="allowRequesterToAccessKB" :to="modulesStore.getRoute('all-articles')">
            <div
              class="bg-page rounded-md p-3 mx-2 mb-2 bordered border-neutral-lighter"
              style="min-width: 290px"
            >
              <div class="flex flex-1 items-center">
                <div class="bg-primary-faded px-2 py-2 rounded me-3">
                  <MIcon name="knowledge" size="3x" class="text-primary" />
                </div>
                <div class="text-neutral">
                  <h5 class="text-neutral font-semibold mb-0">
                    {{ tc('knowledge') }}
                  </h5>
                  <small class="md-text-sm">{{ tc('knowledge_tag_line') }}</small>
                </div>
              </div>
            </div>
          </FlotoLink>
        </div>
        <!-- </div> -->
        <div class="flex flex-col flex-1 px-2">
          <MRow>
            <MCol v-if="displaySecurityPopup && selfServiceSetting" :size="12">
              <MAlert type="info" banner closable @close="handleAlertClose">
                <a>
                  <SecurityQuestionAnswerDrawer @refresh="getUserProfile">
                    <template v-slot:trigger>
                      {{ tc('configure_security_question_answer') }}
                    </template>
                  </SecurityQuestionAnswerDrawer>
                </a>
              </MAlert>
            </MCol>
          </MRow>
          <MRow :gutter="0" class="flex flex-1 flex-col w-full">
            <MCol class="flex flex-col flex-1" :size="12">
              <MRow :gutter="8" class="mt-2">
                <!-- announcements.length > 0 ? 9 : 12 -->
                <MCol
                  v-if="loggedIn"
                  :key="`main-col-${mainColSize}`"
                  class="flex flex-col mb-2"
                  :size="mainColSize"
                >
                  <MRow
                    v-if="
                      loggedIn &&
                      hasServiceCatalog &&
                      allowRequesterToAccessServiceRequest &&
                      favoriteServiceCalatog.length
                    "
                    :gutter="8"
                  >
                    <MCol
                      v-for="service in favoriteServiceCalatog"
                      :key="service.id"
                      class="flex"
                      :style="{ width: serviceCatalogWidth }"
                    >
                      <FlotoLink
                        :to="
                          modulesStore.getModuleRoute('support-portal', 'request-service', {
                            params: { id: service.id },
                          })
                        "
                        class="w-full mb-2"
                      >
                        <div class="box box-style text-center">
                          <img
                            loading="lazy"
                            :src="service.image"
                            height="35"
                            width="35"
                            class="mb-4"
                          />
                          <MTooltip>
                            <template v-slot:trigger>
                              <div class="service-name text-ellipsis w-full px-2">
                                {{ service.name }}
                              </div>
                            </template>
                            {{ service.name }}
                          </MTooltip>
                          <div class="service-category text-ellipsis w-full px-2">
                            {{ serviceCategoryName(service.categoryId) }}
                          </div>
                        </div>
                      </FlotoLink>
                    </MCol>
                  </MRow>
                  <MRow v-if="hasRequestModule || allowRequesterToAccessMyApprovals" :gutter="8">
                    <!-- temporary handle this both column when any one of them is hidden -->
                    <MCol
                      v-if="hasRequestModule"
                      class="flex flex-1 mb-2 min-w-0"
                      :xl="allowRequesterToAccessMyApprovals ? 6 : 12"
                      :lg="allowRequesterToAccessMyApprovals ? 6 : 12"
                      :sm="12"
                      :xsm="12"
                    >
                      <div class="box-style flex flex-1 min-w-0 h-full">
                        <div class="list-container">
                          <MyOpenRequests />
                        </div>
                      </div>
                    </MCol>
                    <MCol
                      v-if="allowRequesterToAccessMyApprovals"
                      class="flex flex-1 mb-2 min-w-0"
                      :xl="hasRequestModule ? 6 : 12"
                      :lg="hasRequestModule ? 6 : 12"
                      :sm="12"
                      :xsm="12"
                    >
                      <div class="box-style flex flex-1 min-w-0 h-full">
                        <div class="list-container">
                          <PendingApprovals />
                        </div>
                      </div>
                    </MCol>
                  </MRow>
                  <MRow v-if="loggedIn" :gutter="8">
                    <MCol v-if="hasMyAssetModule" :size="12" class="flex-grow">
                      <div class="box-style flex flex-1 h-full">
                        <div class="list-container less-pedding">
                          <MyAssetsCard />
                        </div>
                      </div>
                    </MCol>
                    <MCol v-if="hasMyCiModule" :size="12" class="flex-grow mt-2">
                      <div class="box-style flex flex-1 h-full">
                        <div class="list-container less-pedding">
                          <MyAssetsCard :module-name="Constants.CMDB" />
                        </div>
                      </div>
                    </MCol>
                    <!-- :size="hasMyAssetModule ? '5' : '12'" -->
                    <!-- <MCol :xxl="5" :xl="5" :lg="5" :sm="12" :xsm="12">
                  <div class="box-style flex flex-1 h-full">
                    <div class="list-container less-pedding">
                      <FeedbackCard />
                    </div>
                  </div>
                </MCol> -->
                  </MRow>
                </MCol>
                <!-- :size="loggedIn ? 3 : 12" -->
                <MCol
                  v-if="shouldShowSidebar"
                  :key="`sidebar-col-${shouldShowSidebar}`"
                  class="flex mb-2"
                  :size="loggedIn ? 3 : 12"
                >
                  <div class="box-style flex-1 min-w-0 h-full">
                    <div class="list-container flex flex-1 flex-col h-full">
                      <div v-if="announcements.length > 0" class="flex flex-1 h-full mb-2">
                        <AnnouncementCard
                          :view-all-link="modulesStore.getRoute('announcements')"
                          :announcements="announcements"
                        />
                      </div>
                      <div v-if="mostReadArticles.length > 0" class="flex flex-1 h-full mb-2">
                        <MostReadCard
                          :view-all-link="modulesStore.getRoute('all-articles')"
                          :most-read-articles="mostReadArticles"
                        />
                      </div>
                      <div
                        v-if="branding.email || branding.contactNumber"
                        class="flex flex-1 h-full mb-2"
                      >
                        <ContactUsCard />
                      </div>
                    </div>
                  </div>
                </MCol>
              </MRow>
            </MCol>
          </MRow>
        </div>
      </div>
    </FlotoScrollView>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'

// Component imports
import DefaultBanner from '../components/landing-page/default-banner.vue'
import MyOpenRequests from '../components/landing-page/my-open-requests.vue'
import PendingApprovals from '../components/landing-page/pending-approvals.vue'
import MyAssetsCard from '../components/landing-page/my-assets-card.vue'
import AnnouncementCard from '../components/landing-page/announcement-card.vue'
import MostReadCard from '../components/landing-page/most-read-card.vue'
import ContactUsCard from '../components/landing-page/contact-us-card.vue'
import SecurityQuestionAnswerDrawer from '@components/layout/profile/security-question-answer-drawer.vue'

// Composables and helpers
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'
import Constants from '@constants'
import { useModules } from '@/composables/useModules'
import { useAuthComputed } from '@state/auth/helpers'
import { useBrandingComputed } from '@state/branding/helpers'
import { useSupportPortalConfigComputed } from '@state/support-portal-config/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useLicenseComputed } from '@state/license/helpers'
import { useCategoryComputed } from '@/state/category/helpers'

// API imports
import { getAnnouncementForRequesterApi } from '@modules/organization/announcement-api'
import { knowledgeAnalyticsApi } from '@modules/knowledge/knowledge-api'
import { getServiceCatalogsApi } from '@modules/service-catalog/service-catalog-api'
import { getUserProfileApi, updateUserProfileApi } from '@/state/auth/api'

defineOptions({
  name: 'Landing',
})

// Composables
const router = useRouter()
const { tc, __t, __tc } = useI18n()
const modulesStore = useModulesStore()
// Store composables
const { loggedIn, user } = useAuthComputed()
const { branding, supportPortalBackground } = useBrandingComputed()
const {
  allowRequesterToAccessKB,
  allowRequesterToAccessServiceRequest,
  allowRequesterToAccessMyApprovals,
  allowRequesterToCreateIncidents,
  allowGuestToCreateIncident,
  allowGuestToRequestForService,
  allowReqToAccessMyAsset,
  allowReqToAccessMyCi,
  selfServiceSetting,
} = useSupportPortalConfigComputed()
const { availableModules } = useLicenseComputed()
const { favouriteItems } = usePreferenceComputed()
const { getCategoriesByModule } = useCategoryComputed()

// Reactive data
const searchTerm = ref('')
const announcements = ref([])
const mostReadArticles = ref([])
const favoriteServiceCalatog = ref([])
const displaySecurityPopup = ref(false)
const chatConfigContext = ref({ config: { enabled: false } })

// Computed properties
const isAllowedCreateIncident = computed(() => {
  if (hasRequestModule.value) {
    if (loggedIn.value && allowRequesterToCreateIncidents.value) {
      return true
    } else if (!loggedIn.value && allowGuestToCreateIncident.value) {
      return true
    }
  }
  return false
})

const isAllowedRequestForService = computed(() => {
  if (hasRequestModule.value) {
    if (loggedIn.value && allowRequesterToAccessServiceRequest.value) {
      return true
    } else if (!loggedIn.value && allowGuestToRequestForService.value) {
      return true
    }
  }
  return false
})

const hasRequestModule = computed(() => {
  return availableModules.value.indexOf(Constants.REQUEST) >= 0
})

const hasServiceCatalog = computed(() => {
  return availableModules.value.indexOf(Constants.SERVICE_CATALOG) >= 0
})

const hasMyAssetModule = computed(() => {
  return allowReqToAccessMyAsset.value && availableModules.value.indexOf(Constants.ASSET) >= 0
})

const hasMyCiModule = computed(() => {
  return allowReqToAccessMyCi.value && availableModules.value.indexOf(Constants.CMDB) >= 0
})

const serviceCatalogWidth = computed(() => {
  const count = favoriteServiceCalatog.value.length
  if (count <= 3) return '33.33%'
  if (count <= 4) return '25%'
  return '20%'
})

// Computed property for sidebar condition
const shouldShowSidebar = computed(() => {
  const condition =
    announcements.value.length > 0 ||
    mostReadArticles.value.length > 0 ||
    branding.email ||
    branding.contactNumber
  return condition
})

// Computed property for main column size
const mainColSize = computed(() => {
  const size = shouldShowSidebar.value ? 9 : 12
  return size
})

// Methods
const searchKb = () => {
  router.push(
    modulesStore.getRoute('all-articles', {
      state: { keyword: searchTerm.value },
    })
  )
}

const serviceCategoryName = (categoryId) => {
  const category = getCategoriesByModule
    .value(Constants.SERVICE_CATALOG)
    .find((c) => c.id === categoryId)
  return category ? category.name : '---'
}

const handleAlertClose = () => {
  updateUserProfileApi({ displaySecurityPopup: false })
}

const getUserProfile = () => {
  getUserProfileApi().then((data) => {
    displaySecurityPopup.value = data.displaySecurityPopup
  })
}

const getAnnouncements = () => {
  try {
    getAnnouncementForRequesterApi({}, 5, 0).then((data) => {
      announcements.value = data.items || []
    })
  } catch {
    announcements.value = []
  }
}

const getMostReadArticles = () => {
  if (allowRequesterToAccessKB.value) {
    try {
      const params = {
        folderName: true,
        offset: 0,
        size: 5,
      }
      knowledgeAnalyticsApi(true, params).then((data) => {
        mostReadArticles.value = data.mostRead || []
      })
    } catch {
      mostReadArticles.value = []
    }
  }
}

const getFavoriteServiceCatalog = () => {
  try {
    const ids = favouriteItems.value(Constants.SERVICE_CATALOG)
    getServiceCatalogsApi({ ids, isPublic: true, status: 'published' }, 4, 0).then((data) => {
      favoriteServiceCalatog.value = data.items || []
    })
  } catch {
    favoriteServiceCalatog.value = []
  }
}

// Watchers - equivalent to Vue 2 watchers
watch(
  user,
  () => {
    getAnnouncements()
  },
  { deep: true }
)

watch(loggedIn, () => {
  getMostReadArticles()
})

// Lifecycle
onMounted(() => {
  // Load data
  getAnnouncements()
  getMostReadArticles()
  if (loggedIn.value) {
    getUserProfile()
    if (hasRequestModule.value && allowRequesterToAccessServiceRequest.value) {
      getFavoriteServiceCatalog()
    }
  }
})
</script>
<style lang="less" scoped>
.support-portal-langing {
  .kb-search-input {
    height: 40px;
    & input {
      &:focus {
        outline: none !important;
        box-shadow: none !important;
      }
    }
  }

  .support-portal-banner {
    position: relative;
    min-height: 343px;
    overflow: hidden;

    // &::before {
    //   position: absolute;
    //   top: 0;
    //   right: 0;
    //   bottom: 0;
    //   left: 0;
    //   z-index: 1;
    //   content: '';
    //   background: linear-gradient(
    //     0deg,
    //     #06082a 32.97%,
    //     #07173e 38.94%,
    //     #0a3766 52.51%,
    //     #0c5188 66.62%,
    //     #0e66a2 80.73%,
    //     #0f74b5 95.38%,
    //     #107dc0 110.57%,
    //     #1180c4 127.12%,
    //     #188dc8 155.89%,
    //     #2bafd5 209.34%,
    //     #31b9d9 222.37%,
    //     #39c0a9 259.81%,
    //     #44ca6e 302.68%
    //   );
    //   opacity: 0.7;
    // }

    .background-image {
      position: absolute;
      top: 0;
      right: 0;
      bottom: 0;
      left: 0;
    }

    display: flex;
    align-items: center;
    justify-content: flex-end;
    padding-bottom: 3rem;
    padding-left: 0.5rem;
    padding-right: 0.5rem;

    // position: absolute;
    // top: 0;
    // right: 0;
    // bottom: 0;
    // left: 0;
    // z-index: 2;
    // opacity: 1;

    & .welcome-message {
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      text-align: center;

      font-size: 2rem;
      font-weight: 500;
      color: white;
    }

    & .search-title {
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      margin-bottom: 0.5rem;
      text-align: center;

      font-size: 1rem;
      font-weight: 300;
      color: white;
    }

    .quick-action-box {
      display: flex;
      align-items: center;
      border-radius: 0.25rem;
      justify-content: space-between;
      color: white;
      margin-left: 0.5rem;
      margin-right: 0.5rem;
      margin-bottom: 0.5rem;

      width: 18.313rem;
      padding: 1rem;

      // & .action-container {

      //   & .action-title {
      //     font-size: 0.938rem;
      //   }

      //   & .action-sub-title {
      //     font-size: 0.688rem;
      //   }
      // }

      & .icon-container {
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 0.25rem;

        width: 3.25rem;
        height: 3.25rem;
        background: rgba(255, 255, 255, 0.2);
      }

      &.create-incident {
        background: var(--support-portal-action-incident);
        opacity: 0.9;
      }

      &.request-service {
        background: var(--support-portal-action-service);
        opacity: 0.9;
      }

      &.knowledge {
        background: var(--support-portal-action-knowledge);
        opacity: 0.9;
      }
    }
  }

  .box {
    display: flex;
    flex-direction: column;
    flex: 1;
    align-items: center;
    justify-content: center;

    height: 155px;

    .service-name {
      font-size: 14px;
      font-weight: 500;
      color: var(--page-text-color);
    }

    .service-category {
      color: var(--neutral-darker);

      font-size: 12px;
      font-weight: 400;
    }
  }

  .box-style {
    border-radius: 0.25rem;

    background: var(--page-background-color);
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  }

  .list-container {
    display: flex;
    flex: 1;
    min-width: 0;

    padding: 0.65rem 1.025rem;

    &.less-pedding {
      padding: 0.65rem 0.604rem !important;
    }
  }
}
</style>
