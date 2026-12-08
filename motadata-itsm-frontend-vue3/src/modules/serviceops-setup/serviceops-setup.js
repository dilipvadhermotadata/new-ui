import BaseModule from '../baseModules'
import Routes from './routes/routes'
import configs from './config'

class ServiceOpsSetupModule extends BaseModule {
  constructor(config = configs) {
    super(config.name, config)
    this.routes = Routes
  }
}

export default ServiceOpsSetupModule
