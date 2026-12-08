import BaseModule from '../baseModules'
import routes from './os-deployment-routes'
import config from './config'

class OsDeploymentModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default OsDeploymentModule
