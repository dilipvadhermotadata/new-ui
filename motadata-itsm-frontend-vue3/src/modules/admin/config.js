export default {
  name: 'admin',
  translationKey: 'admin-module',
  routePrefix: 'admin',
  routeNamePrefix: 'admin',
  // The admin sidebar nav (admin-module-map.js) labels some sub-sections with keys that
  // ship inside another module's locale bundle, so they show the raw key on the hub until
  // the user first opens that module. Load those bundles alongside admin-module so the
  // labels resolve up front:
  //   • custom-rules-module — note_rules / dialog_rules / worklog (full-path keys)
  //   • patch-management-module — endpoint_group (Deployment Management sub-sections)
  // Not merged — the custom-rules labels reference the full `custom-rules-module.*` path,
  // so each bundle must stay its own top-level namespace.
  dependentTranslationKeys: [
    'custom-rules-module',
    'patch-management-module',
    'it-infrastructure-module',
  ],
}
