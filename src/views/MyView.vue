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
      <!-- 个人信息概览 -->
      <section class="profile-section animation-fade-in">
        <div class="profile-card">
          <div class="avatar-box">
            <span class="avatar-icon">
              <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
            </span>
          </div>
          <div class="profile-info">
            <h2 class="user-name">智能书包用户</h2>
            <p class="user-id">RFID 设备 ID: 29384BDX</p>
          </div>
          <div class="profile-action">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>
          </div>
        </div>
      </section>

      <!-- 快速功能选项 -->
      <section class="features-section">
        <div class="section-title-row">
          <h3>常规功能</h3>
        </div>
        <div class="features-grid">
          <div class="feature-item" @click="$router.push('/scan-logs')">
            <div class="feature-icon-box record">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></svg>
            </div>
            <span class="feature-label">扫描记录</span>
          </div>
          <div class="feature-item" @click="$router.push('/settings')">
            <div class="feature-icon-box settings">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z"></path></svg>
            </div>
            <span class="feature-label">全局设置</span>
          </div>
          <div class="feature-item">
            <div class="feature-icon-box about">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>
            </div>
            <span class="feature-label">关于 BagPal</span>
          </div>
          <div class="feature-item">
            <div class="feature-icon-box notify">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 01-3.46 0"></path></svg>
            </div>
            <span class="feature-label">消息通知</span>
          </div>
        </div>
      </section>

      <!-- 系统状态页脚 -->
      <section class="footer-status">
        <div class="status-row">
          <span>系统版本</span>
          <span>BagPal v1.0.4-Build</span>
        </div>
        <div class="status-row">
          <span>最后更新</span>
          <span>{{ lastUpdate }}</span>
        </div>
        <p class="copyright">BagPal - Smart Hardware Management Project</p>
      </section>
    </main>
  </div>
</template>

<script>
import { ref, onMounted } from 'vue'
import { useDateTime } from '../services/dateTimeService'

export default {
  name: 'MyView',
  setup() {
    const lastUpdate = ref('')
    const { currentDate, currentTime } = useDateTime()

    onMounted(() => {
      const now = new Date()
      lastUpdate.value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
    })

    return { lastUpdate, currentDate, currentTime }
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
}


.content { display: flex; flex-direction: column; gap: 40px; }

/* Profile Card */
.profile-card {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 24px;
  background: var(--bg-card);
  border-radius: 24px;
  box-shadow: 0 10px 30px rgba(0,0,0,0.03);
  border: 1px solid var(--border-color);
  transition: all 0.3s;
}



.avatar-box {
  width: 64px;
  height: 64px;
  background: var(--bg-page);
  border-radius: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: inset 0 0 0 1px var(--border-color);
  color: var(--text-muted);
}

.profile-info { flex: 1; }
.user-name { font-size: 20px; font-weight: 800; color: var(--text-main); margin: 0; }
.user-id { margin: 4px 0 0; font-size: 13px; color: var(--text-muted); font-weight: 600; }
.profile-action { color: #ddd; }

/* Features Section */
.section-title-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.section-title-row h3 { font-size: 17px; font-weight: 800; color: var(--text-main); margin: 0; }
.badge { background: var(--bg-card); color: var(--primary); border: 1px solid var(--border-color); padding: 2px 10px; border-radius: 20px; font-size: 10px; font-weight: 800; }

.features-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; }

.feature-item {
  background: var(--bg-card);
  padding: 20px;
  border-radius: 24px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  border: 1px solid var(--border-color);
  cursor: pointer;
  transition: all 0.3s;
}

.feature-item:hover {  border-color: var(--primary); box-shadow: 0 10px 20px rgba(255, 214, 0, 0.05); }

.feature-icon-box {
  width: 44px;
  height: 44px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-muted);
}

.feature-icon-box.record { background: var(--bg-page); color: #2196f3; }
.feature-icon-box.settings { background: var(--bg-page); color: #9e9e9e; }
.feature-icon-box.about { background: var(--bg-page); color: #ff9800; }
.feature-icon-box.notify { background: var(--bg-page); color: #e91e63; }

.feature-label { font-size: 13px; font-weight: 700; color: var(--text-main); }

/* Dev Section */
.dev-card { background: var(--bg-card); border-radius: 24px; border: 1px solid var(--border-color); overflow: hidden; }

.config-form { padding: 24px; border-bottom: 1px solid var(--border-color); }
.config-form h4 { font-size: 14px; font-weight: 800; color: var(--text-main); margin-bottom: 16px; }

.form-grid { display: flex; flex-direction: column; gap: 12px; margin-bottom: 16px; }
.form-grid input, .form-grid textarea { width: 100%; border: 1px solid var(--border-color); border-radius: 12px; padding: 12px; font-family: 'JetBrains Mono', monospace; font-size: 13px; background: var(--bg-page); color: var(--text-main); transition: all 0.2s; }
.form-grid input:focus, .form-grid textarea:focus { outline: none; border-color: var(--primary); background: var(--bg-card); box-shadow: 0 0 0 4px rgba(255, 214, 0, 0.1); }
.form-grid textarea { height: 100px; resize: none; }

.primary-btn { width: 100%; padding: 12px; border-radius: 12px; background: var(--primary); color: #000000; border: none; font-weight: 800; cursor: pointer; transition: all 0.2s; }
.primary-btn:hover:not(:disabled) {  box-shadow: 0 4px 12px rgba(255, 214, 0, 0.2); }
.primary-btn:disabled { opacity: 0.5; background: #eee; cursor: not-allowed; }

.config-list { padding: 24px; background: var(--bg-page); }
.config-list h4 { font-size: 14px; font-weight: 800; color: var(--text-main); margin-bottom: 16px; }

.data-items { display: flex; flex-direction: column; gap: 10px; }
.data-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  background: var(--bg-card);
  border-radius: 16px;
  border: 1px solid var(--border-color);
  transition: all 0.3s;
}

.data-item.active { border-color: var(--primary); background: var(--bg-page); box-shadow: 0 4px 15px var(--primary); }

.data-main { display: flex; align-items: center; gap: 12px; }
.data-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--border-color); }
.data-item.active .data-dot { background: var(--primary); box-shadow: 0 0 8px var(--primary); }

.data-name { font-size: 14px; font-weight: 800; color: var(--text-main); margin: 0; }
.data-time { font-size: 11px; color: var(--text-muted); margin: 2px 0 0; }

.data-actions { display: flex; align-items: center; gap: 8px; }
.select-chip { padding: 6px 14px; border-radius: 10px; border: 1px solid var(--border-color); background: var(--bg-card); font-size: 11px; font-weight: 900; color: var(--text-muted); cursor: pointer; transition: all 0.2s; }
.data-item.active .select-chip { background: var(--text-main); color: var(--bg-card); border-color: var(--text-main); }
.select-chip:hover:not(.active) { border-color: var(--primary); color: #000; background: var(--primary); }

.delete-icon { 
  width: 34px; height: 34px; 
  display: flex; align-items: center; justify-content: center; 
  border: none; 
  background: #000000; /* 高亮黑底 */
  color: #ffffff; 
  cursor: pointer; 
  border-radius: 10px; 
  transition: all 0.2s; 
}
.delete-icon:hover { background: #f44336; color: white; box-shadow: 0 4px 10px rgba(244, 67, 54, 0.3); }

.footer-status { margin-top: 20px; padding: 24px; text-align: center; border-top: 1px solid var(--border-color); }
.status-row { display: flex; justify-content: space-between; font-size: 13px; color: var(--text-muted); font-weight: 600; margin-bottom: 8px; }
.copyright { margin-top: 24px; font-size: 11px; color: #ccc; font-weight: 500; text-transform: uppercase; letter-spacing: 1px; }

@media (max-width: 600px) {
  .features-grid { gap: 12px; }
  .feature-item { padding: 16px; gap: 8px; border-radius: 20px; }
  .feature-icon-box { width: 38px; height: 38px; border-radius: 12px; }
  .feature-icon-box svg { width: 18px; height: 18px; }
  .feature-label { font-size: 12px; }
  .data-actions { width: 100%; justify-content: flex-end; }
}
</style>