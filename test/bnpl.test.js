import test from 'node:test';
import assert from 'node:assert/strict';
import {bnplAmountStatus,diagnoseBnpl,financingProvider,inspectBnplPaymentData,productionGatewayAllowed,inspectAmountAllowed,INSPECT_AMOUNTS,APPROVED_MERCHANT_ID,APPROVED_WEBSITE} from '../src/services/bnpl.js';
import {validateOrder,assertLiability} from '../src/services/orders.js';
import {requireService} from '../src/services/catalog.js';
import {liveChargesBlocked} from '../src/config/env.js';
import {readInspectResult} from '../src/services/bnpl.js';
const paypalCard={type:'CARD',parameters:{allowedAuthMethods:['PAN_ONLY','CRYPTOGRAM_3DS'],allowedCardNetworks:['MASTERCARD','DISCOVER','VISA','AMEX'],billingAddressRequired:true,assuranceDetailsRequired:true},tokenizationSpecification:{type:'PAYMENT_GATEWAY',parameters:{gateway:'paypalsb',gatewayMerchantId:'present'}}};
function request(amount){return {environment:'TEST',merchantEligible:true,allowedPaymentMethods:[paypalCard],transactionInfo:{countryCode:'US',currencyCode:'USD',totalPriceStatus:'FINAL',totalPrice:amount}};}
for (const amount of ['100.00','1000.00','4999.00','5000.00']) {test(amount+' is inside Affirm and Klarna cart ranges',()=>{const status=bnplAmountStatus(amount);assert.equal(status.affirm,true);assert.equal(status.klarna,true);const report=diagnoseBnpl(request(amount));assert.equal(report.configurationEligible,true);assert.equal(report.merchantBnplEligibility,'eligible');assert.equal(report.customerEligibility,'undetermined');});}
test('5001.00 remains inside Affirm and outside Klarna',()=>{const status=bnplAmountStatus('5001.00');assert.equal(status.affirm,true);assert.equal(status.klarna,false);const report=diagnoseBnpl(request('5001.00'));assert.equal(report.affirmAmountEligible,true);assert.equal(report.klarnaAmountEligible,false);assert.equal(report.configurationEligible,true);});
test('5000.00 checkout request passes the BNPL card checks',()=>{const report=diagnoseBnpl(request('5000.00'));assert.equal(report.googlePayEnvironment,'TEST');assert.equal(report.panOnly,true);assert.equal(report.visa,true);assert.equal(report.creditCards,'allowed by default');assert.equal(report.currency,'USD');assert.equal(report.amount,'5000.00');assert.deepEqual(report.missingConfiguration,[]);});
test('missing PAN_ONLY is reported and left unchanged',()=>{const card={...paypalCard,parameters:{...paypalCard.parameters,allowedAuthMethods:['CRYPTOGRAM_3DS']}};const report=diagnoseBnpl({...request('5000.00'),allowedPaymentMethods:[card]});assert.equal(report.panOnly,false);assert.ok(report.missingConfiguration.includes('PAN_ONLY'));});
test('financing name comes only from Affirm or Klarna',()=>{assert.equal(financingProvider('Affirm'),'Affirm');assert.equal(financingProvider('Klarna Pay later'),'Klarna');assert.equal(financingProvider('Visa •••• 1111'),null);});

function mockedBnplPaymentData(provider){
  return {
    apiVersion:2,
    apiVersionMinor:0,
    paymentMethodData:{
      type:'CARD',
      description:provider,
      info:{cardNetwork:'VISA',cardDetails:'0000'},
      tokenizationData:{type:'PAYMENT_GATEWAY',token:'mocked-bnpl-response-not-an-official-token'}
    }
  };
}

function mockedGooglePayVisaOrder(serviceId, amount){
  const service=requireService(serviceId);
  return {
    intent:'CAPTURE',
    status:'APPROVED',
    purchase_units:[{reference_id:service.id,amount:{value:amount||service.price,currency_code:service.currency}}],
    payment_source:{google_pay:{card:{brand:'VISA',type:'CREDIT',authentication_result:{liability_shift:'POSSIBLE'}}}}
  };
}

test('mocked Affirm response is identified and is not an official token',()=>{
  const inspected=inspectBnplPaymentData(mockedBnplPaymentData('Affirm'));
  assert.equal(inspected.provider,'Affirm');
  assert.equal(inspected.cardNetwork,'VISA');
  assert.equal(inspected.virtualVisaShape,true);
  assert.equal(inspected.officialToken,false);
  assert.equal(inspected.availabilityConfirmed,false);
});

test('mocked Klarna response is identified and is not an official token',()=>{
  const inspected=inspectBnplPaymentData(mockedBnplPaymentData('Klarna'));
  assert.equal(inspected.provider,'Klarna');
  assert.equal(inspected.cardNetwork,'VISA');
  assert.equal(inspected.virtualVisaShape,true);
  assert.equal(inspected.officialToken,false);
  assert.equal(inspected.availabilityConfirmed,false);
});

test('mocked Visa Google Pay order still uses the server catalog amount',()=>{
  const order=mockedGooglePayVisaOrder('sample-renovation-deposit');
  assert.equal(validateOrder(order).price,'5000.00');
  assert.doesNotThrow(()=>assertLiability(order));
});

test('mocked BNPL description does not override a forged order amount',()=>{
  const inspected=inspectBnplPaymentData(mockedBnplPaymentData('Affirm'));
  assert.equal(inspected.provider,'Affirm');
  assert.throws(()=>validateOrder(mockedGooglePayVisaOrder('sample-renovation-deposit','0.01')));
});

test('mocked configuration pass does not confirm BNPL availability',()=>{
  const report=diagnoseBnpl(request('5000.00'));
  assert.equal(report.configurationEligible,true);
  assert.equal(report.merchantBnplEligibility,'eligible');
  assert.equal(report.customerEligibility,'undetermined');
  assert.match(report.sandboxLimitation,/TEST mode/);
  assert.equal(report.googlePayConsoleStatus,'active');
  assert.equal(report.nativeBnplCompatibility,'confirmed-for-pan-only-visa');
  assert.equal(report.approvedWebsite,APPROVED_WEBSITE);
  assert.equal(report.googlePayMerchantId,APPROVED_MERCHANT_ID);
  assert.equal(report.separateBnplAccountsRequired,false);
  assert.equal(report.testModeBnplDisplayed,false);
  assert.equal(report.sandboxBnplTokensExist,false);
});

test('inspection amounts are the three sample catalog prices',()=>{
  assert.deepEqual([...INSPECT_AMOUNTS],['149.00','275.00','5000.00']);
  assert.equal(inspectAmountAllowed('149.00'),true);
  assert.equal(inspectAmountAllowed('275.00'),true);
  assert.equal(inspectAmountAllowed('5000.00'),true);
  assert.equal(inspectAmountAllowed('35.00'),false);
});

test('production inspection rejects the sandbox gateway',()=>{
  assert.equal(productionGatewayAllowed('paypalsb'),false);
  assert.equal(productionGatewayAllowed(''),false);
  assert.equal(productionGatewayAllowed('example'),false);
  assert.equal(productionGatewayAllowed('paypal'),true);
  assert.equal(productionGatewayAllowed('paypalppcp'),true);
});

test('live PayPal mode blocks charges',()=>{
  assert.equal(liveChargesBlocked({mode:'live',liveEnabled:false}),true);
  assert.equal(liveChargesBlocked({mode:'sandbox',liveEnabled:true}),true);
  assert.equal(liveChargesBlocked({mode:'sandbox',liveEnabled:false}),false);
});

test('inspection result rejects a payment token and never marks a charge',()=>{
  assert.equal(readInspectResult({provider:'Affirm',token:'secret'}),null);
  assert.equal(readInspectResult({provider:'Affirm',paymentMethodData:{tokenizationData:{token:'secret'}}}),null);
  assert.equal(readInspectResult({provider:'Klarna',pan:'4111111111111111'}),null);
  assert.deepEqual(readInspectResult({provider:'Klarna',cardNetwork:'VISA'}),{provider:'Klarna',cardNetwork:'VISA',charged:false,authorized:false});
});
