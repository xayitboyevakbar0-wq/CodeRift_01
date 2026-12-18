import assert from 'node:assert/strict'
import {Script} from 'node:vm'
import {DatabaseSync} from 'node:sqlite'
import {make,independentStep,judge} from '../app/tasks.js'
import {lessons,ranks,tech,matches,prizes} from '../app/common.js'
import {member,createGame,start,advance,stateFor} from '../app/match.js'
import {clean} from '../app/field.js'
assert.equal(lessons.length,30)
assert.equal(lessons.length,prizes.length)
assert.equal(lessons.length,ranks.length)
assert.equal(new Set(lessons.map(l=>l[0])).size,30)
const sql=new DatabaseSync(':memory:')
sql.exec('CREATE TABLE players(name TEXT,team TEXT,xp INTEGER,wins INTEGER)')
const validate=(i,lines)=>{
 const source=lines.join('\n')
 if(tech(i)==='JavaScript')new Script(source)
 if(tech(i)==='SQL')sql.prepare(source)
 if(tech(i)==='HTML'){
  const stack=[]
  for(const [,end,tag] of source.matchAll(/<(\/?)(\w+)[^>]*>/g)){
   if(end)assert.equal(stack.pop(),tag)
   else if(!['img','input'].includes(tag))stack.push(tag)
  }
  assert.deepEqual(stack,[])
 }
 if(tech(i)==='CSS')assert.equal(source.split('{').length,source.split('}').length)
}
let n=0
for(let i=0;i<30;i++){
 assert.deepEqual(lessons[i][2],make(i,11+i).steps.map(s=>s.answer))
 for(let seed=0;seed<32;seed++){
  const {steps}=make(i,seed)
  assert.equal(new Set(steps.map(s=>s.answer)).size,3)
  const options=steps.map((st,j)=>{
   const alt=independentStep(i,j,steps)
   assert(!judge(alt,st.answer),i+':'+st.answer)
   assert(alt.solo&&!alt.guided)
   for(const t of [st,alt]){
    assert(t.answer.length<=155&&t.title.length)
    assert(judge(t,' '+t.answer.trim()+' '))
    assert(!judge(t,t.answer+'?'))
   }
   return [st.answer,alt.answer]
  })
  for(let mask=0;mask<8;mask++){
   validate(i,options.map((pair,j)=>pair[(mask>>j)&1]));n++
  }
 }
}
assert(matches(27,'select name,wins from players','SELECT name, wins FROM players'))
assert(matches(0,'<H1>  Yulduz  </H1>','<h1>Yulduz</h1>'))
assert(!matches(8,'let hp = "90"','let hp = 90;'))
assert(!matches(26,'def a(x=7)','def a(x=7):'))
for(let i=0;i<30;i++){
 const g=createGame(2),m=member('a','Nova',i,prizes.slice(0,i))
 g.seats[0]=m;start(g,0)
 for(let j=0;j<3;j++){
  const step=m.steps.steps[j]
  const v=stateFor(g,'a','ABCDEF',1)
  assert.equal(v.mine.sample,null);assert.equal(v.mine.lines.length,j)
  assert(!('steps' in v.mine))
  m.ready=0
  advance(g,{a:clean({seq:j+1,cast:step.answer,target:1})},100*(j+1))
 }
 assert.equal(m.award,1);assert.equal(m.best[i],prizes[i]);assert.equal(m.level,(i+1)%30)
}
console.log('30 levels, 90 steps, progress, XP and '+n+' guided/independent combinations checked')

