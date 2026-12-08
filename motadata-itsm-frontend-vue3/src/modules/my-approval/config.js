export default {
  name: 'my-approval',
  translationKey: 'my-approval-module',
  routePrefix: 'my-approval',
  routeNamePrefix: 'my-approval',
  // Mirrored asset/CI tabs call __t/__tc, which prefix this module's key, but their
  // labels ship in asset-module — merge folds them into this namespace so they resolve.
  dependentTranslationKeys: ['asset-module'],
  mergeDependentTranslationKeys: true,
}
