<template>
  <div class="page-container">
    <div class="header">
      <div class="header-main">
        <div class="header-left">
          <h1 class="brand">BagPal</h1>
          <p class="tagline">你的智能书包管家</p>
        </div>
        <div class="header-right">
          <div class="time-box">
            <p class="current-time">{{ currentTime }}</p>
            <p class="current-date">{{ currentDate }}</p>
          </div>
        </div>
      </div>
    </div>
    
    <main class="content">


      <div class="hub-grid">
        <router-link to="/tag-management/tags" class="hub-card tag-hub">
          <div class="card-icon">
            <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z"></path><line x1="7" y1="7" x2="7.01" y2="7"></line></svg>
          </div>
          <div class="card-info">
            <h3>标签管理</h3>
            <p>登记、解绑硬件 RFID 标签</p>
          </div>
          <div class="card-arrow">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>
          </div>
        </router-link>
          
        <router-link to="/tag-management/devices" class="hub-card device-hub">
          <div class="card-icon">
            <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"></rect><line x1="12" y1="18" x2="12.01" y2="18"></line></svg>
          </div>
          <div class="card-info">
            <h3>设备管理</h3>
            <p>管理您的智能书包及相关底座</p>
          </div>
          <div class="card-arrow">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>
          </div>
        </router-link>
      </div>

      <!-- 快速提示或统计 -->
      <section class="info-section">
        <div class="info-card">
          <span class="info-icon">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9.663 17h4.674M12 3v1m8 8h-1M3 12h1m3.364-4.636l-.707-.707m12.728 12.728l-.707-.707M6.364 17.636l-.707.707M17.636 6.364l-.707.707M12 18a6 6 0 100-12 6 6 0 000 12z"></path></svg>
          </span>
          <p>提示：确保标签与设备绑定后，即可实现实时物品追踪。</p>
        </div>
      </section>
    </main>
  </div>
</template>

<script>
import { onMounted } from 'vue'
import { useDateTime } from '../services/dateTimeService'

export default {
  name: 'TagManagementView',
  setup() {
    const { currentDate, currentTime } = useDateTime()

    onMounted(() => {
    })

    return {
      currentDate,
      currentTime
    }
  }
}
</script>

<style scoped>
.page-container {
  width: 100%;
  margin: 0 auto;
  padding: 32px 24px 80px 24px;
  background-color: var(--bg-card);
  flex: 1;
  min-height: 0;
  font-family: 'Outfit', -apple-system, sans-serif;
}


.content {
  display: flex;
  flex-direction: column;
  gap: 32px;
}



.hub-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 20px;
}

.hub-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 24px;
  background: var(--bg-card);
  border-radius: 24px;
  text-decoration: none;
  border: 1px solid var(--border-color);
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 4px 20px rgba(0,0,0,0.02);
}

.hub-card:hover {
  border-color: var(--primary);
  box-shadow: 0 12px 30px rgba(255, 214, 0, 0.1);
}



.card-icon {
  width: 44px;
  height: 44px;
  background: transparent;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--primary);
}

.card-info {
  flex: 1;
}

.card-info h3 {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
  color: var(--text-main);
}

.card-info p {
  margin: 6px 0 0;
  font-size: 14px;
  color: var(--text-muted);
}

.card-arrow {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #ddd;
  transition: all 0.3s;
}

.hub-card:hover .card-arrow {
  color: var(--primary);
  transform: translateX(4px);
}

.info-section {
  margin-top: 20px;
}

.info-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 20px;
  background: var(--bg-page);
  border-radius: 16px;
  border: 1px solid var(--border-color);
}

.info-card p {
  margin: 0;
  font-size: 13px;
  color: var(--text-muted);
  font-weight: 500;
}

@media (min-width: 600px) {
  .hub-grid { grid-template-columns: 1fr 1fr; }
  .hub-card { flex-direction: column; text-align: center; }
  .card-info { margin-top: 10px; }
}
</style>