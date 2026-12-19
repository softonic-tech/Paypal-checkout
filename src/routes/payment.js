import {Router} from 'express';
import {clientConfig,catalog,checkoutLink,googleConfig,bnplDiagnostic,create,status,capture} from '../controllers/payment.js';
import { createRequire } from 'module';

var require = createRequire(import.meta.url);
var module = { exports: {} };

export const paymentRoutes=Router();
paymentRoutes.get('/config',clientConfig);
paymentRoutes.get('/catalog',catalog);
paymentRoutes.get('/checkout-link',checkoutLink);
paymentRoutes.get('/googlepay-config',googleConfig);
paymentRoutes.get('/bnpl-diagnostic',bnplDiagnostic);
paymentRoutes.post('/create-order',create);
paymentRoutes.post('/order-status',status);
paymentRoutes.post('/capture-order',capture);
