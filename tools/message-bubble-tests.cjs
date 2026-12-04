const fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert/strict');
const {webkit,chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),web=path.join(root,'EmptyBox/Resources/Web');
const out=path.join(root,'analysis/fixes222/bubbles-build16');fs.mkdirSync(out,{recursive:true});
const mime={'.js':'application/javascript;charset=utf-8','.css':'text/css;charset=utf-8','.html':'text/html;charset=utf-8','.webp':'image/webp','.png':'image/png','.mp3':'audio/mpeg','.mp4':'video/mp4','.json':'application/json','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{const p=path.resolve(web,'.'+new URL(req.url,'http://localhost').pathname);if(!p.startsWith(web+path.sep)){res.writeHead(403).end();return;}fs.readFile(p,(error,data)=>{if(error){res.writeHead(404).end();return;}res.writeHead(200,{'content-type':mime[path.extname(p)]||'application/octet-stream'});res.end(data);});});
const cases=[];async function test(name,fn){try{const detail=await fn();cases.push({name,status:'PASS',detail});console.log('PASS',name);}catch(e){cases.push({name,status:'FAIL',error:e.stack});throw e;}}
const dialogue='[emotion:smile][action:soft]当然……我记住了。\n\n[emotion:normal]那你说说，想我什么。';
async function run(name,engine,base){
 const browser=await engine.launch({headless:true,...(name==='chromium'&&process.platform==='win32'?{channel:'msedge'}:{})});
 const context=await browser.newContext({viewport:{width:414,height:896},locale:'zh-CN',isMobile:true,hasTouch:true});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await context.addInitScript(({dialogue})=>{
  const key='emptybox.daily.v3';if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({settings:{key:'bubble-fixture',base:'https://bubble.fixture.invalid/v1',model:'bubble-fixture',homeVideos:false,proactive:false,voiceEnabled:false,profile:{onboarded:true,names:{load:'测试',zuo:'测试',lin:'测试'},prefs:[]},companionProfile:{proactive:false,proactiveCalls:false,sleepReminder:false,jealousy:false,voiceEnabled:false}},chats:{load:[],zuo:[],lin:[]},memories:{},day:{index:1,key:'2026-12-04',night:{}}}));
  window.__UNIFIED_COMPANION_HOST__=true;window.__bubbleReply=dialogue;window.__bubbleBodies=[];
  window.webkit={messageHandlers:{emptybox:{postMessage(m){let value=true;
   if(m.action==='http.request'){const body=JSON.parse(decodeURIComponent(escape(atob(m.args.bodyBase64))));__bubbleBodies.push(body);value={status:200,headers:{'content-type':'application/json'},bodyBase64:btoa(unescape(encodeURIComponent(JSON.stringify({choices:[{message:{content:__bubbleReply}}]}))))};}
   if(m.action==='companion.pending')value=[];if(m.action==='notifications.status')value=false;
   setTimeout(()=>window.__iosReply?.({id:m.id,value,error:null}),1);
  }}}};
 },{dialogue});
 await context.addInitScript({path:path.join(root,'EmptyBox/Resources/ios-bridge.js')});
 const rows=()=>page.locator('#messages > .msg.load');
 const texts=()=>rows().locator('.bubble').allTextContents();
 try{
 await page.goto(base+'/Companion/index.html#chat-load');await page.waitForFunction(()=>window.__companionRouteReady);
 await test(name+':saved-three-character-replies-split-into-independent-bubbles-without-changing-history',async()=>{
  for(const cid of ['load','zj','lc']){
   await page.evaluate(({cid,dialogue})=>{CompanionFeatures.state.chats[cid]=[{role:'user',text:'用户自己\n换行保留',ts:1},{role:'assistant',text:dialogue,ts:2}];CompanionFeatures.openChat(cid);},{cid,dialogue});
   assert.deepEqual(await texts(),['当然……我记住了。','那你说说，想我什么。']);assert.equal(await rows().count(),2);
   assert.equal(await page.locator('#messages > .msg.player').count(),1);assert.match(await page.locator('#messages > .msg.player .bubble').textContent(),/用户自己\n换行保留/);
   const geometry=await rows().evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return{top:r.top,bottom:r.bottom,lines:n.querySelectorAll('.line').length,avatars:n.querySelectorAll('.who').length};}));
   assert.ok(geometry[1].top>geometry[0].bottom,'Bubbles must have a visible gap');assert.ok(geometry.every(r=>r.lines===1&&r.avatars===1));
   const history=await page.evaluate(id=>CompanionFeatures.state.chats[id],cid);assert.equal(history.length,2);assert.equal(history[1].text,dialogue);
  }return 'Original message records and user line breaks retained; 2 separate reply rows/avatars per character';
 });
 await test(name+':animated-three-character-replies-match-reopened-and-reloaded-history',async()=>{
  for(const cid of ['load','zj','lc']){
   await page.evaluate(id=>{CompanionFeatures.state.chats[id]=[];CompanionFeatures.openChat(id);},cid);
   const before=await rows().count();await page.fill('#input','就是想你');await page.press('#input','Enter');await page.waitForFunction(()=>!CompanionFeatures.state.busy);
   assert.equal(await rows().count(),before+2);assert.deepEqual((await texts()).slice(-2),['当然……我记住了。','那你说说，想我什么。']);
   const stored=await page.evaluate(id=>CompanionFeatures.state.chats[id],cid);assert.equal(stored.filter(m=>m.role==='user'&&m.text==='就是想你').length,1);assert.equal(stored.filter(m=>m.text===dialogue).length,1);
   await page.evaluate(id=>{CompanionFeatures.showTab('home');CompanionFeatures.openChat(id);},cid);assert.equal(await rows().count(),before+2);
   await page.waitForTimeout(450);await page.locator('#messages').evaluate(n=>n.scrollTop=n.scrollHeight);
   assert.ok(await rows().last().evaluate(n=>Number(getComputedStyle(n).opacity)>.95),'Split bubble must actually be visible after reveal');
   await page.screenshot({path:path.join(out,name+'-'+cid+'-split.png')});
   await page.goto(base+'/Companion/index.html#chat-'+cid);await page.waitForFunction(()=>window.__companionRouteReady);assert.deepEqual((await texts()).slice(-2),['当然……我记住了。','那你说说，想我什么。']);
  }
 });
 await test(name+':whole-sentence-punctuation-and-player-multiline-remain-intact',async()=>{
  const sentence='你明天还要早起。现在，去睡觉。';await page.evaluate(text=>{CompanionFeatures.state.chats.load=[{role:'assistant',text,ts:1}];CompanionFeatures.openChat('load');},sentence);assert.equal(await rows().count(),1);assert.deepEqual(await texts(),[sentence]);
 });
 await test(name+':narration-intruder-avatar-and-tags-retain-identity',async()=>{
  const data=await page.evaluate(()=>{const p=CompanionFeatures.state.profile;p.charAvatars={load:'icon-192.png',zj:'full/zj_normal.webp',lc:'full/lc_normal.webp'};CompanionFeatures.state.chats.zj=[{role:'assistant',speaker:'load',text:'[emotion:normal]第一段。\n[narrate]他安静地望过来。\n[emotion:smile]第二段。',ts:1}];CompanionFeatures.openChat('zj');return{rows:[...document.querySelectorAll('#messages > .msg')].map(n=>({intruder:n.classList.contains('intruder-msg'),avatar:n.querySelector('.who img')?.getAttribute('src'),text:n.querySelector('.bubble').textContent,narrate:!!n.querySelector('.line.narrate')}))};});
  assert.equal(data.rows.length,3);assert.ok(data.rows.every(r=>r.intruder&&r.avatar==='icon-192.png'));assert.deepEqual(data.rows.map(r=>r.narrate),[false,true,false]);assert.ok(data.rows.every(r=>!r.text.includes('[emotion:')));
 });
 await test(name+':full-small-modes-three-characters-preserve-split-bubbles',async()=>{
  for(const cid of ['load','zj','lc']){await page.evaluate(({cid,dialogue})=>{CompanionFeatures.state.chats[cid]=[{role:'assistant',text:dialogue,ts:2}];CompanionFeatures.openChat(cid);},{cid,dialogue});for(let i=0;i<2;i++){await page.locator('#spriteMode').evaluate(n=>n.click());assert.equal(await rows().count(),2);assert.deepEqual(await texts(),['当然……我记住了。','那你说说，想我什么。']);}}
 });
 await test(name+':no-uncaught-errors',async()=>assert.deepEqual(errors,[]));
 }finally{await context.close();await browser.close();}
}
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));try{const base='http://127.0.0.1:'+server.address().port;if(process.env.TEST_ENGINE!=='chromium')await run('webkit',webkit,base);if(process.env.TEST_ENGINE!=='webkit')await run('chromium',chromium,base);}catch(e){console.error(e);process.exitCode=1;}finally{fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({executedAt:new Date().toISOString(),cases,model:'EXPLICIT RESPONSE FIXTURES',physicalIPhone:'NOT EXECUTED'},null,2));server.close();}})();
