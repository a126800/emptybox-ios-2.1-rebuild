const assert=require('node:assert/strict'),E=require('../EmptyBox/Resources/Web/js/ludo-engine.js');let g;
function test(name,fn){fn();console.log('PASS',name)}
test('new game has four players and four tokens',()=>{g=E.initial();assert.deepEqual(g.players.map(p=>p.id),['you','load','zuo','lin']);assert.ok(g.players.every(p=>p.tokens.length===4&&p.tokens.every(x=>x===-1)));});
test('six launches a token and grants extra turn',()=>{g=E.initial();g=E.roll(g,'you',6);assert.deepEqual(E.legalMoves(g),[0,1,2,3]);g=E.move(g,'you',0);assert.equal(g.players[0].tokens[0],0);assert.equal(g.phase,'roll');assert.equal(g.turn,0);});
test('non-six cannot launch and legal movement is exact',()=>{g=E.initial();g=E.roll(g,'you',3);assert.deepEqual(E.legalMoves(g),[]);assert.equal(g.turn,1);g=E.roll(g,'load',6);g=E.move(g,'load',0);g=E.roll(g,'load',2);assert.equal(E.legalMoves(g).includes(0),true);g=E.move(g,'load',0);assert.equal(g.players[1].tokens[0],2);});
test('capture sends opponent home on unsafe shared cell',()=>{g=E.initial();g.players[0].tokens[0]=12;g.players[1].tokens[0]=50;g.turn=1;g.phase='roll';g=E.roll(g,'load',1);g=E.move(g,'load',0);assert.equal(g.players[0].tokens[0],-1);});
test('safe cell does not capture',()=>{g=E.initial();g.players[0].tokens[0]=8;g.players[1].tokens[0]=46;g.turn=1;g.phase='roll';g=E.roll(g,'load',1);g=E.move(g,'load',0);assert.equal(g.players[0].tokens[0],8);});
test('exact finish and win',()=>{g=E.initial();g.players[0].tokens=[55,56,56,56];g.turn=0;g.phase='roll';g=E.roll(g,'you',1);g=E.move(g,'you',0);assert.equal(g.winner,'you');assert.equal(g.phase,'finished');});
test('illegal token selection does not mutate state',()=>{g=E.initial();g=E.roll(g,'you',4);const before=JSON.stringify(g);assert.throws(()=>E.move(g,'you',0));assert.equal(JSON.stringify(g),before);});
console.log('TOTAL 7 PASS');
