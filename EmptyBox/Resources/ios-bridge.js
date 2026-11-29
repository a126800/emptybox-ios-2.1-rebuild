/* iOS adapter; original APK resources are separately hash-verifiable. */
(() => {
  'use strict';
  if (window.IOSBridge) return;
  const pending = new Map(); let serial = 0;
  const state = { notifications: false, messages: [], lastChat: Date.now(), guard: true };
  let backgroundAt = 0, lastSpoken = '';
  function request(action, args = {}) {
    return new Promise((resolve, reject) => {
      const native = window.webkit?.messageHandlers?.emptybox;
      if (!native) { reject(new Error('此功能需要 iOS 应用原生桥接')); return; }
      const id = String(++serial);
      const timer = setTimeout(() => { pending.delete(id); reject(new Error('原生请求超时')); }, action === 'http' ? 190000 : 35000);
      pending.set(id, { resolve, reject, timer });
      try { native.postMessage({ id, action, args }); }
      catch (error) { clearTimeout(timer); pending.delete(id); reject(error); }
    });
  }
  function notify(action, args) { request(action, args).catch(error => toast(error.message)); }
  window.__iosReply = message => {
    const callback = pending.get(message.id); if (!callback) return;
    pending.delete(message.id); clearTimeout(callback.timer);
    if (message.error) callback.reject(new Error(message.error)); else callback.resolve(message.value);
  };
  function toast(message) {
    const el = document.getElementById('toast'); if (!el) return;
    el.textContent = message; el.hidden = false;
    clearTimeout(toast.timer); toast.timer = setTimeout(() => { el.hidden = true; }, 4500);
  }
  function flush() {
    try {
      if (typeof Store !== 'undefined') {
        localStorage.setItem('emptybox.daily.v3', JSON.stringify(Store.state));
        notify('proactive', { enabled: Store.settings().proactive !== false });
      }
    } catch (error) { toast('存档失败：' + error.message); }
  }
  function renderStatus() {
    const usage = document.getElementById('perm-status');
    if (usage) usage.textContent = '使用情况：iOS 未实现全机应用统计，不会生成虚假数据';
    const notif = document.getElementById('notif-status');
    if (notif) notif.textContent = '通知权限：' + (state.notifications ? '已开启' : '未开启');
    const guard = document.getElementById('guard-status');
    if (guard) guard.textContent = '状态：仅 App 内守护 · 不阻止其他 App · 无跨应用悬浮窗';
    const toggle = document.getElementById('btn-guard-toggle');
    if (toggle) toggle.textContent = '守护：App 内';
    const permission = document.getElementById('btn-guard-perm');
    if (permission) permission.textContent = '查看平台差异';
  }
  window.IOSBridge = { request, flush, renderStatus, toast };
  window.__iosResume = snapshot => {
    state.notifications = !!snapshot.notifications; state.messages.push(...(snapshot.pending || [])); renderStatus();
    if (document.readyState !== 'loading') document.dispatchEvent(new Event('visibilitychange'));
  };
  window.NativeHttp = {
    async post(url, headers, body) {
      const response = await request('http', { url, headers: JSON.parse(headers), body });
      if (response.status >= 200 && response.status < 300) return response.text;
      let detail = response.text;
      try { const data = JSON.parse(detail); detail = data.error && (data.error.message || data.error) || detail; } catch (_) {}
      return JSON.stringify({ error: { message: 'HTTP ' + response.status + ': ' + String(detail).slice(0, 600) } });
    }
  };
  window.NativeBridge = {
    appVersion: () => '2.1.0-ios', hasNotifications: () => state.notifications,
    requestNotifications: () => notify('notifications.request'), testNotification: () => notify('notifications.test'),
    syncContext: json => { notify('context', { json }); flush(); },
    takePendingMessages: () => JSON.stringify(state.messages.splice(0)),
    setProactive: enabled => notify('proactive', { enabled: !!enabled }),
    copyText: text => notify('clipboard', { text }), copyToClipboard: text => notify('clipboard', { text }),
    openUrl: url => notify('open', { url }), guardSetEnabled: enabled => { state.guard = !!enabled; },
    guardEnabled: () => state.guard, guardCanDraw: () => false,
    guardRequestOverlay: () => toast('iOS 版本没有跨应用悬浮窗，守护只在本 App 内生效'),
    guardNoteChat: () => { state.lastChat = Date.now(); dismissGuard(); },
    guardForceLock: () => showGuard(), guardTest: () => showGuard(), guardDismiss: () => dismissGuard(),
    guardDiag: () => JSON.stringify({ enabled: state.guard, locked: !!document.getElementById('ios-guard'), canDraw: false, usage: false, service: false, idle: Math.round((Date.now() - state.lastChat) / 1000) })
  };
  window.NativeUsage = {
    hasUsageAccess: () => false,
    usageToday: () => JSON.stringify({ granted: false, apps: [], total: 0, reason: 'not-implemented-on-ios' }),
    openUsageSettings: () => { throw new Error('此版本未实现 iOS 全机使用统计'); }
  };
  window.NativeVoice = {
    speak: (text, mode, pitch, rate, voice, key, url) => notify('speak', { text, mode, pitch, rate, voice, key, url }),
    stop: () => notify('stop')
  };
  function showGuard() {
    if (document.getElementById('ios-guard')) return;
    const overlay = document.createElement('div'); overlay.id = 'ios-guard';
    overlay.innerHTML = '<div class="ios-guard-card"><h2>回来了，就和我说句话</h2><p>这是 App 内的守护，不会阻止你使用其他应用。</p><button class="btn" id="ios-guard-chat">去聊天</button><button class="btn ghost" id="ios-guard-close">先返回</button></div>';
    document.body.appendChild(overlay);
    document.getElementById('ios-guard-chat').onclick = () => {
      dismissGuard();
      if (document.getElementById('screen-settings')?.classList.contains('active')) document.getElementById('btn-settings-back')?.click();
      if (window.__openPlace) window.__openPlace('load');
    };
    document.getElementById('ios-guard-close').onclick = dismissGuard;
  }
  function dismissGuard() { document.getElementById('ios-guard')?.remove(); state.lastChat = Date.now(); }
  document.addEventListener('click', event => {
    const target = event.target.closest && event.target.closest('button'); if (!target) return;
    if (['btn-perm-usage', 'btn-perm', 'btn-usage', 'btn-guard-toggle', 'btn-guard-perm', 'btn-guard-force', 'btn-guard-test'].includes(target.id)) {
      event.preventDefault(); event.stopImmediatePropagation();
      if (target.id === 'btn-guard-force' || target.id === 'btn-guard-test') showGuard();
      else if (target.id.startsWith('btn-guard')) toast('iOS 版本仅提供 App 内守护，跨应用锁定未实现');
      else toast('iOS 全机使用统计未实现，不会显示虚假授权');
      renderStatus();
    }
    if (target.id === 'btn-proactive') setTimeout(flush, 0);
  }, true);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { backgroundAt = Date.now(); flush(); }
    else if (backgroundAt && Date.now() - backgroundAt > 2000 && state.guard) { showGuard(); backgroundAt = 0; }
  });
  document.addEventListener('DOMContentLoaded', () => {
    renderStatus();
    const guardGroup = document.getElementById('btn-guard-toggle')?.closest('.group');
    if (guardGroup) {
      guardGroup.querySelector('h3').textContent = '守护（iOS App 内）';
      guardGroup.querySelector('.hint').textContent = '只在本 App 内显示守护对话，可以返回或去聊天，不会锁住系统、拦截其他 App 或显示跨应用悬浮窗。';
    }
    const proactiveGroup = document.getElementById('btn-proactive')?.closest('.group');
    if (proactiveGroup) proactiveGroup.querySelector('.hint').textContent = '9:00–23:00 间由 iOS 后台刷新尝试生成消息，唤醒时间由系统决定，不保证关闭 App 后固定频率触发，每日提醒在 20:00 本地发送。';
    const usageGroup = document.getElementById('btn-perm-usage')?.closest('.mem-item');
    if (usageGroup) usageGroup.querySelector('small').textContent = '此版本未实现 iOS 全机应用使用统计';
    const settings = document.querySelector('.settings-body');
    if (settings) {
      const group = document.createElement('div'); group.className = 'group';
      group.innerHTML = '<h3>iOS 语音</h3><p class="hint">系统朗读可离线使用，在线 TTS 的音色和接口需服务商实际支持，失败时使用系统朗读。</p><select id="ios-voice-mode" class="cg-select"><option value="off">关闭朗读</option><option value="system">系统朗读</option><option value="deepseek">服务商 TTS（未验证）</option></select>';
      settings.insertBefore(group, settings.firstChild);
      const select = document.getElementById('ios-voice-mode'); select.value = Store.settings().voiceMode || 'off';
      select.onchange = () => { Store.saveSettings({ voiceMode: select.value }); if (select.value === 'off') NativeVoice.stop(); };
    }
    const line = document.getElementById('line-text');
    if (line) new MutationObserver(() => {
      clearTimeout(window.__iosVoiceTimer);
      window.__iosVoiceTimer = setTimeout(() => {
        const text = line.textContent.trim(), mode = Store.settings().voiceMode || 'off';
        if (mode !== 'off' && text && text !== lastSpoken && document.getElementById('screen-chat').classList.contains('active')) {
          lastSpoken = text;
          const name = document.getElementById('chat-name').textContent;
          const character = Object.values(window.CHARACTERS).find(c => c.name === name) || window.CHARACTERS.load;
          Voice.speak(character, text);
        }
      }, 500);
    }).observe(line, { childList: true, subtree: true, characterData: true });
    if (window.visualViewport) {
      const resize = () => { const app = document.getElementById('app'); if (app) app.style.height = window.visualViewport.height + 'px'; };
      window.visualViewport.addEventListener('resize', resize); resize();
    }
  });
})();
