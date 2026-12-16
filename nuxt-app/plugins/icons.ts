import {FontAwesomeIcon} from '@fortawesome/vue-fontawesome'
import {library,config} from '@fortawesome/fontawesome-svg-core'
import {faChartPie,faUsers,faBox,faCartShopping,faFileInvoice,faListCheck,faFolderOpen,faPlug,faArrowRightFromBracket,faBars,faPlus,faDownload,faMagnifyingGlass,faBullseye,faTableColumns,faComments,faBell,faMoon,faSun} from '@fortawesome/free-solid-svg-icons'
import '@fortawesome/fontawesome-svg-core/styles.css'
config.autoAddCss=false
library.add(faChartPie,faUsers,faBox,faCartShopping,faFileInvoice,faListCheck,faFolderOpen,faPlug,faArrowRightFromBracket,faBars,faPlus,faDownload,faMagnifyingGlass,faBullseye,faTableColumns,faComments,faBell,faMoon,faSun)
export default defineNuxtPlugin(app=>{app.vueApp.component('FaIcon',FontAwesomeIcon)})
