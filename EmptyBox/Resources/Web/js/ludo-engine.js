/* Deterministic four-player Ludo rules. Storage/UI/AI are deliberately outside this module. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LudoEngine=api;})(typeof window==='object'?window:globalThis,function(){
 'use strict';
 const PLAYERS=Object.freeze(['you','load','zuo','lin']);
 const NAMES=Object.freeze({you:'你',load:'Load',zuo:'左见',lin:'林创'});
 const OFFSETS=Object.freeze({you:0,load:13,zuo:26,lin:39});
 const SAFE=Object.freeze([0,8,13,21,26,34,39,47]);
 const FINISH=56,MAX_EXTRA=3;
 // One visual source of truth. Coordinates are always [row, column], never [x, y].
 const TEAMS=Object.freeze({you:{color:'#4d9fdd',corner:'home-nw',slots:[[2,2],[2,4],[4,2],[4,4]],lane:[[7,2],[7,3],[7,4],[7,5]],gate:[7,1]},load:{color:'#df6e78',corner:'home-ne',slots:[[2,10],[2,12],[4,10],[4,12]],lane:[[2,7],[3,7],[4,7],[5,7]],gate:[1,7]},zuo:{color:'#d5ae42',corner:'home-se',slots:[[10,10],[10,12],[12,10],[12,12]],lane:[[7,12],[7,11],[7,10],[7,9]],gate:[7,13]},lin:{color:'#43ad83',corner:'home-sw',slots:[[10,2],[10,4],[12,2],[12,4]],lane:[[12,7],[11,7],[10,7],[9,7]],gate:[13,7]}});
 const route=[];
 for(let c=1;c<=5;c++)route.push([6,c]);for(let r=5;r>=0;r--)route.push([r,6]);route.push([0,7],[0,8]);for(let r=1;r<=5;r++)route.push([r,8]);for(let c=9;c<=14;c++)route.push([6,c]);route.push([7,14],[8,14]);for(let c=13;c>=9;c--)route.push([8,c]);for(let r=9;r<=14;r++)route.push([r,8]);route.push([14,7],[14,6]);for(let r=13;r>=9;r--)route.push([r,6]);for(let c=5;c>=0;c--)route.push([8,c]);route.push([7,0],[6,0]);
 // Start on the outside corner so the last shared square joins the home entrance, not a diagonal.
 route.unshift(route.pop());
 const BOARD_ROUTE=Object.freeze(route.map(point=>Object.freeze(point)));
 function boardPoint(id,progress,index=0){
  const team=TEAMS[id];if(!team)throw Error('棋盘角色无效');
  if(progress===-1)return [...team.slots[index]];
  if(progress===FINISH){const finals={you:[[7,6.25],[7.35,6.6],[6.65,6.6],[7,6.95]],load:[[6.25,7],[6.6,6.65],[6.6,7.35],[6.95,7]],zuo:[[7,7.75],[6.65,7.4],[7.35,7.4],[7,7.05]],lin:[[7.75,7],[7.4,7.35],[7.4,6.65],[7.05,7]]};return finals[id][index];}
  if(progress>=52)return [...team.lane[progress-52]];
  return [...BOARD_ROUTE[(OFFSETS[id]+progress)%52]];
 }
 const clone=x=>JSON.parse(JSON.stringify(x));
 const initial=(archives=[])=>({version:1,id:'ludo-'+(crypto.randomUUID?crypto.randomUUID():Date.now()),createdAt:Date.now(),players:PLAYERS.map(id=>({id,name:NAMES[id],tokens:[-1,-1,-1,-1]})),turn:0,dice:null,extra:0,phase:'roll',winner:null,archives:clone(archives),log:[],messages:[],updatedAt:Date.now()});
 function player(g,id){return g.players.find(p=>p.id===id);}
 function routePosition(id,progress){return progress<0||progress>=52?null:(OFFSETS[id]+progress)%52;}
 function goalLanePosition(id,progress){return progress<52||progress>FINISH?null:{id,step:progress-51};}
 function legal(g,id,dice=g.dice){const p=player(g,id);if(!p||!Number.isInteger(dice)||dice<1||dice>6)return[];return p.tokens.map((pos,i)=>{if(pos===FINISH)return false;if(pos===-1)return dice===6;if(pos+dice>FINISH)return false;return true;}).map((ok,i)=>ok?i:null).filter(i=>i!==null);}
 function assertTurn(g,id){if(g.paused)throw Error('棋局已暂停');if(g.phase!=='roll'&&g.phase!=='choose')throw Error('当前不是掷骰阶段');if(g.players[g.turn].id!==id)throw Error('还没轮到'+NAMES[id]);}
 function roll(g,id,value){const next=clone(g);assertTurn(next,id);if(next.phase!=='roll')throw Error('请先完成本次走棋');const dice=value===undefined?1+Math.floor(Math.random()*6):Number(value);if(!Number.isInteger(dice)||dice<1||dice>6)throw Error('骰子点数无效');next.dice=dice;next.lastDice=dice;const moves=legal(next,id,dice);next.phase=moves.length?'choose':'advance';next.log.push({type:'roll',player:id,dice,noLegal:moves.length===0,at:Date.now()});if(!moves.length)advance(next);return next;}
 function move(g,id,index){const next=clone(g);if(next.phase!=='choose')throw Error('当前没有可移动棋子');assertTurn(next,id);if(!legal(next,id,next.dice).includes(index))throw Error('这枚棋子不能按当前点数移动');const p=player(next,id),before=p.tokens[index];p.tokens[index]=before===-1?0:before+next.dice;const landed=routePosition(id,p.tokens[index]);let captured=[];if(landed!==null&&!SAFE.includes(landed)){for(const other of next.players)if(other.id!==id)other.tokens=other.tokens.map((pos,i)=>{if(routePosition(other.id,pos)===landed){captured.push({player:other.id,index:i});return -1;}return pos;});}next.log.push({type:'move',player:id,index,from:before,to:p.tokens[index],landed,captured,at:Date.now()});if(p.tokens.every(x=>x===FINISH)){next.winner=id;next.phase='finished';next.log.push({type:'win',player:id,at:Date.now()});return next;}if(next.dice===6&&next.extra<MAX_EXTRA){next.extra++;next.phase='roll';next.log.push({type:'extra',player:id,at:Date.now()});}else advance(next);return next;}
 function advance(g){g.dice=null;g.extra=0;g.turn=(g.turn+1)%g.players.length;g.phase='roll';return g;}
 function event(g){return g.log[g.log.length-1]||null;}
 function legalMoves(g){return g.phase==='choose'?legal(g,g.players[g.turn].id,g.dice):[];}
 return Object.freeze({PLAYERS,NAMES,SAFE,FINISH,MAX_EXTRA,TEAMS,BOARD_ROUTE,boardPoint,initial,clone,player,routePosition,goalLanePosition,legal,legalMoves,roll,move,advance,event});
});
