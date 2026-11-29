/* iOS adapter; original APK resources are separately hash-verifiable. */
(() => {
  'use strict';
  if (window.IOSBridge) return;
  const pending = new Map(); let serial = 0;
  const state = { notifications: false, messages: [] };
  let lastSpoken = '';
  let layoutHeight = 0, keyboardHeight = 0, chatFocused = false;
  function request(action, args = {}) {
    return new Promise((resolve, reject) => {
      const native = window.webkit?.messageHandlers?.emptybox;
      if (!native) { reject(new Error('此功能需要 iOS 应用原生桥接')); return; }
      const id = String(++serial);
      const timer = setTimeout(() => { pending.delete(id); reject(new Error('原生请求超时')); }, ['http','http.request'].includes(action) ? 190000 : action==='speech.transcribe' ? 95000 : action==='document.share' ? 300000 : 35000);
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

  }
  window.IOSBridge = { request, flush, renderStatus, toast, layoutMetrics };
  if (window.__IOS_COMPANION_HOST__ || location.pathname.includes('/Companion/')) return;
  window.__iosImportState = imported => {
    try {
      if (!imported || typeof imported !== 'object') return;
      const state=Store.state;
      Object.keys(state).forEach(key=>delete state[key]);Object.assign(state,imported);
      localStorage.setItem('emptybox.daily.v3',JSON.stringify(state));
      Store.touch();if(window.__backHandler)window.__backHandler();
      document.dispatchEvent(new Event('visibilitychange'));
    }catch(error){toast('同步扩展数据失败：'+error.message);}
  };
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
    appVersion: () => '2.3.0-ios', hasNotifications: () => state.notifications,
    requestNotifications: () => notify('notifications.request'), testNotification: () => notify('notifications.test'),
    syncContext: json => { notify('context', { json }); flush(); },
    takePendingMessages: () => JSON.stringify(state.messages.splice(0)),
    setProactive: enabled => notify('proactive', { enabled: !!enabled }),
    copyText: text => notify('clipboard', { text }), copyToClipboard: text => notify('clipboard', { text }),
    openUrl: url => notify('open', { url })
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
  document.addEventListener('click', event => {
    const target = event.target.closest && event.target.closest('button'); if (!target) return;
    if (['btn-perm-usage', 'btn-perm', 'btn-usage'].includes(target.id)) {
      event.preventDefault(); event.stopImmediatePropagation();
      toast('iOS 全机使用统计未实现'); renderStatus();
    }
    if (target.id === 'btn-proactive') setTimeout(flush, 0);
  }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });

  function layoutMetrics() {
    const rect = selector => {
      const node = document.querySelector(selector); if (!node) return null;
      const r = node.getBoundingClientRect(); return { x:r.x, y:r.y, width:r.width, height:r.height, bottom:r.bottom };
    };
    return { layoutHeight, keyboardHeight, chatFocused, scrollY:window.scrollY, viewportTop:window.visualViewport?.offsetTop || 0,
      sprite:rect('#sprite'), stage:rect('#screen-chat .stage'), input:rect('#input'), sheet:rect('#sheet') };
  }
  function applyKeyboardGeometry() {
    if (!layoutHeight) layoutHeight = Math.max(document.documentElement.clientHeight, window.innerHeight);
    const root = document.documentElement;
    root.style.setProperty('--ios-layout-height', layoutHeight + 'px');
    root.style.setProperty('--ios-keyboard-height', keyboardHeight + 'px');
    root.style.setProperty('--ios-visible-height', Math.max(0, layoutHeight - keyboardHeight) + 'px');
    root.classList.toggle('ios-chat-keyboard', chatFocused && keyboardHeight > 1);
    if (chatFocused) window.scrollTo(0, 0);
  }
  window.__iosKeyboard = snapshot => {
    const height = Number(snapshot.layoutHeight);
    if (Number.isFinite(height) && height > 0) layoutHeight = height;
    keyboardHeight = Math.max(0, Math.min(layoutHeight, Number(snapshot.height) || 0));
    applyKeyboardGeometry();
  };
  function setupKeyboard() {
    applyKeyboardGeometry();
    const input = document.getElementById('input');
    input.setAttribute('aria-label', '聊天输入');
    input.addEventListener('focus', () => {
      chatFocused = true; applyKeyboardGeometry();
      notify('keyboard.focus', { focused:true });
    });
    input.addEventListener('blur', () => {
      chatFocused = false; applyKeyboardGeometry();
      notify('keyboard.focus', { focused:false });
      window.scrollTo(0, 0);
    });
    const done = document.createElement('button');
    done.id = 'ios-keyboard-done'; done.type = 'button'; done.className = 'icon-btn';
    done.setAttribute('aria-label', '收起键盘'); done.textContent = '⌄';
    done.addEventListener('pointerdown', e => e.preventDefault());
    done.onclick = () => input.blur();
    document.getElementById('composer').appendChild(done);
    const line = document.getElementById('line-view');
    line.setAttribute('role', 'button'); line.setAttribute('aria-label', '继续对话');
    const name = document.getElementById('chat-name');
    const updateAlt = () => { document.getElementById('sprite').alt = name.textContent + '立绘'; };
    new MutationObserver(updateAlt).observe(name, { childList:true,subtree:true,characterData:true }); updateAlt();
    window.addEventListener('resize', () => {
      if (!chatFocused && keyboardHeight === 0) {
        layoutHeight = Math.max(document.documentElement.clientHeight, window.innerHeight); applyKeyboardGeometry();
      }
    });
    if (window.__EMPTYBOX_UI_TEST__) {
      const style = document.createElement('style');
      style.textContent = '* { animation:none!important;transition:none!important; }'; document.head.appendChild(style);
    }
  }
  document.addEventListener('DOMContentLoaded', () => {
    renderStatus();
    const home=document.getElementById('screen-home');
    if(home){
      const entry=document.createElement('div');entry.className='companion-entries';
      for(const [route,label]of [['home','陪伴功能'],['date','约会'],['moments','朋友圈'],['group','三人群'],['sleep','睡眠陪伴'],['listen','一起听歌']]){
        const button=document.createElement('button');button.type='button';button.className='btn';button.textContent=label;
        button.dataset.companion=route;button.onclick=()=>{flush();notify('companion.open',{route});};entry.appendChild(button);
      }
      home.insertBefore(entry,home.querySelector('.home-foot'));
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
    setupKeyboard();
  });
})();
