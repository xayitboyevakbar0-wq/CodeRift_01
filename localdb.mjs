// Local adapter for the D1-style statements used by the two game APIs.
import { DatabaseSync } from 'node:sqlite'
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const target = new URL('./coderift.sqlite', import.meta.url)
const db = new DatabaseSync(process.env.RIFT_TEST==='1'?':memory:':fileURLToPath(target))
db.exec('PRAGMA busy_timeout=5000')
const dir = new URL('./drizzle/', import.meta.url)
const files = readdirSync(dir).filter(name=>name.endsWith('.sql')).sort()
function transaction(fn) {
  db.exec('BEGIN IMMEDIATE')
  try {
    const result=fn()
    db.exec('COMMIT')
    return result
  } catch (e) {
    db.exec('ROLLBACK')
    throw e
  }
}
transaction(()=>{
  const n = db.prepare('PRAGMA user_version').get().user_version
  for(const file of files.slice(n)) db.exec(readFileSync(new URL(file,dir),'utf8'))
  db.exec('PRAGMA user_version='+files.length)
})
function prepare(sql) {
  const stmt = db.prepare(sql)
  function bind(...params) {
    const run = ()=>({meta:stmt.run(...params)})
    const all = ()=>({results:stmt.all(...params)})
    return {bind, first:()=>stmt.get(...params), all, run, batch:()=>stmt.columns().length?all():run()}
  }
  return bind()
}
export const env = {DB:{prepare,batch(ops){return transaction(()=>ops.map(op=>op.batch()))}}}
