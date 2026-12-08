import api from '@api'
import { transformAttachment, buildImageUrlFromRefFileName } from '@data/attachment'
import { getRootTranslator } from '@utils/get-module-translator'
import Moment from 'moment'
import { portalPublicOrAdminPrefix } from '@utils/portal-path'

const __rootT = getRootTranslator()

const transformBranding = (branding) => {
  return {
    id: branding.id,
    name: branding.name,
    logo: branding.logo ? [transformAttachment(branding.logo)] : undefined,
    darkThemeLogo: branding.darkThemeLogo
      ? [transformAttachment(branding.darkThemeLogo)]
      : undefined,
    email: branding.email,
    contactNumber: branding.contactNumber,
    technicianPortalTitle: branding.technicianPortalTitle,
    customerPortalTitle: branding.customerPortalTitle,
    loginScreenPreference: branding.loginScreenPreference,
    guestUserLandingPage: branding.guestUserLandingPage,
    technicianPortalLogoAlignment: branding.technicianPortalLogoAlignment || 'left',
    supportPortalLogoAlignment: branding.supportPortalLogoAlignment || 'left',
    // endpoint path is constant, so key the URL on refFileName or the browser keeps the old image
    ...(branding.logo
      ? { logoSrc: `/api/public/download/logo?v=${branding.logo.refFileName}` }
      : {}),
    ...(branding.darkThemeLogo
      ? {
          darkThemeLogoSrc: `/api/public/download/dark/theme/logo?v=${branding.darkThemeLogo.refFileName}`,
        }
      : {}),
    favicon: branding.favicon ? [transformAttachment(branding.favicon)] : undefined,
    ...(branding.favicon
      ? {
          faviconSrc: `/api/public/download/fevicon?v=${Moment().unix()}`,
        }
      : {}),
    themeColorPalette: branding.themeColorPalette ? JSON.parse(branding.themeColorPalette) : '',
    pagesCustomization: branding.pagesCustomization,
    greetingMessage: branding.greetingMessage,
    linkbackUrl: branding.linkbackUrl,
    supportPortalBackground: branding.supportPortalBackground
      ? [transformAttachment(branding.supportPortalBackground)]
      : undefined,
    ...(branding.supportPortalBackground
      ? {
          supportPortalBackgroundSrc: branding.supportPortalBackground.refFileName
            ? buildImageUrlFromRefFileName(branding.supportPortalBackground.refFileName)
            : undefined,
        }
      : {}),
    productSetupGuideBackground: branding.productSetupGuide
      ? [transformAttachment(branding.productSetupGuide)]
      : undefined,
    ...(branding.productSetupGuide
      ? {
          productSetupGuideBackgroundSrc: branding.productSetupGuide.refFileName
            ? buildImageUrlFromRefFileName(branding.productSetupGuide.refFileName)
            : undefined,
        }
      : {}),
    helpViewEnable: branding.helpViewEnable,
    helpViewType: branding.helpViewType || 'url',
    helpViewUrlLink: branding.helpViewUrlLink || '',
    helpViewAttachment: branding.helpViewAttachment
      ? [transformAttachment(branding.helpViewAttachment)]
      : undefined,
    helpViewEnableForTechnician: branding.helpViewEnableForTechnician,
    helpViewTypeForTechnician: branding.helpViewTypeForTechnician || 'url',
    helpViewUrlLinkForTechnician: branding.helpViewUrlLinkForTechnician || '',
    helpViewAttachmentForTechnician: branding.helpViewAttachmentForTechnician
      ? [transformAttachment(branding.helpViewAttachmentForTechnician)]
      : undefined,
    helpViewIconForTechnician: branding.helpViewIconForTechnician
      ? [transformAttachment(branding.helpViewIconForTechnician)]
      : undefined,
    ...(branding.helpViewIconForTechnician
      ? {
          helpViewIconForTechnicianSrc: branding.helpViewIconForTechnician.refFileName
            ? buildImageUrlFromRefFileName(branding.helpViewIconForTechnician.refFileName)
            : undefined,
        }
      : {}),
    helpViewIconForRequester: branding.helpViewIconForRequester
      ? [transformAttachment(branding.helpViewIconForRequester)]
      : undefined,
    ...(branding.helpViewIconForRequester
      ? {
          helpViewIconForRequesterSrc: branding.helpViewIconForRequester.refFileName
            ? buildImageUrlFromRefFileName(branding.helpViewIconForRequester.refFileName)
            : undefined,
        }
      : {}),
  }
}

const transformBrandingForServer = (branding) => {
  return {
    id: branding.id,
    name: branding.name,
    email: branding.email,
    contactNumber: branding.contactNumber,
    logo: branding.logo && branding.logo.length ? branding.logo[0] : undefined,
    darkThemeLogo:
      branding.darkThemeLogo && branding.darkThemeLogo.length
        ? branding.darkThemeLogo[0]
        : undefined,
    technicianPortalTitle: branding.technicianPortalTitle,
    customerPortalTitle: branding.customerPortalTitle,
    loginScreenPreference: branding.loginScreenPreference,
    guestUserLandingPage: branding.guestUserLandingPage,
    technicianPortalLogoAlignment: branding.technicianPortalLogoAlignment || 'left',
    supportPortalLogoAlignment: branding.supportPortalLogoAlignment || 'left',
    favicon: branding.favicon && branding.favicon.length ? branding.favicon[0] : undefined,
    themeColorPalette: branding.themeColorPalette ? JSON.stringify(branding.themeColorPalette) : '',
    pagesCustomization: branding.pagesCustomization,
    greetingMessage: branding.greetingMessage || '',
    linkbackUrl: branding.linkbackUrl,
    supportPortalBackground:
      branding.supportPortalBackground && branding.supportPortalBackground.length
        ? branding.supportPortalBackground[0]
        : {},
    productSetupGuide:
      branding.productSetupGuideBackground && branding.productSetupGuideBackground.length
        ? branding.productSetupGuideBackground[0]
        : {},
    helpViewEnable: branding.helpViewEnable,
    helpViewType: branding.helpViewType,
    helpViewUrlLink: branding.helpViewType === 'url' ? branding.helpViewUrlLink : '',
    helpViewAttachment:
      branding.helpViewType === 'attachment' ? branding.helpViewAttachment[0] : {},
    helpViewEnableForTechnician: branding.helpViewEnableForTechnician,
    helpViewTypeForTechnician: branding.helpViewTypeForTechnician,
    helpViewUrlLinkForTechnician:
      branding.helpViewTypeForTechnician === 'url' ? branding.helpViewUrlLinkForTechnician : '',
    helpViewAttachmentForTechnician:
      branding.helpViewTypeForTechnician === 'attachment'
        ? branding.helpViewAttachmentForTechnician[0]
        : {},
    helpViewIconForTechnician:
      branding.helpViewIconForTechnician && branding.helpViewIconForTechnician.length
        ? branding.helpViewIconForTechnician[0]
        : {},
    helpViewIconForRequester:
      branding.helpViewIconForRequester && branding.helpViewIconForRequester.length
        ? branding.helpViewIconForRequester[0]
        : {},
  }
}

export function getBrandingApi(params = {}) {
  return api
    .get(`${portalPublicOrAdminPrefix(false)}/branding`, {
      notify: false,
      params: params,
    })
    .then(transformBranding)
}

export function updateBrandingApi(data) {
  return api
    .patch('/branding', transformBrandingForServer(data.payload), {
      message: __rootT('updated_successfully', {
        resource: data.msg !== '' && data.msg !== undefined ? data.msg : __rootT('branding'),
      }),
    })
    .then(transformBranding)
}
