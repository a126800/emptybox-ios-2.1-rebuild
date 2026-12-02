const fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert/strict');
const {webkit,chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),web=path.join(root,'EmptyBox/Resources/Web'),out=path.join(root,'analysis/v670/browser-tests');fs.mkdirSync(out,{recursive:true});
const MIME={'.html':'text/html;charset=utf-8','.js':'application/javascript;charset=utf-8','.css':'text/css;charset=utf-8','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.mp3':'audio/mpeg','.json':'application/json'};
const server=http.createServer((req,res)=>{
 const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname);let p=path.resolve(web,'.'+name);
 if(name==='/companion-adapter.js')p=path.join(root,'EmptyBox/Resources/companion-adapter.js');
 if(!p.startsWith(path.join(root,'EmptyBox/Resources'))){res.writeHead(403).end();return;}
 fs.readFile(p,(error,data)=>{if(error){res.writeHead(404).end();return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(data);});
});
const cases=[];
async function test(name,fn){try{const detail=await fn();cases.push({name,status:'PASS',detail});console.log('PASS',name);}catch(e){cases.push({name,status:'FAIL',error:e.stack});throw e;}}
async function run(engineName,engine,base){
 const browser=await engine.launch({headless:true,...(engineName==='chromium'&&process.platform==='win32'?{channel:'msedge'}:{})});
 const context=await browser.newContext({viewport:{width:414,height:896},deviceScaleFactor:1,locale:'zh-CN',hasTouch:true,isMobile:true});const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await context.addInitScript(()=>{
  window.__calls=[];window.__httpFailure=0;
  window.__legacySeed=window.top===window?{settings:{key:'',base:'https://fixture.invalid/v1',model:'deepseek-chat',proactive:false,profile:{onboarded:true,names:{load:'旧名字',zuo:'旧左见',lin:'旧林创'}},companionProfile:{proactive:false,proactiveCalls:false,sleepReminder:false,jealousy:false}},chats:{load:[{role:'user',text:'旧聊天',ts:1000}],zuo:[],lin:[]},memories:{lin:[{t:'旧记忆',ts:1000}]},customCG:{load:['data:image/png;base64,old-cg']},day:{index:7,key:'fixture'}}:undefined;
  window.webkit={messageHandlers:{emptybox:{postMessage(m){
    window.__calls.push(m);let value=true,error=null;
    if(m.action==='http.request'){
      let body={};try{body=JSON.parse(atob(m.args.bodyBase64||''));}catch(_){}
      const content=JSON.stringify(body.messages||[]);let reply='[emotion:smile]这是协议夹具回复。';
      if(content.includes('群里')||content.includes('聊天群'))reply='【Load】夹具群聊回复\n【左见】另一条夹具群聊回复\n【林创】第三条夹具群聊回复';
      if(content.includes('JSON')||content.includes('json'))reply='["陪他走一走","问问今天"]';
      const data=window.__httpFailure?{error:{message:'fixture unauthorized'}}:{choices:[{message:{content:reply}}]};
      value={status:window.__httpFailure||200,headers:{'Content-Type':'application/json'},bodyBase64:btoa(unescape(encodeURIComponent(JSON.stringify(data))))};
    }
    if(m.action==='media.import')value={duration:120,bytes:atob(m.args.data).length};if(m.action==='notifications.status')value=false;
    if(m.action==='notifications.request')value=false;if(m.action==='notifications.schedule')error='通知权限未允许';
    if(m.action==='bgm.play'){window.__bgmFixture={file:m.args.file,duration:120,elapsed:0,paused:false,volume:m.args.volume,loop:m.args.loop};value={...window.__bgmFixture};}
    if(m.action==='bgm.command'){const state=window.__bgmFixture||(window.__bgmFixture={duration:0,elapsed:0,paused:true,volume:0.35,loop:true});if(m.args.command==='pause')state.paused=true;if(m.args.command==='volume')state.volume=m.args.volume;if(m.args.command==='loop')state.loop=m.args.enabled;value={...state};}
    if(m.action==='companion.pending')value=[];
    if(m.action==='netease.login')value=true;
    if(m.action==='netease.favorites'){
      if(window.__neteaseFailure)error='网易云登录已失效';
      else value={account:{userId:'fixture-user',nickname:'网易云夹具账号'},total:2,syncedAt:Date.now(),tracks:[{id:'1001',name:'喜欢的歌一',artist:'夹具歌手',source:'netease'},{id:'1002',name:'受限歌曲',artist:'夹具歌手',source:'netease'}]};
    }
    if(m.action==='netease.play'){
      if(m.args.id==='1002')error='当前账号没有可播放音源，会员或版权受限';
      else {value=true;setTimeout(()=>window.__iosNativeAudio?.({duration:180,elapsed:0,paused:false,event:'loadedmetadata'}),5);}
    }

    if(m.action==='local.reply')value={text:'本地引擎调用夹具',emotion:'neutral'};
    if(m.action==='record.start')error='麦克风权限被拒绝（测试夹具）';
    setTimeout(()=>window.__iosReply?.({id:m.id,value,error}),1);
  }}}};
 });
 await context.addInitScript({path:path.join(root,'EmptyBox/Resources/ios-bridge.js')});
 
 try{
 await test(engineName+':boot-shared-state',async()=>{await page.goto(base+'/Companion/index.html',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.CompanionFeatures&&document.querySelector('#tabbar')&&!document.querySelector('#tabbar').hidden);const r=await page.evaluate(()=>({p:JSON.parse(localStorage.getItem('eb_profile_v1')),chat:JSON.parse(localStorage.getItem('eb_chats_v1')),m:JSON.parse(localStorage.getItem('eb_memory_v1')),root:IOSCompanion.readCanonical()}));assert.equal(r.p.name,'旧名字');assert.equal(r.chat.load[0].text,'旧聊天');assert.equal(r.m.lc.text,'旧记忆');assert.equal(r.root.day.index,7);await page.screenshot({path:path.join(out,engineName+'-home.png')});});
 await test(engineName+':three-enhanced-chats-offline',async()=>{for(const id of ['load','zj','lc']){await page.evaluate(id=>CompanionFeatures.openChat(id),id);await page.fill('#input','本地流程测试');await page.click('#send');await page.waitForFunction(()=>!CompanionFeatures.state.busy);const result=await page.evaluate(id=>CompanionFeatures.state.chats[id],id);assert.ok(result.some(m=>m.text==='本地流程测试'));assert.ok(result.some(m=>m.text.includes('本地引擎调用夹具')));}return 'Native local-engine routing fixture; old engine separately regression-tested';});
 await test(engineName+':voice-prepares-during-chat-reveal-and-prefetches-next-line',async()=>{
  await page.evaluate(()=>{CompanionFeatures.openChat('load');window.__oldVoiceProfile={...CompanionFeatures.state.profile};const p=CompanionFeatures.state.profile;p.apiKey='';p.minimaxKey='latency-fixture';p.voiceEnabled=true;CompanionFeatures.state.voiceOn=true;
   window.__voiceEvents=[];window.__playDone=[];window.__originalPost=webkit.messageHandlers.emptybox.postMessage;window.__originalFetch=window.fetch;
   webkit.messageHandlers.emptybox.postMessage=m=>{if(m.action==='minimax.tts'){__voiceEvents.push({event:'tts',at:performance.now()});setTimeout(()=>__iosReply({id:m.id,value:{data:'SUQz'},error:null}),60);return;}
    if(m.action==='voice.play'){__voiceEvents.push({event:'play',at:performance.now()});__playDone.push(()=>__iosReply({id:m.id,value:true,error:null}));return;}
    if(m.action==='local.reply'){__voiceEvents.push({event:'reply',at:performance.now()});__iosReply({id:m.id,value:{text:'第一句延迟回归。\n第二句延迟回归。\n第三句延迟回归。',emotion:'neutral'},error:null});return;}return __originalPost(m);};
   window.fetch=async(url,init)=>{const body=JSON.parse(init?.body||'{}');if(body.messages?.[0]?.content?.includes('日文翻译')){__voiceEvents.push({event:'translation',at:performance.now()});return new Response(JSON.stringify({choices:[{message:{content:'こんにちは'+body.messages.at(-1).content}}]}),{status:200});}return __originalFetch(url,init);};
   // Local reply still needs a model key for the separate Japanese translator.
   p.apiKey='translation-fixture';window.__askPost=__originalPost;
   webkit.messageHandlers.emptybox.postMessage=((previous)=>m=>{if(m.action==='http.request'){let body={};try{body=JSON.parse(atob(m.args.bodyBase64||''));}catch(e){}if(!body.messages?.[0]?.content?.includes('日文翻译')){__voiceEvents.push({event:'reply',at:performance.now()});__iosReply({id:m.id,value:{status:200,headers:{},bodyBase64:btoa(unescape(encodeURIComponent(JSON.stringify({choices:[{message:{content:'第一句延迟回归。\n第二句延迟回归。\n第三句延迟回归。'}}]}))))},error:null});return;}}return previous(m);})(webkit.messageHandlers.emptybox.postMessage);
  });
  await page.fill('#input','配音准备时序验收');await page.click('#send');
  await page.waitForFunction(()=>__voiceEvents.some(x=>x.event==='tts'));
  const early=await page.evaluate(()=>({events:__voiceEvents,busy:CompanionFeatures.state.busy,lines:document.querySelectorAll('#messages .msg:last-child .line').length}));assert.equal(early.busy,true,'Synthesis should start while existing text reveal is still running');assert.ok(early.events.filter(x=>x.event==='tts').length<=2);
  await page.waitForFunction(()=>__voiceEvents.some(x=>x.event==='play'));assert.equal(await page.evaluate(()=>__voiceEvents.filter(x=>x.event==='play').length),1);
  await page.evaluate(()=>__playDone.shift()());await page.waitForFunction(()=>__voiceEvents.filter(x=>x.event==='play').length===2);
  await page.evaluate(()=>{CompanionFeatures.stopVoice();while(__playDone.length)__playDone.shift()();webkit.messageHandlers.emptybox.postMessage=__originalPost;window.fetch=__originalFetch;Object.assign(CompanionFeatures.state.profile,__oldVoiceProfile);CompanionFeatures.state.voiceOn=false;});
  await page.waitForFunction(()=>!CompanionFeatures.state.busy);return {early,scope:'Delayed protocol fixtures, not live MiniMax network timing'};
 });
 await test(engineName+':canonical-round-trip-preserves-legacy',async()=>{const r=await page.evaluate(()=>{const x=IOSCompanion.readCanonical();const chat=JSON.parse(localStorage.getItem('eb_chats_v1'));chat.zj.push({role:'user',text:'扩展聊天回传',ts:555});localStorage.setItem('eb_chats_v1',JSON.stringify(chat));localStorage.setItem('eb_memory_v1',JSON.stringify({load:{text:'新记忆'},zj:{text:''},lc:{text:'旧记忆'}}));return IOSCompanion.readCanonical();});assert.ok(r.chats.zuo.some(m=>m.text==='扩展聊天回传'));assert.ok(r.chats.load.some(m=>m.text==='旧聊天'));assert.equal(r.memories.lin[0].t,'旧记忆');assert.equal(r.customCG.load.length,1);assert.equal(r.day.index,7);});
 await test(engineName+':outfits-background-and-memory',async()=>{await page.evaluate(()=>CompanionFeatures.openChat('load'));await page.click('#lookBtn');const choice=page.locator('#lookBody [data-outfit]').last();await choice.click();const look=await page.evaluate(()=>JSON.parse(localStorage.getItem('eb_look_v1')));assert.ok(look.load);await page.click('#closeLook');await page.click('#memoryBtn');await page.fill('#memoryText','手动记忆验收');await page.click('#saveMemory');assert.equal(await page.evaluate(()=>IOSCompanion.readCanonical().memories.load[0].t),'手动记忆验收');await page.click('#closeMemory');});
 await test(engineName+':30-real-bgm-tracks',async()=>{await page.click('#musicBtn');assert.equal(await page.locator('#musicList .music-item').count(),30);await page.locator('#musicList .music-item').first().click();await page.waitForFunction(()=>document.getElementById('bgm').readyState>=1,{},{timeout:60000});const info=await page.evaluate(()=>({src:document.getElementById('bgm').src,duration:document.getElementById('bgm').duration}));assert.ok(info.duration>10);await page.evaluate(()=>document.getElementById('bgm').pause());await page.click('#closeMusic');return info;});
 await test(engineName+':three-character-native-bgm-pause-resume-volume-protocol',async()=>{
  for(const cid of ['load','zj','lc']){await page.evaluate(id=>CompanionFeatures.openChat(id),cid);await page.click('#musicBtn');await page.locator('#musicList .music-item').nth(cid==='load'?0:cid==='zj'?1:2).click();await page.waitForFunction(()=>!document.getElementById('bgm').paused);
   const call=await page.evaluate(()=>__calls.filter(x=>x.action==='bgm.play').at(-1));assert.ok(call.args.file.endsWith('.mp3'));assert.equal(call.args.loop,true);
   await page.click('#bgmToggle');await page.waitForFunction(()=>document.getElementById('bgm').paused);assert.match(await page.locator('#musicNow').textContent(),/已暂停/);await page.click('#bgmToggle');await page.waitForFunction(()=>!document.getElementById('bgm').paused);
   await page.locator('#bgmVolume').fill('0');await page.locator('#bgmVolume').dispatchEvent('input');await page.waitForTimeout(30);assert.equal(await page.evaluate(()=>document.getElementById('bgm').volume),0);
   const n=await page.evaluate(()=>{const before=__calls.filter(x=>x.action==='media.state').length;for(let i=0;i<4;i++)document.getElementById('bgm').dispatchEvent(new Event('timeupdate'));return{before,after:__calls.filter(x=>x.action==='media.state').length};});assert.equal(n.before,n.after);await page.click('#closeMusic');}
  return 'Native bridge fixtures; actual decoded playback continuity tested separately in XCTest';
 });
 await test(engineName+':rapid-bgm-pause-is-last-command-and-html-player-muted',async()=>{
   await page.evaluate(()=>{CompanionFeatures.openChat('load');document.getElementById('musicBtn').click();document.querySelector('#musicList .music-item').click();document.getElementById('bgmToggle').click();});
   await page.waitForTimeout(180);
   const state=await page.evaluate(()=>({paused:document.getElementById('bgm').paused,muted:document.getElementById('bgm').muted,last:__calls.filter(x=>x.action==='bgm.play'||x.action==='bgm.command').at(-1)}));
   assert.equal(state.paused,true);assert.equal(state.muted,true);assert.equal(state.last.args.command,'pause');await page.click('#closeMusic');return 'Bridge-order fixture; actual stationary position and native ownership checked in XCTest';
 });
 await test(engineName+':dates-all-three-and-return',async()=>{await page.evaluate(()=>CompanionFeatures.showTab('date'));for(let i=0;i<3;i++){await page.locator('#dateChars .date-char').nth(i).click();await page.locator('#datePlaces .date-place').first().click();await page.fill('#dateInput','约会测试');await page.click('#dateSend');await page.waitForFunction(()=>!CompanionFeatures.snapshot().dateState.busy);assert.ok(await page.locator('#dateLines .date-line').count()>=3);assert.ok(await page.locator('#dateChoices button').count()>0);await page.click('#dateBack');}await page.screenshot({path:path.join(out,engineName+'-date.png')});});
 await test(engineName+':moments-feature-removed',async()=>{assert.equal(await page.locator('#screen-moments').count(),0);assert.equal(await page.locator('#tabbar [data-tab=\"moments\"]').count(),0);return '朋友圈入口已移除';});
 await test(engineName+':group-targeting-offline',async()=>{await page.evaluate(()=>CompanionFeatures.openGroup());await page.locator('#groupTargets [data-target=zj]').click();await page.fill('#groupInput','对左见的群消息');await page.click('#groupSend');await page.waitForFunction(()=>!document.getElementById('groupSend').disabled);const items=await page.evaluate(()=>CompanionFeatures.snapshot().groupChat);assert.ok(items.some(m=>m.role==='user'&&m.target==='zj'));assert.ok(items.some(m=>m.role==='assistant'&&m.author==='zj'));await page.screenshot({path:path.join(out,engineName+'-group.png')});});
 await test(engineName+':network-protocol-and-401-fixtures',async()=>{const result=await page.evaluate(async()=>{CompanionFeatures.state.profile.apiKey='fixture-only';const r=await CompanionFeatures.askAI('load');window.__httpFailure=401;let error='';try{await CompanionFeatures.askAI('load');}catch(e){error=e.message;}window.__httpFailure=0;CompanionFeatures.state.profile.apiKey='';return{r,error,call:window.__calls.filter(c=>c.action==='http.request').at(-1).args};});assert.match(result.r,/夹具/);assert.match(result.error,/Key|权限/);assert.equal(result.call.method,'POST');assert.ok(result.call.url.endsWith('/chat/completions'));return 'Fixtures only, not provider verification';});
 await test(engineName+':single-settings-entry-from-companion',async()=>{await page.click('#settingsBtn');await page.waitForFunction(()=>IOSCompanion.readCanonical().settings!==undefined);assert.equal(await page.locator('#modal').isVisible(),false);assert.equal(await page.locator('#settingsBtn').getAttribute('title'),'统一设置');return 'Companion settings button uses the single legacy settings page on iOS';});
 await test(engineName+':profile-and-settings-unified',async()=>{const r=await page.evaluate(()=>{const p=JSON.parse(localStorage.getItem('eb_profile_v1'));p.name='修改后的名字';p.birthday='03-15';p.apiKey='';localStorage.setItem('eb_profile_v1',JSON.stringify(p));return IOSCompanion.readCanonical();});assert.equal(r.settings.companionProfile.name,'修改后的名字');assert.equal(r.settings.companionProfile.birthday,'03-15');assert.equal(r.settings.key,'');assert.equal(r.customCG.load.length,1);});
 await test(engineName+':avatar-upload-shared-profile',async()=>{const png=fs.readFileSync(path.join(web,'Companion/icon-192.png')).toString('base64');assert.ok(await page.evaluate(png=>{const p=JSON.parse(localStorage.getItem('eb_profile_v1'));p.avatar='data:image/png;base64,'+png;localStorage.setItem('eb_profile_v1',JSON.stringify(p));return IOSCompanion.readCanonical().settings.companionProfile.avatar.startsWith('data:image/');},png));});
 await test(engineName+':image-message-payload',async()=>{await page.evaluate(()=>{CompanionFeatures.state.profile.apiKey='fixture-only';CompanionFeatures.openChat('load');});const png=fs.readFileSync(path.join(web,'Companion/icon-192.png'));await page.setInputFiles('#imageInput',{name:'attached.png',mimeType:'image/png',buffer:png});await page.waitForSelector('#attachmentPreview',{state:'visible'});await page.fill('#input','查看图片');await page.click('#send');await page.waitForFunction(()=>!CompanionFeatures.state.busy);const body=await page.evaluate(()=>{const c=window.__calls.filter(c=>c.action==='http.request'&&c.args.url.endsWith('/chat/completions')).findLast(c=>{try{return JSON.stringify(JSON.parse(atob(c.args.bodyBase64)).messages).includes('image_url');}catch(e){return false;}});return JSON.parse(atob(c.args.bodyBase64));});assert.ok(body.messages.some(m=>Array.isArray(m.content)&&m.content.some(v=>v.type==='image_url')));await page.evaluate(()=>CompanionFeatures.state.profile.apiKey='');return 'Real image file, model response fixture only';});
 await test(engineName+':call-permission-denial',async()=>{await page.evaluate(()=>{CompanionFeatures.state.profile.apiKey='fixture-only';document.getElementById('imageBtn').click();document.getElementById('attachCall').click();});await page.waitForTimeout(1800);assert.equal(await page.locator('#callOverlay').isVisible(),false);await page.evaluate(()=>CompanionFeatures.state.profile.apiKey='');return 'Native microphone denial fixture; not a real voice call';});
 await test(engineName+':notification-permission-fixture',async()=>{const r=await page.evaluate(async()=>{const p=await Capacitor.Plugins.LocalNotifications.requestPermissions();let rejected=false;try{await Capacitor.Plugins.LocalNotifications.schedule({notifications:[{id:999,title:'验收',body:'夹具',schedule:{at:new Date(Date.now()+3000)}}]});}catch(e){rejected=true;}return {rejected,permission:p,scheduled:window.__calls.some(c=>c.action==='notifications.schedule')};});assert.equal(r.permission.display,'denied');assert.equal(r.scheduled,true);assert.equal(r.rejected,true);return 'Permission denied and scheduling rejected in native protocol fixture';});
 await test(engineName+':record-denied-recovery-fixture',async()=>{await page.evaluate(()=>CompanionFeatures.openChat('load'));await page.click('#micBtn');await page.waitForTimeout(50);assert.match(await page.locator('#toast').textContent(),/麦克风/);assert.equal(await page.evaluate(()=>CompanionFeatures.state.recording),false);});
 await test(engineName+':listen-import-indexeddb-native-playback-fixture',async()=>{await page.evaluate(()=>document.getElementById('listenEntry').click());const f=page.frameLocator('#listenFrame');const readyFrame=page.frames().find(f=>f.url().includes('listen.html'));await readyFrame.waitForFunction(()=>typeof window.IOSCompanion?.loadAudio==='function');await f.locator('.choices .choice').first().evaluate(button=>button.click());await f.locator('#room.show').waitFor({state:'visible'});const buf=fs.readFileSync(path.join(web,'Companion/bgm/01_infer.mp3'));await f.locator('#fileInput').setInputFiles({name:'验收音频.mp3',mimeType:'audio/mpeg',buffer:buf});await f.locator('#tracks .track').first().waitFor({timeout:10000});await page.waitForTimeout(500);const frame=page.frames().find(f=>f.url().includes('listen.html'));await frame.waitForFunction(()=>document.getElementById('audio').readyState>=1,{},{timeout:15000});const info=await frame.evaluate(()=>({duration:document.getElementById('audio').duration,count:document.getElementById('trackCount').textContent}));assert.ok(info.duration>10);assert.match(info.count,/1/);await frame.evaluate(()=>document.getElementById('audio').pause());await page.screenshot({path:path.join(out,engineName+'-listen.png')});return info;});
 await test(engineName+':listen-all-three-share-profile-with-individual-names',async()=>{
   await page.evaluate(()=>{
     window.__profileBeforeListen=localStorage.getItem('emptybox.daily.v3');
     const r=IOSCompanion.readCanonical(),image=color=>'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><rect width="20" height="20" fill="'+color+'"/></svg>');
     r.settings.profile.names={load:'听歌称呼 Load',zuo:'听歌称呼 左见',lin:'听歌称呼 林创'};
     r.settings.companionProfile={...r.settings.companionProfile,avatar:image('purple'),charAvatars:{load:image('pink'),zj:image('red'),lc:image('blue')}};
     localStorage.setItem('emptybox.daily.v3',JSON.stringify(r));
   });
   const f=page.frames().find(f=>f.url().includes('listen.html'));
   for(const [id,name]of [['load','Load'],['zj','左见'],['lc','林创']]){
     await f.click('#changeChar');await f.click('.choice[data-char='+id+']');
     await f.waitForFunction(expected=>document.getElementById('meName').textContent===expected,'听歌称呼 '+name);
     const expected=await page.evaluate(()=>IOSCompanion.readCanonical().settings.companionProfile);
     assert.equal(await f.locator('#meAvatar').getAttribute('src'),expected.avatar);
     assert.equal(await f.locator('#whoAvatar').getAttribute('src'),expected.charAvatars[id]);
     assert.equal(await f.locator('.choice[data-char='+id+'] img').getAttribute('src'),expected.charAvatars[id]);
     assert.equal(await f.locator('#whoName').textContent(),name);
   }
 });
 await test(engineName+':listen-profile-refresh-removal-reopen-keeps-music',async()=>{
   const f=page.frames().find(f=>f.url().includes('listen.html'));
   const before=await f.evaluate(()=>({title:document.getElementById('songTitle').textContent,count:document.getElementById('trackCount').textContent}));
   await page.evaluate(()=>{const r=IOSCompanion.readCanonical();r.settings.profile.names.lin='新的林创称呼';r.settings.companionProfile.avatar='';r.settings.companionProfile.charAvatars.lc='';localStorage.setItem('emptybox.daily.v3',JSON.stringify(r));});
   await f.waitForFunction(()=>document.getElementById('meName').textContent==='新的林创称呼'&&document.getElementById('whoAvatar').getAttribute('src')==='full/lc_normal.webp');
   assert.ok((await f.locator('#meAvatar').getAttribute('src')).startsWith('data:image/svg+xml;charset'));
   assert.equal(await f.locator('#songTitle').textContent(),before.title);assert.equal(await f.locator('#trackCount').textContent(),before.count);
   await f.click('#changeChar');await f.click('#gateBack');await page.evaluate(()=>document.getElementById('listenEntry').click());
   await f.click('.choice[data-char=lc]');await f.waitForFunction(()=>document.getElementById('meName').textContent==='新的林创称呼');
   await f.goto(f.url());await f.waitForFunction(()=>document.getElementById('meName').textContent==='听歌称呼 Load');
   await f.click('.choice[data-char=lc]');await f.waitForFunction(()=>document.getElementById('meName').textContent==='新的林创称呼');
   await page.evaluate(()=>localStorage.setItem('emptybox.daily.v3',window.__profileBeforeListen));
 });
 await test(engineName+':netease-login-sync-my-favorites-native-fixture',async()=>{
   const frame=page.frames().find(f=>f.url().includes('listen.html'));await frame.click('#neteaseLogin');
   await frame.waitForFunction(()=>document.getElementById('neteaseStatus').textContent.includes('已同步'));
   assert.equal(await frame.locator('#tracks .track').count(),2);assert.match(await frame.locator('#tracks').textContent(),/喜欢的歌一/);
   assert.ok(await frame.evaluate(()=>__calls.some(x=>x.action==='netease.login')));
   await frame.locator('#tracks .track').first().click();await frame.waitForFunction(()=>document.getElementById('neteaseStatus').textContent.includes('正在播放'));
   await frame.locator('#tracks .track').nth(1).click();await frame.waitForFunction(()=>document.getElementById('neteaseStatus').textContent.includes('版权'));
   const cache=await frame.evaluate(()=>JSON.parse(localStorage.getItem('eb_netease_favorites_v1')));assert.equal(cache.tracks.length,2);
   assert.ok(!JSON.stringify(cache).includes('MUSIC_U'));
   await frame.click('#sourceLocal');assert.equal(await frame.locator('#tracks .track').count(),1);
   await frame.click('#sourceNetEase');assert.equal(await frame.locator('#tracks .track').count(),2);await frame.click('#play');await frame.waitForFunction(()=>document.getElementById('neteaseStatus').textContent.includes('正在播放'));
   await frame.evaluate(()=>window.__neteaseFailure=true);await frame.click('#neteaseSync');await frame.waitForFunction(()=>document.getElementById('neteaseStatus').textContent.includes('登录已失效'));
   assert.equal(await frame.locator('#tracks .track').count(),2);
   await page.screenshot({path:path.join(out,engineName+'-netease-fixture.png')});
   return 'Login, sync, playback permission and failure are native protocol fixtures; real NetEase account NOT tested';
 });
 await test(engineName+':sleep-timer-and-switch-persist',async()=>{await page.goto(base+'/Companion/sleep.html');await page.locator('#enter').click();await page.waitForTimeout(2300);assert.notEqual(await page.locator('#session').textContent(),'00:00:00');await page.locator('#tabs button').nth(1).click();await page.click('#exit');const s=await page.evaluate(()=>IOSCompanion.readCanonical());assert.ok(Object.keys(s.companion).some(k=>k.includes('sleep')));await page.screenshot({path:path.join(out,engineName+'-sleep.png')});});
 await test(engineName+':navigation-does-not-reset-shared-data',async()=>{const snapshot=await page.evaluate(()=>IOSCompanion.readCanonical());await page.goto(base+'/Companion/index.html',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.CompanionFeatures&&document.querySelector('#tabbar')&&!document.querySelector('#tabbar').hidden);const after=await page.evaluate(()=>IOSCompanion.readCanonical());assert.ok(after.chats.zuo.some(m=>m.text==='扩展聊天回传'));assert.equal(after.settings.companionProfile.name,'修改后的名字');assert.equal(after.companion.eb_moments_v1,undefined);assert.ok(Object.keys(after.companion).some(k=>k.includes('sleep')));assert.equal(after.customCG.load.length,1);});
 await test(engineName+':no-uncaught-errors',async()=>{assert.deepEqual(errors,[]);return errors;});
 }catch(e){console.error(JSON.stringify({frames:await Promise.all(page.frames().map(async f=>({url:f.url(),info:await f.evaluate(async()=>({audio:[...document.querySelectorAll('audio')].map(a=>({src:a.src.slice(0,100),ready:a.readyState,error:a.error?.code,message:a.error?.message})),errors:window.__companionErrors,text:document.body.innerText.slice(0,300)})).catch(()=>null)}))),errors,dom:await page.evaluate(()=>({title:document.title,features:typeof window.CompanionFeatures,adapter:typeof window.IOSCompanion,error:window.__companionErrors,text:document.body.innerText.slice(0,800)}))},null,2));await page.screenshot({path:path.join(out,engineName+'-failure.png')}).catch(()=>{});throw e;}finally{await context.close();await browser.close();}
}
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;try{if(process.env.TEST_ENGINE!=='chromium')await run('webkit',webkit,base);if(process.env.TEST_ENGINE!=='webkit')await run('chromium',chromium,base);}catch(e){console.error(e);process.exitCode=1;}finally{fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({cases,executedAt:new Date().toISOString(),native_responses:'FIXTURES ONLY',android_device:'NOT EXECUTED',iphone11_ios16_6:'NOT EXECUTED',real_ai_tts_asr:'NOT EXECUTED'},null,2));server.close();}})();
