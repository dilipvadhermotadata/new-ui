class BaseModule {
  constructor(name, config = {}) {
    this.name = name
    this.config = config
    this.routes = config.routes || []
    this.translationKey = config.translationKey || name
  }
  getTranslationKey() {
    return this.translationKey
  }
  getDependentTranslationKeys() {
    return this.config.dependentTranslationKeys
  }

  isMergeDependentTranslationKeys() {
    return this.config.mergeDependentTranslationKeys
  }
  getName() {
    return this.name
  }

  getConfig() {
    return this.config
  }

  getRoutePrefix() {
    return this.config.routePrefix
  }
  getRouteNamePrefix() {
    return this.config.routeNamePrefix
  }

  getRoutes() {
    // Admin child modules have directRoutesAvailable: false — their routes
    // are included as children of /admin in admin-routes.js, not as top-level routes
    if (this.config.directRoutesAvailable === false) {
      return []
    }
    return this.routes
  }

  getRoute(routeName, routeArgs = {}) {
    return {
      name: `${this.getRouteNamePrefix()}${routeName ? `.${routeName}` : ''}`,
      ...routeArgs,
    }
  }
}

export default BaseModule
