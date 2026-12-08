import BaseModule from '../baseModules'
import routes from './packages-routes'
import config from './config'

class PackagesModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default PackagesModule
