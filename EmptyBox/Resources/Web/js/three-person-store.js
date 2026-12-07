/* Independent namespace in the existing canonical backup. Never writes private/group chats. */
(() => {
 'use strict';
 const clone=x=>JSON.parse(JSON.stringify(x));
 function read(){const raw=Store.state.threePersonScene;return raw?.version===1?clone(raw):{version:1,background:'sakura',current:null,archives:[]};}
 function write(value){const next={...Store.state,threePersonScene:clone(value)};try{localStorage.setItem('emptybox.daily.v3',JSON.stringify(next));}catch(_){throw new Error('设备存储空间不足，场景未保存；原记录仍然保留。');}Store.state.threePersonScene=clone(value);Store.touch();}
 function open(){const scene=read();if(!scene.current||scene.current.endedAt){if(scene.current)scene.archives=[scene.current,...scene.archives].slice(0,4);scene.current={id:'three-'+crypto.randomUUID(),createdAt:Date.now(),messages:[],autoCount:0,draft:'',target:'all'};write(scene);}return scene.current;}
 function save(session){const scene=read();scene.current=clone(session);write(scene);}
 function background(id){const scene=read();scene.background=id;write(scene);}
 window.ThreePersonStore=Object.freeze({read,write,open,save,background});
})();
