/* Empty Box companion - Android background runner.
   Runs in Capacitor Background Runner (no DOM, no localStorage).
   The web UI writes the profile/API key into CapacitorKV and reads queued
   messages back when the app is opened again. */

const CONFIG_KEY = "emptybox_bg_config_v1";
const PENDING_KEY = "emptybox_bg_pending_v1";

function readJson(key, fallback) {
  try {
    const value = CapacitorKV.get(key);
    if (!value || !value.value) return fallback;
    return JSON.parse(value.value);
  } catch (e) {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    CapacitorKV.set(key, JSON.stringify(value));
  } catch (e) {}
}

addEventListener("emptyboxSave", (resolve, reject, args) => {
  try {
    writeJson(CONFIG_KEY, args || {});
    resolve();
  } catch (e) {
    reject(e);
  }
});

addEventListener("emptyboxRead", (resolve, reject) => {
  try {
    const pending = readJson(PENDING_KEY, []);
    writeJson(PENDING_KEY, []);
    resolve(pending);
  } catch (e) {
    reject(e);
  }
});

function buildPrompt(config, index, total) {
  let prompt =
    "（她现在没有看着屏幕。你主动发一条消息给她，1-2 句，像你突然想起她。";
  if (total > 1) {
    prompt += "这是连续 " + total + " 条里的第 " + (index + 1) +
      " 条，要和另外几条不一样；不要写编号，不要说“第一条/第二条”。";
  }
  if (config.listenActive) {
    prompt += "她正在和你一起听《" + String(config.listenTitle || "一首歌").slice(0, 60) +
      "》，耳机一人一只。可以说一句和这首歌、和一起听有关的话。";
  }
  prompt += "不要解释定时任务，不要问“在不在”，不要每句都道歉。只输出台词。）";
  return prompt;
}

async function generateOne(config, index, total) {
  const system = String(config.system || "");
  const body = {
    model: config.model || "deepseek-chat",
    messages: [
      { role: "system", content: system },
      { role: "user", content: buildPrompt(config, index, total) },
    ],
    temperature: 0.95,
    max_tokens: 180,
  };
  const res = await fetch(config.endpoint || "https://api.deepseek.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer " + config.apiKey,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) return "";
  const data = await res.json();
  let text = String(
    (data && data.choices && data.choices[0] && data.choices[0].message &&
      data.choices[0].message.content) || ""
  ).trim();
  text = text.replace(/\[\s*(emotion|action|narrate|scene|outfit)\s*:[^\]]*\]/gi, "").trim();
  return text;
}

async function notifyOne(config, text, at) {
  const character = config.character || "load";
  const title = config.displayName || "Load";
  const pending = readJson(PENDING_KEY, []);
  pending.push({ character, text, ts: Date.now() });
  writeJson(PENDING_KEY, pending.slice(-30));

  const notification = {
    id: Math.floor(Date.now() / 1000) % 2000000000 + Math.floor(Math.random() * 1000),
    title,
    body: text,
    autoCancel: true,
    extra: { character, text },
    schedule: { at: at, allowWhileIdle: true },
  };
  try {
    await CapacitorNotifications.schedule([notification]);
  } catch (e) {
    try {
      delete notification.schedule;
      await CapacitorNotifications.schedule([notification]);
    } catch (e2) {}
  }
}

addEventListener("emptyboxTick", async (resolve, reject) => {
  try {
    const config = readJson(CONFIG_KEY, {});
    if (!config || !config.enabled || !config.apiKey) {
      resolve();
      return;
    }

    let active = false;
    try {
      const state = CapacitorApp.getState();
      active = Boolean(state && state.isActive);
    } catch (e) {}
    if (active) {
      resolve();
      return;
    }

    // WorkManager cannot run more often than every 15 minutes.  In high
    // frequency mode we generate 3 short messages per tick and ask Android to
    // deliver them 5 minutes apart.  This is still battery-friendly, but the
    // model/API usage is roughly 3x.
    const total = config.burst ? 3 : 1;
    const intervalMs = 5 * 60 * 1000;
    for (let index = 0; index < total; index++) {
      let text = "";
      try {
        text = await generateOne(config, index, total);
      } catch (e) {
        text = "";
      }
      if (!text) continue;
      const at = new Date(Date.now() + (index === 0 ? 2000 : index * intervalMs));
      await notifyOne(config, text, at);
    }
    resolve();
  } catch (e) {
    reject(e);
  }
});
