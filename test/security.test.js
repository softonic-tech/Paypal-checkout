import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {app} from '../src/app.js';
import {readInspectResult,productionGatewayAllowed} from '../src/services/bnpl.js';

const origin='http://localhost:5000';

async function withServer(run){
  const server=app.listen(0);
  await new Promise(resolve=>server.once('listening',resolve));
  const {port}=server.address();
  try{await run('http://127.0.0.1:'+port);}
  finally{await new Promise(resolve=>server.close(resolve));}
}

async function request(base,path,{method='GET',headers={},body}={}){
  const response=await fetch(base+path,{method,headers:{Origin:origin,...headers},body});
  const payload=await response.json().catch(()=>({}));
  return {status:response.status,body:payload};
}

test('inspection config never returns the sandbox gateway and cannot charge',async()=>{
  await withServer(async base=>{
    const inspect=await request(base,'/api/paypal/bnpl-inspect-config');
    assert.equal(inspect.status,200);
    assert.equal(inspect.body.createOrderAllowed,false);
    assert.equal(inspect.body.authorizationAllowed,false);
    assert.equal(inspect.body.captureAllowed,false);
    assert.equal(inspect.body.liveChargesBlocked,true);
    assert.equal(inspect.body.merchantId,'BCR2DN6D6LSMFTQR');
    assert.equal(inspect.body.approvedWebsite,'paypal-checkout-two.vercel.app');
    assert.deepEqual(inspect.body.amounts,['149.00','275.00','5000.00']);
    assert.notEqual(inspect.body.gateway,'paypalsb');
    if(inspect.body.ready)assert.equal(productionGatewayAllowed(inspect.body.gateway),true);
    else assert.equal(inspect.body.gateway,null);
  });
});

test('inspection header blocks create and capture',async()=>{
  await withServer(async base=>{
    const created=await request(base,'/api/paypal/create-order',{method:'POST',headers:{'Content-Type':'application/json','X-Bnpl-Inspect':'1'},body:JSON.stringify({serviceId:'sample-inspection',customerName:'Sandbox Tester',customerEmail:'sandbox.tester@example.com'})});
    const captured=await request(base,'/api/paypal/capture-order',{method:'POST',headers:{'Content-Type':'application/json','X-Bnpl-Inspect':'1'},body:JSON.stringify({id:'TESTORDERID12',proof:'a'.repeat(64)})});
    assert.equal(created.status,503);
    assert.equal(captured.status,503);
    assert.match(created.body.error,/blocked/);
    assert.match(captured.body.error,/blocked/);
  });
});

test('inspection result stays off and rejects payment tokens',async()=>{
  await withServer(async base=>{
    const result=await request(base,'/api/paypal/bnpl-inspect-result',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({provider:'Affirm',cardNetwork:'VISA'})});
    assert.equal(result.status,503);
  });
  assert.equal(readInspectResult({provider:'Affirm',token:'secret'}),null);
  assert.equal(readInspectResult({provider:'Klarna',paymentData:{}}),null);
  assert.equal(readInspectResult({provider:'Affirm',cardNumber:'4111111111111111'}),null);
  assert.deepEqual(readInspectResult({provider:'Affirm',cardNetwork:'VISA'}),{provider:'Affirm',cardNetwork:'VISA',charged:false,authorized:false});
});

test('unlisted origins cannot load Google Pay or inspection config',async()=>{
  await withServer(async base=>{
    const googlePay=await fetch(base+'/api/paypal/googlepay-config',{headers:{Origin:'https://evil.example'}});
    const inspect=await fetch(base+'/api/paypal/bnpl-inspect-config',{headers:{Origin:'https://evil.example'}});
    assert.equal(googlePay.status,403);
    assert.equal(inspect.status,403);
  });
});

test('inspection page does not create, confirm, or capture a payment',()=>{
  const page=readFileSync(new URL('../public/bnpl-inspect.html',import.meta.url),'utf8');
  assert.equal(page.includes('create-order'),false);
  assert.equal(page.includes('capture-order'),false);
  assert.equal(page.includes('confirmOrder'),false);
  assert.equal(page.includes('web-sdk'),false);
  assert.match(page,/paypal-checkout-two\.vercel\.app/);
  assert.match(page,/BCR2DN6D6LSMFTQR/);
  assert.match(page,/149\.00/);
  assert.match(page,/275\.00/);
  assert.match(page,/5000\.00/);
  assert.match(page,/transactionState: "ERROR"/);
});

test('sandbox checkout stays on TEST and does not open production inspection',()=>{
  const page=readFileSync(new URL('../public/checkout.html',import.meta.url),'utf8');
  assert.match(page,/environment: "TEST"/);
  assert.equal(page.includes('environment: "PRODUCTION"'),false);
  assert.match(page,/googlePayEnvironment !== "TEST"/);
  assert.match(page,/sandbox\.paypal\.com\/web-sdk\/v6\/core/);
});
