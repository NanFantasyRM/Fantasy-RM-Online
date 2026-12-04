import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { createHandler, commandFor } from './handler.mjs';

const sender='5511000000000';
const fixture={verifyToken:'test-verify',appSecret:'test-app',phoneId:'1234567',allowedSenders:new Set([sender])};
const url='https://fixture.invalid/whatsapp-bots';
const message=(id,body,from=sender)=>({id,from,type:'text',text:{body}});
function post(messages,phoneId=fixture.phoneId,signature=true) {
  const body=JSON.stringify({object:'whatsapp_business_account',entry:[{changes:[{
    field:'messages',value:{metadata:{phone_number_id:phoneId},messages},
  }]}]});
  const hash=createHmac('sha256',signature?fixture.appSecret:'different').update(body).digest('hex');
  return new Request(url,{method:'POST',headers:{'x-hub-signature-256':'sha256='+hash},body});
}

test('supports the six commands and the three bot names',()=>{
  assert.deepEqual(['/guardian','Sentinel RM','/tester','/status','/relatório','/ajuda'].map(commandFor),
    ['guardian.report','sentinel.status','tester.latest','bots.status','bots.report','bots.help']);
  assert.equal(commandFor('/block'),undefined);
});

test('queues only signed and allowed commands on the configured phone',async()=>{
  const queue=[];
  const handler=createHandler(fixture,batch=>queue.push(...batch));
  assert.equal((await handler(post([message('a','/ajuda')],fixture.phoneId,false))).status,403);
  assert.equal((await handler(post([message('a','/ajuda')],'1000000'))).status,200);
  assert.equal((await handler(post([message('b','Guardian RM'),message('b','Guardian RM'),
    message('c','/ajuda','5511999999999')]))).status,200);
  assert.deepEqual(queue,[{id:'b',from:sender,command:'guardian.report'}]);
});

test('validates the callback and fails closed if config or queue are unavailable',async()=>{
  const handler=createHandler(fixture,()=>{ throw Error('db down'); });
  let request=new Request(url+'?hub.mode=subscribe&hub.verify_token=test-verify&hub.challenge=abc');
  assert.equal(await (await handler(request)).text(),'abc');
  assert.equal((await handler(new Request(url+'?hub.mode=subscribe&hub.verify_token=no'))).status,403);
  assert.equal((await handler(post([message('a','/status')]))).status,503);
  assert.equal((await createHandler({...fixture,appSecret:''},()=>{})(request)).status,503);
});
