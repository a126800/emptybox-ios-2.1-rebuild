/* 语音：系统 TTS（离线）/ DeepSeek TTS（在线，更自然） */
const Voice = (() => {
  const MODES = ['off', 'deepseek', 'system'];

  function mode() {
    const m = Store.settings().voiceMode;
    return MODES.indexOf(m) >= 0 ? m : 'deepseek';
  }

  function available() {
    return !!(window.NativeVoice && (mode() !== 'off'));
  }

  function ttsUrl() {
    const base = (Store.settings().base || '').trim().replace(/\/+$/, '');
    return base ? base + '/tools/tts' : '';
  }

  function clean(text) {
    return String(text || '')
      .replace(/（[^）]*）/g, '')
      .replace(/\([^)]*\)/g, '')
      .replace(/[*_~`#]/g, '')
      .replace(/\[[^\]]*\]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function speak(c, text) {
    if (!available()) return false;
    const t = clean(text);
    if (!t) return false;
    const v = c.voice || {};
    const s = Store.settings();
    try {
      if (window.NativeVoice.stop) window.NativeVoice.stop();
      window.NativeVoice.speak(t, mode(), v.pitch || 1, v.rate || 1, v.voiceId || 'tide', s.key || '', ttsUrl());
      if (window.__voiceStart) window.__voiceStart();
      return true;
    } catch (e) {
      return false;
    }
  }

  function stop() {
    try {
      if (window.NativeVoice && window.NativeVoice.stop) window.NativeVoice.stop();
    } catch (e) {}
    if (window.__voiceEnd) window.__voiceEnd();
  }

  window.__onSpeakEnd = function () {
    if (window.__voiceEnd) window.__voiceEnd();
  };

  return { speak, stop, mode, available, MODES };
})();
