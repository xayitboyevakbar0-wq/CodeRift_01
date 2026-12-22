import assert from 'node:assert/strict'
import {make,independentStep,promptFor} from '../app/tasks.js'
import {inspect} from '../app/workbook.js'
import {simulation} from '../app/editor.js'
import {createGame,member,start,advance,stateFor} from '../app/match.js'
import {clean} from '../app/field.js'
const check=(i,...lines)=>inspect(make(i,i+11).steps,lines).error
assert(!check(0,'<H2>O‘yin • Akbar 🇺🇿</H2>', '<em>CodeRift</em>','<p>2 > 1</p>'))
for(const line of ['<h2></h2>','<h2>  </h2>','<h2>A</h1>','<h2 onclick="a()">B</h2>','<h2><script>1</script></h2>','<h2>A</h2><b>2</b>'])assert(check(0,line))
assert(!check(12,'<img alt="IT markaz" id="onyx" src="luna.png" />'))
assert(check(2,'<p id="sky">A</p>','<a href="#abc">B</a>'))
assert(!check(5,'.akbar {color:#23d;}','.akbar {background: green}', '.akbar {border-color:black;}'))
assert(check(5,'.akbar {color:#23d;}','.other {background: green}'))
assert(check(5,'.akbar {color:url(bad)}'))
const js=['let jon = 88',`const ism = "Akbar"`,'jon = jon + 35']
assert(!check(8,...js));assert.equal(simulation(8,js),'jon = 123 · ism = Akbar')
assert(check(8,...js.slice(0,2),'jon = pulse + 35'))
assert(check(8,js[0],`const jon = "Akbar"`))
assert(check(8,'let class = 88'))
assert(!check(10,'function hisob(x){return x+5}', 'const bal=hisob(25)','console.log(bal*5)'))
const py=['ism = "Ali"', 'ball = 7 * 35',`print(ism,'yutdi',ball)`]
assert(!check(24,...py));assert.equal(simulation(24,py),'Ali yutdi 245')
assert(!check(29,'select team as guruh, MAX(xp) AS ball from players','WHERE wins > 2 GROUP BY team','order by ball asc limit 2;'))
assert(check(29,'select team as guruh, MAX(xp) AS ball from players','WHERE wins > 2 GROUP BY team','order by score asc limit 2;'))
for(let i=0;i<30;i++)for(let seed=0;seed<16;seed++){
 const {steps}=make(i,seed)
 const pairs=steps.map((s,j)=>[s,independentStep(i,j,steps)])
 for(let mask=0;mask<8;mask++){
  const rows=pairs.map((pair,j)=>pair[(mask>>j)&1])
  assert(!inspect(rows,rows.map(s=>s.answer)).error,'level '+i+' seed '+seed)
 }
}
const g=createGame(2),m=member('a','Nova',0,[])
m.steps=make(0,0);g.seats[0]=m;start(g,0)
let seq=0
function send(cast,previous=[]){
 m.ready=0
 advance(g,{a:clean({seq:++seq,cast,previous,target:1})},100*seq)
 return stateFor(g,'a','ABCDEF',1).mine
}
m.steps.steps[0].guided=true
const sample=promptFor(m).sample
assert(send(sample).solo)
assert.equal(send(sample.toUpperCase()).correct,0)
assert.equal(send('<h1>Akbar</h1>').correct,1)
assert.equal(send('<p>Salom</p>',['<h2>Xato</h2>']).correct,1)
assert.equal(m.casts,2)
assert.deepEqual(send('<p>Salom</p>',['<h1>IT markaz</h1>']).lines,['<h1>IT markaz</h1>','<p>Salom</p>'])
assert.equal(m.casts,3)
assert.equal(send('<strong>G‘alaba</strong>',['<h1>IT markaz</h1>','<p>Salom</p>']).level,1)
const steps=make(8,19)
steps.steps[0].written='let orion = 88;'
steps.steps[1].guided=true
const hint=promptFor({steps,correct:1})
assert(!inspect(steps.steps,[...hint.lines,hint.sample]).error)
console.log('Custom text, bindings, safe previews, all lesson variants, replay, edits and XP OK')
