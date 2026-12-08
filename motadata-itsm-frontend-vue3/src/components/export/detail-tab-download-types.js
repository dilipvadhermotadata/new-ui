// Mirrors the backend DetailTabDownloadType registry. A new downloadable detail tab is one
// entry here plus one <DetailTabDownloadButton> usage — nothing else in the FE changes.
export const DETAIL_TAB_DOWNLOAD = Object.freeze({
  SW_ASSET_INSTALLATION: 'sw_asset_installation',
  HW_ASSET_SOFTWARE: 'hw_asset_software',
  HW_ASSET_USER: 'hw_asset_user',
  LICENSE_ASSET_ALLOCATION: 'license_asset_allocation',
  LICENSE_USER_ALLOCATION: 'license_user_allocation',
  CONTRACT_CHILD: 'contract_child',
  CONTRACT_RENEWAL: 'contract_renewal',
})

export const DETAIL_TAB_DOWNLOAD_REQUEST_TYPE = 'DetailTabDownloadDataRest'
