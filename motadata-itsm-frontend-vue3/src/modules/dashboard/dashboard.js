import BaseModule from '../baseModules'
import Routes from './dashboard-routes.js'
import configs from './config'

class DashboardModule extends BaseModule {
  constructor(config = configs) {
    super(config.name, config)
    this.routes = Routes
  }
}

export default DashboardModule
