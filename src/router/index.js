import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import TagManagementView from '../views/TagManagementView.vue'
import TagManagementPage from '../views/TagManagementPage.vue'
import DeviceManagementPage from '../views/DeviceManagementPage.vue'
import DeviceDetailView from '../views/DeviceDetailView.vue'
import MyView from '../views/MyView.vue'

const routes = [
  {
    path: '/',
    name: 'home',
    component: HomeView
  },
  {
    path: '/tag-management',
    name: 'tag-management',
    component: TagManagementView
  },
  {
    path: '/tag-management/tags',
    name: 'tag-management-page',
    component: TagManagementPage
  },
  {
    path: '/tag-management/devices',
    name: 'device-management-page',
    component: DeviceManagementPage
  },
  {
    path: '/tag-management/devices/:deviceId',
    name: 'device-detail',
    component: DeviceDetailView,
    props: true
  },
  {
    path: '/schedule',
    name: 'schedule',
    component: () => import('../views/ScheduleView.vue')
  },
  {
    path: '/add-schedule',
    name: 'add-schedule',
    component: () => import('../views/AddScheduleView.vue')
  },
  {
    path: '/edit-schedule/:id',
    name: 'edit-schedule',
    component: () => import('../views/AddScheduleView.vue')
  },
  {
    path: '/my',
    name: 'my',
    component: MyView
  },
  {
    path: '/ai-assistant',
    name: 'ai-assistant',
    component: () => import('../views/AiAssistantView.vue')
  },
  {
    path: '/scan-logs',
    name: 'scan-logs',
    component: () => import('../views/ScanLogView.vue')
  },
  {
    path: '/settings',
    name: 'settings',
    component: () => import('../views/SettingsView.vue')
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router
