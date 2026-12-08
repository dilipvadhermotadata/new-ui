import BaseModule from '../baseModules'
import routes from './project-routes'
import config from './config'

class ProjectModule extends BaseModule {
  constructor() {
    super('project', config)
    this.routes = routes
  }
}

export default ProjectModule
