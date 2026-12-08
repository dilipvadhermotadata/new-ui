import BaseModule from '../baseModules'
import Routes from './service-catalog-routes.js'
import configs from './config'

class ServiceCatalogModule extends BaseModule {
  constructor(config = configs) {
    // eslint-disable-line no-useless-constructor
    super('service-catalog', config)
    this.routes = Routes
  }
}

export default ServiceCatalogModule
