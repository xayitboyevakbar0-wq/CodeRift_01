import assert from 'node:assert/strict'
import {defaults,validate,settings,lookScale} from '../app/settings.js'
assert.deepEqual(validate(null),defaults)
assert.deepEqual(validate({mouse:'foo',ads:Infinity,stats:'true',quality:'broken'}),defaults)
assert.deepEqual(validate({ads:700,fov:12,touch:0,quality:'fast'}),{...defaults,ads:150,fov:55,touch:10,quality:'fast'})
const normal=lookScale(false,false)
assert(Math.abs(normal-.00262)<1e-8)
settings.mouse=175;settings.touch=65;settings.ads=50
assert.equal(lookScale(false,true),lookScale(false,false)/2)
assert.equal(lookScale(true,true),lookScale(true,false)/2)
assert(Math.abs(lookScale(true,false)/normal-.65)<.0001)
assert(Math.abs(lookScale(false,false)/normal-1.75)<.0001)
console.log('Mouse, scope, touch scales and bad saved preferences passed')
