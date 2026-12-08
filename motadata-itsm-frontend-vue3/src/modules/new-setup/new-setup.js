import BaseModule from '../baseModules'
import routes from './new-setup-routes'
import config from './config'

class ProductSetupModule extends BaseModule {
  constructor(moduleConfig = config) {
    super(moduleConfig.name, moduleConfig)
    this.routes = routes
  }
}

export default ProductSetupModule
