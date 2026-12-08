import BaseModule from '../baseModules'
import routes from './project-management-routes'
import config from './config'

class ProjectManagementModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default ProjectManagementModule
