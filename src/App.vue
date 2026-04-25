<template>
  <div class="app-shell">
    <div class="app-container">
      <main class="main-content">
        <router-view v-slot="{ Component }">
          <keep-alive>
            <component :is="Component" />
          </keep-alive>
        </router-view>
      </main>
      
      <nav class="bottom-nav">
        <router-link to="/" class="nav-item" :class="{ active: isActive('home') }">
          <div class="nav-icon">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>
          </div>
          <span class="nav-text">首页</span>
        </router-link>



        <router-link to="/ai-assistant" class="nav-ai-btn">
          <div class="ai-btn-inner">
            <span class="ai-face">@_@</span>
          </div>
        </router-link>
        


        <router-link to="/my" class="nav-item" :class="{ active: isActive('my') }">
          <div class="nav-icon">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
          </div>
          <span class="nav-text">我的</span>
        </router-link>
      </nav>
    </div>
  </div>
</template>

<script>
import { useRoute, useRouter } from 'vue-router'
import { onMounted } from 'vue'
import { App } from '@capacitor/app'

export default {
  name: 'App',
  setup() {
    const route = useRoute()

    const router = useRouter()

    onMounted(() => {
      // 监听硬件返回键（包括安卓物理键和手势返回）
      App.addListener('backButton', ({ canGoBack }) => {
        if (canGoBack) {
          router.back()
        } else {
          // 如果已经在首页无法后退，可以选择退出应用
          // App.exitApp()
        }
      })
    })

    const isActive = (module) => {
      const path = route.path
      if (module === 'home') return path === '/'
      if (module === 'manage') return path.startsWith('/tag-management')
      if (module === 'schedule') return path.startsWith('/schedule') || path.startsWith('/add-schedule') || path.startsWith('/edit-schedule')
      if (module === 'my') return path.startsWith('/my')
      return false
    }

    return { isActive }
  }
}
</script>

<style scoped>
.app-shell {
  background-color: var(--bg-page);
  height: 100vh;
  display: flex;
  justify-content: center;
  overflow: hidden;
}

.app-container {
  width: 100%;
  max-width: 100%;
  background-color: var(--bg-card);
  height: 100%;
  box-shadow: none;
  display: flex;
  flex-direction: column;
  position: relative;
}

.main-content {
  width: 100%;
  flex: 1;
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
}

.bottom-nav {
  position: fixed;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  width: 50%; /* Screen half width */
  height: 68px;
  background: var(--nav-bg);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border-radius: 24px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.08);
  display: flex;
  justify-content: space-around;
  align-items: center;
  z-index: 1000;
  border: 1px solid var(--border-color);
  padding: 0 8px;
}

.nav-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-decoration: none;
  color: var(--text-muted);
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  padding: 8px;
  border-radius: 16px;
  flex: 1;
  gap: 2px;
}

.nav-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.3s;
}

.nav-text {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.3px;
}

.nav-item:hover {
  color: var(--text-main);
}

.nav-item.active {
  color: var(--text-main); /* 高亮时属性文字颜色跟随主题 */
}

.nav-item.active .nav-icon {
  
}

.nav-item.active .nav-text {
  color: var(--primary); /* 仅文字使用明黄色 */
}

/* On mobile, take full width */
@media (max-width: 768px) {
  .app-container {
    width: 100%;
    max-width: 100%;
    box-shadow: none;
  }
  .bottom-nav {
    width: 50%;
    bottom: 12px;
  }
}

.nav-ai-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-decoration: none;
  position: relative;
  top: -12px;
  z-index: 1001;
}

.ai-btn-inner {
  width: 64px;
  height: 64px;
  background: var(--primary);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #000;
  box-shadow: 0 4px 20px var(--primary);
  border: 4px solid var(--bg-card);
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.ai-face {
  font-size: 20px;
  font-weight: 900;
  letter-spacing: -1px;
}

.nav-ai-btn:hover .ai-btn-inner {
  transform: scale(1.1);
  box-shadow: 0 8px 30px var(--primary);
}
</style>

<style>
/* Global Overrides for Uniformity */
:root {
  /* These are now mostly handled in style.css, keeping only structural variables here */
  --danger: #f44336;
  --danger-light: #fdf2f2;
  --card-radius: 24px;
}

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
  -webkit-tap-highlight-color: transparent;
}

body {
  font-family: 'Outfit', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
  background-color: var(--bg-page);
  color: var(--text-main);
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}

/* Force all pages to match full container natively rather than 420px */
html, body, #app {
  height: 100%;
  overflow: hidden; /* Prevent whole body bouncing/rubber-banding */
  width: 100%;
}

.page-container {
  width: 100% !important;
  max-width: 100% !important;
  height: 100% !important;
  margin: 0 !important;
  padding: 0 !important;
  background-color: var(--bg-card) !important;
  box-sizing: border-box !important;
  display: flex !important;
  flex-direction: column !important;
  overflow: hidden !important; /* Stop container from scrolling */
}

/* --- Global Header Design System --- */
.header {
  flex-shrink: 0 !important;
  position: sticky !important;
  top: 0 !important;
  z-index: 100;
  background-color: var(--bg-card);
  /* Reset margins - Container already has 0 padding */
  margin: 0 !important;
  padding: 20px 16px 12px 16px !important;
  display: flex !important;
  transition: all 0.3s ease;
  width: 100% !important;
  box-sizing: border-box !important;
}

/* Main Page Layout: Logo + Time (Column) */
.header:has(.header-right) {
  flex-direction: column !important;
  gap: 12px !important;
}

/* Secondary Page Layout: Back Button + Title (Row) */
.header:has(.back-btn) {
  flex-direction: row !important;
  justify-content: space-between !important;
  align-items: center !important;
  border-bottom: 1px solid var(--border-color);
}

/* Device detail header: preserve column layout for title + id badge */
.header:has(.back-btn) .device-title {
  display: flex !important;
  flex-direction: column !important;
  align-items: center !important;
  gap: 4px !important;
  flex: 1 !important;
  min-width: 0 !important;
}

.header-main {
  width: 100% !important;
  display: flex !important;
  justify-content: space-between !important;
  align-items: center !important;
  gap: 12px !important;
}

.header-left {
  text-align: left !important;
  display: flex !important;
  flex-direction: column !important;
  justify-content: center !important;
}

.brand {
  font-size: 32px !important;
  font-weight: 900 !important;
  color: var(--text-main) !important;
  margin: 0 !important;
  letter-spacing: -0.5px !important;
  line-height: 1.2 !important;
}

.tagline {
  margin: 4px 0 0 !important;
  font-size: 14px !important;
  color: var(--text-muted) !important;
  font-weight: 500 !important;
  line-height: 1 !important;
}

.header-right {
  display: flex !important;
  align-items: center !important;
}

.time-box {
  text-align: right !important;
  background: var(--bg-card) !important;
  padding: 10px 16px !important;
  border-radius: 16px !important;
  box-shadow: 0 4px 15px rgba(0,0,0,0.03) !important;
  border: 1px solid var(--border-color) !important;
  display: flex !important;
  flex-direction: column !important;
  justify-content: center !important;
  min-width: 100px !important;
}

.current-time {
  font-size: 20px !important;
  font-weight: 800 !important;
  color: var(--text-main) !important;
  margin: 0 !important;
  line-height: 1 !important;
}

.current-date {
  font-size: 11px !important;
  color: var(--text-muted) !important;
  margin: 4px 0 0 !important;
  font-weight: 600 !important;
  line-height: 1 !important;
  white-space: nowrap !important;
}

/* Force content layout */
.content {
  flex: 1 !important;
  overflow-y: auto !important;
  overflow-x: hidden !important;
  overscroll-behavior-y: contain !important;
  margin: 0 !important;
  padding: 8px 16px 120px 16px !important;
  -webkit-overflow-scrolling: touch !important;
}

::-webkit-scrollbar {
  width: 0px;
  background: transparent;
}

.animation-fade-in {
  animation: fadeIn 0.5s ease forwards;
}

@keyframes fadeIn {
  from { opacity: 0;  }
  to { opacity: 1; transform: translateY(0); }
}

/* Secondary Page Specific Header Elements */
.back-btn {
  display: flex !important;
  align-items: center !important;
  gap: 8px !important;
  padding: 8px 12px 8px 0 !important;
  background: transparent !important;
  border: none !important;
  color: var(--text-muted) !important;
  font-size: 15px !important;
  font-weight: 700 !important;
  cursor: pointer !important;
  transition: all 0.2s !important;
}

.back-btn:hover {
  color: var(--text-main) !important;
  transform: translateX(-2px) !important;
}

.page-title {
  font-size: 20px !important;
  font-weight: 800 !important;
  color: var(--text-main) !important;
  margin: 0 !important;
  position: absolute !important;
  left: 50% !important;
  transform: translateX(-50%) !important;
  white-space: nowrap !important;
}

.header-action {
  width: 60px !important;
  flex-shrink: 0 !important;
}
</style>