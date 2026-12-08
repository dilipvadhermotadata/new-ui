import BaseModule from '../baseModules'
import routes from './remote-deployment-routes'
import config from './config'

class RemoteDeploymentModule extends BaseModule {
  constructor() {
    super('remote-deployment', config)
    this.routes = routes
  }
}

export default RemoteDeploymentModule
