import { useBrandingStore } from './brandingStore'
import { storeToRefs } from 'pinia'

// Usage: const brandingStore = useBrandingStore()
// Access state: brandingStore.branding
// Access getters: brandingStore.logo, brandingStore.darkThemeLogo, etc.
// Call actions: brandingStore.fetch(), brandingStore.updateBranding(), brandingStore.init(), brandingStore.destroy()

export const useBrandingComputed = () => {
  const store = useBrandingStore()
  const {
    logo: motadataCompanyLogo,
    favicon: companyFavicon,
    darkThemeLogo,
    supportPortalBackground,
    productSetupGuideBackground,
    linkbackUrl,
    guestUserLandingPage,
    technicianPortalLogoAlignment,
    supportPortalLogoAlignment,
  } = storeToRefs(store)

  return {
    branding: store.branding,
    motadataCompanyLogo,
    companyFavicon,
    darkThemeLogo,
    supportPortalBackground,
    productSetupGuideBackground,
    linkbackUrl,
    guestUserLandingPage,
    technicianPortalLogoAlignment,
    supportPortalLogoAlignment,
  }
}

export const useBrandingMethods = () => {
  const store = useBrandingStore()

  return {
    updateBranding: store.updateBranding,
    fetchBranding: store.fetch,
  }
}

// Legacy exports for backward compatibility
export const BrandingComputed = useBrandingComputed
export const BrandingMethods = useBrandingMethods

export { useBrandingStore }
