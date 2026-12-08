import BaseModule from '../baseModules'
import routes from './business-service-routes'
import config from './config'

class BusinessServiceModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default BusinessServiceModule
