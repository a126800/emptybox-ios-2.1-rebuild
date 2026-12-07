/* Built-ins stay bundled; custom images are persisted by the existing native bridge. */
(() => {
 'use strict';
 const builtins=Object.freeze([['sakura','樱花河岸小路'],['door-dusk','住宅门口·黄昏'],['street-sunset','街道·夕阳'],['street-night','街道·夜幕'],['studio','画室'],['corridor','校园连廊'],['door-night','住宅门口·夜晚']].map(([id,name])=>({id,name,url:'assets/three-person/'+id+'.webp',thumbnail:'assets/three-person/'+id+'-thumb.webp',builtin:true})));
 let custom=[];
 const request=(action,args={})=>IOSBridge.request(action,args);
 async function list(){custom=await request('scene.background.list');return[...builtins,...custom];}
 async function get(id){const item=builtins.find(x=>x.id===id);if(item)return item;const result=await request('scene.background.image',{id});return{...result,name:'自定义背景',builtin:false};}
 async function choose(){const result=await request('scene.background.import');return result.cancelled?null:{...result,name:'自定义背景',builtin:false};}
 async function remove(id){if(builtins.some(x=>x.id===id))throw new Error('内置背景不能删除');await request('scene.background.remove',{id});}
 window.ThreePersonBackgrounds=Object.freeze({builtins,list,get,choose,remove});
})();
