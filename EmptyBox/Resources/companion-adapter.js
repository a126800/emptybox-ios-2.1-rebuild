/* Capacitor-web feature reuse, backed by the existing daily.v3 data and Swift services. */
(() => {
  'use strict';
  if (!location.pathname.includes('/Companion/')) return;
  if (window.IOSCompanion) return;
  window.__companionErrors=[];
  window.addEventListener('error',e=>window.__companionErrors.push(e.message));
  window.addEventListener('unhandledrejection',e=>window.__companionErrors.push(String(e.reason?.message||e.reason)));
  const rawGet = Storage.prototype.getItem, rawSet = Storage.prototype.setItem, rawRemove = Storage.prototype.removeItem;
  const CANONICAL = 'emptybox.daily.v3';
  const IDS = {load:'load',zj:'zuo',lc:'lin'};
  const read = () => { try{return JSON.parse(rawGet.call(localStorage,CANONICAL)||'{}');}catch(_){return {};} };
  if (window.__legacySeed) rawSet.call(localStorage,CANONICAL,JSON.stringify(window.__legacySeed));
  function write(data) { rawSet.call(localStorage,CANONICAL,JSON.stringify(data)); }
  function mapped(key) { return key.startsWith('eb_') || key.startsWith('emptybox_sleep'); }
  function get(key) {
    const root=read(),settings=root.settings||{},extras=root.companion||{};
    if(key==='eb_profile_v1')return {...(settings.companionProfile||{}),name:settings.companionProfile?.name||settings.profile?.names?.load||'',apiKey:settings.key||'',baseUrl:settings.base||'https://api.deepseek.com/v1',model:settings.model||'deepseek-chat',proactive:settings.proactive!==false,lockEnabled:false,lockApps:[],usageAccess:false};
    if(key==='eb_chats_v1')return Object.fromEntries(Object.entries(IDS).map(([id,old])=>[id,(root.chats?.[old]||[]).map(m=>({...m,role:m.role==='char'?'assistant':m.role}))]));
    if(key==='eb_memory_v1')return Object.fromEntries(Object.entries(IDS).map(([id,old])=>[id,{text:(root.memories?.[old]||[]).map(m=>m.t).join('\n')} ]));
    return extras[key]??null;
  }
  function set(key,value) {
    const root=read();root.settings ||= {};root.companion ||= {};
    if(value===null){delete root.companion[key];write(root);return;}
    if(key==='eb_profile_v1') {
      const {apiKey,baseUrl,model,...profile}=value;
      profile.lockEnabled=false;profile.lockApps=[];profile.usageAccess=false;
      root.settings.companionProfile=profile;
      if(apiKey!==undefined)root.settings.key=apiKey;
      if(baseUrl!==undefined)root.settings.base=baseUrl;
      if(model!==undefined)root.settings.model=model;
      if(value.proactive!==undefined)root.settings.proactive=value.proactive;
    }else if(key==='eb_chats_v1'){
      root.chats ||= {};
      for(const [id,old]of Object.entries(IDS))if(Array.isArray(value[id]))root.chats[old]=value[id].map(m=>({...m,role:m.role==='assistant'?'char':m.role}));
    }else if(key==='eb_memory_v1'){
      root.memories ||= {};
      for(const [id,old]of Object.entries(IDS)){
        const previous=root.memories[old]||[],lines=String(value[id]?.text||'').split('\n').map(x=>x.trim()).filter(Boolean);
        root.memories[old]=lines.map(t=>previous.find(m=>m.t===t)||{t,ts:Date.now(),auto:false});
      }
    }else root.companion[key]=value;
    write(root);
  }
  Storage.prototype.getItem=function(key){if(this===localStorage&&mapped(String(key)))return JSON.stringify(get(String(key)));return rawGet.call(this,key);};
  Storage.prototype.setItem=function(key,value){if(this===localStorage&&mapped(String(key))){set(String(key),JSON.parse(value));return;}return rawSet.call(this,key,value);};
  Storage.prototype.removeItem=function(key){if(this===localStorage&&mapped(String(key))){set(String(key),null);return;}return rawRemove.call(this,key);};

  function bridge(){return window.IOSBridge||window.parent?.IOSBridge;}
  const request=(action,args={})=>bridge()?.request(action,args)||Promise.reject(new Error('iOS 原生服务尚未就绪'));
  const base64=bytes=>{let result='';for(let i=0;i<bytes.length;i+=32768)result+=String.fromCharCode(...bytes.subarray(i,i+32768));return btoa(result);};
  const originalFetch=window.fetch.bind(window);
  window.fetch=async function(url,init={}){
    const address=typeof url==='string'?url:url.url;
    if(!/^https?:\/\//i.test(address))return originalFetch(url,init);
    if(init.signal?.aborted)throw new DOMException('Aborted','AbortError');
    const req=new Request(url,init),headers=Object.fromEntries(req.headers.entries());
    const data=req.method==='GET'||req.method==='HEAD'?new Uint8Array():new Uint8Array(await req.arrayBuffer());
    const response=await request('http.request',{url:req.url,method:req.method,headers,bodyBase64:base64(data)});
    if(init.signal?.aborted)throw new DOMException('Aborted','AbortError');
    const binary=Uint8Array.from(atob(response.bodyBase64||''),c=>c.charCodeAt(0));
    return new Response([204,205,304].includes(response.status)?null:binary,{status:response.status,headers:response.headers||{}});
  };
  window.IOSCompanion={
    request,readCanonical:read,flush:()=>write(read()),
    async close(){await request('companion.close',{state:read()});},
    async recordStart(){return request('record.start');},
    async recordStop(){const result=await request('record.stop');return new Blob([Uint8Array.from(atob(result.data),c=>c.charCodeAt(0))],{type:'audio/wav'});},
    async recordCancel(){return request('record.cancel');},
    async idle(active){return request('idle',{active:!!active});}
  };
  window.CompanionLocalReply=async(character,text)=>{
    const result=await request('local.reply',{character,text});
    return '[emotion:'+String(result.emotion||'normal')+']'+String(result.text||'');
  };
  window.Capacitor={getPlatform:()=> 'ios',isNativePlatform:()=>true,Plugins:{
    StatusBar:{hide:()=>request('statusbar',{hidden:true}),show:()=>request('statusbar',{hidden:false})},
    ScreenOrientation:{lock:()=>request('orientation',{landscape:true}),unlock:()=>request('orientation',{landscape:false})},
    LocalNotifications:{
      async checkPermissions(){const allowed=await request('notifications.status');return{display:allowed?'granted':'prompt'};},
      async requestPermissions(){const allowed=await request('notifications.request');return{display:allowed?'granted':'denied'};},
      async schedule(options){return request('notifications.schedule',options);},
      async cancel(options){return request('notifications.cancel',options);}
    },
    BackgroundRunner:{async dispatchEvent(options){
      if(options.event==='emptyboxSave')return request('companion.background',{config:options.details||{}});
      if(options.event==='emptyboxRead')return request('companion.pending');
      throw new Error('未支持的后台事件');
    }}
  }};
  let fullHeight=0,keyboard=0;
  window.__iosKeyboard=snapshot=>{
    fullHeight=Number(snapshot.layoutHeight)||fullHeight||window.innerHeight;keyboard=Number(snapshot.height)||0;
    document.documentElement.style.setProperty('--companion-height',fullHeight+'px');
    document.documentElement.style.setProperty('--companion-visible',Math.max(120,fullHeight-keyboard)+'px');
    document.documentElement.classList.toggle('companion-keyboard',keyboard>0);
  };
  document.addEventListener('focusin',e=>{if(e.target.matches('input,textarea'))request('keyboard.focus',{focused:true}).catch(()=>{});});
  document.addEventListener('focusout',e=>{if(e.target.matches('input,textarea'))request('keyboard.focus',{focused:false}).catch(()=>{});});
  document.addEventListener('DOMContentLoaded',()=>{
    if(window.top===window){
      const close=document.createElement('button');close.id='ios-return-daily';close.className='ios-return-daily';close.textContent='‹ 返回日常';
      close.onclick=()=>IOSCompanion.close().catch(e=>alert(e.message));document.body.prepend(close);
    }
    if(!fullHeight)__iosKeyboard({layoutHeight:window.innerHeight,height:0});
  });
  window.addEventListener('pagehide',()=>IOSCompanion.idle(false).catch(()=>{}));
})();
