const fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert/strict');
const {webkit,chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),web=path.join(root,'EmptyBox/Resources/Web'),out=path.join(root,'analysis/fixes222/keyboard-build18');fs.mkdirSync(out,{recursive:true});
const cases=[],measurements=[],mime={'.js':'application/javascript;charset=utf-8','.css':'text/css;charset=utf-8','.html':'text/html;charset=utf-8','.webp':'image/webp','.png':'image/png','.mp3':'audio/mpeg'};
const server=http.createServer((req,res)=>{const p=path.resolve(web,'.'+new URL(req.url,'http://localhost').pathname);if(!p.startsWith(web+path.sep)){res.writeHead(403).end();return;}fs.readFile(p,(e,b)=>{if(e){res.writeHead(404).end();return;}res.writeHead(200,{'content-type':mime[path.extname(p)]||'application/octet-stream'});res.end(b);});});
async function test(name,fn){try{await fn();cases.push({name,status:'PASS'});console.log('PASS',name);}catch(e){cases.push({name,status:'FAIL',error:e.stack});throw e;}}
async function run(name,engine,base){
 const browser=await engine.launch({headless:true,...(name==='chromium'&&process.platform==='win32'?{channel:'msedge'}:{})}),context=await browser.newContext({viewport:{width:414,height:896},locale:'zh-CN',isMobile:true,hasTouch:true}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await context.addInitScript(()=>{
  window.__UNIFIED_COMPANION_HOST__=true;window.__calls=[];
  localStorage.setItem('emptybox.daily.v3',JSON.stringify({settings:{homeVideos:false,proactive:false,voiceEnabled:false,profile:{onboarded:true,names:{load:'你',zuo:'你',lin:'你'},prefs:[]},companionProfile:{spriteFull:false,voiceEnabled:false,proactive:false,proactiveCalls:false,sleepReminder:false}},chats:{load:[],zuo:[],lin:[]},memories:{load:[{t:'键盘测试前的记忆',ts:1}]},day:{index:1,key:'2026-12-05',night:{}}}));
  window.webkit={messageHandlers:{emptybox:{postMessage(m){__calls.push(m);let value=true;if(m.action==='companion.pending')value=[];if(m.action==='notifications.status')value=false;if(m.action==='local.reply')value={text:'测试台词',emotion:'normal'};setTimeout(()=>window.__iosReply?.({id:m.id,value,error:null}),1);}}}};
 });
 await context.addInitScript({path:path.join(root,'EmptyBox/Resources/ios-bridge.js')});
 const metrics=()=>page.evaluate(()=>{const rect=selector=>{const el=document.querySelector(selector),r=el.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom};};const sprite=document.getElementById('sprite'),style=getComputedStyle(sprite);return {stage:rect('.stage'),sprite:rect('#sprite'),composer:rect('.composer'),input:rect('#input'),transform:style.transform,fit:style.objectFit,scrollY,viewportTop:visualViewport.offsetTop,visible:parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--companion-visible'))};});
 try{
  for(const [width,height]of [[414,896],[390,844],[320,568]])for(const cid of ['load','zj','lc']){
   await page.setViewportSize({width,height});await page.goto(base+'/Companion/index.html?keyboard-case='+width+'-'+cid+'#chat-'+cid);await page.waitForFunction(()=>window.__companionRouteReady);await page.emulateMedia({reducedMotion:'reduce'});
   assert.equal(await page.evaluate(()=>CompanionFeatures.state.current),cid,'The real route must open the requested character');
   for(const mode of ['small','full'])await test(name+':'+cid+'-'+width+'-'+mode+'-character-stationary-with-keyboard',async()=>{
    if(mode==='full')await page.click('#spriteMode');
    await page.locator('#sprite').evaluate(im=>im.decode());const imageSource=await page.locator('#sprite').getAttribute('src');assert.ok(imageSource.includes('/'+cid+'_')||imageSource.includes('/'+cid+'/'),'The requested artwork must be decoded: '+imageSource);await page.evaluate(height=>__iosKeyboard({layoutHeight:height,height:0}),height);const before=await metrics();
    assert.ok(before.sprite.y>=before.stage.y-1,'Character head is clipped even before typing: '+JSON.stringify(before));assert.equal(before.fit,'contain');
    await page.screenshot({path:path.join(out,name+'-'+cid+'-'+width+'-'+mode+'-before.png')});
    await page.locator('#input').focus();await page.fill('#input','输入时人物保持原位');
    for(const keyboard of [216, height===568?260:340, height===568?280:432,216]){
     await page.evaluate(({height,keyboard})=>__iosKeyboard({layoutHeight:height,height:keyboard}),{height,keyboard});const during=await metrics();
     for(const key of ['y','height']){assert.ok(Math.abs(before.stage[key]-during.stage[key])<=1,'Stage changed '+key+': '+JSON.stringify({before,during}));assert.ok(Math.abs(before.sprite[key]-during.sprite[key])<=1,'Character changed '+key+': '+JSON.stringify({before,during}));}
     assert.ok(during.sprite.y>=during.stage.y-1,'Head clipped during typing');assert.ok(during.input.y>=0&&during.input.bottom<=during.visible+2,JSON.stringify(during));assert.equal(during.scrollY,0);measurements.push({name,cid,width,height,mode,keyboard,before,during});
    }
    await page.screenshot({path:path.join(out,name+'-'+cid+'-'+width+'-'+mode+'-keyboard.png')});
    await page.locator('#input').blur();await page.evaluate(height=>__iosKeyboard({layoutHeight:height,height:0}),height);const after=await metrics();assert.ok(Math.abs(before.sprite.y-after.sprite.y)<=1);assert.ok(Math.abs(before.stage.height-after.stage.height)<=1);
    if(mode==='full')await page.click('#artExit');
   });
  }
  await test(name+':no-javascript-errors',async()=>assert.deepEqual(errors,[]));
 }finally{await context.close();await browser.close();}
}
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));try{const base='http://127.0.0.1:'+server.address().port;if(process.env.TEST_ENGINE!=='chromium')await run('webkit',webkit,base);if(process.env.TEST_ENGINE!=='webkit')await run('chromium',chromium,base);}catch(e){console.error(e);process.exitCode=1;}finally{fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({executedAt:new Date().toISOString(),cases,measurements,keyboard:'Injected actual native callback; not a physical iPhone or third-party keyboard'},null,2));server.close();}})();
