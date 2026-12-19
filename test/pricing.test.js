import test from 'node:test';
import assert from 'node:assert/strict';
import {services,requireService} from '../src/services/catalog.js';

test('sample catalog prices are server values',()=>{
  assert.deepEqual(services.map(service=>service.price),['149.00','275.00','5000.00']);
  assert.equal(requireService('sample-hvac').price,'275.00');
});
test('client supplied amount is not part of service lookup',()=>{
  const requested={serviceId:'sample-inspection',amount:'0.01',price:'1.00'};
  assert.equal(requireService(requested.serviceId).price,'149.00');
  assert.notEqual(requireService(requested.serviceId).price,requested.amount);
});
test('renovation sample keeps the previous sandbox amount',()=>{
  assert.equal(requireService('sample-renovation-deposit').price,'5000.00');
  assert.equal(requireService('sample-renovation-deposit').currency,'USD');
});
