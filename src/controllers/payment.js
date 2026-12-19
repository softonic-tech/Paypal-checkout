import {config} from '../config/env.js';
import {HttpError} from '../middleware/errors.js';
import {googlePayConfig,pageHost} from '../services/paypal.js';
import {diagnoseBnpl} from '../services/bnpl.js';
import {services,requireService,readCustomer} from '../services/catalog.js';
import {createOrder,captureOrder,orderStatus,signService,verifyServiceToken} from '../services/orders.js';
export function clientConfig(req,res){if(!config.clientId||!config.secret)throw new HttpError(503,'PayPal credentials not configured');res.json({clientId:config.clientId,currency:config.currency,mode:config.mode,googlePayEnvironment:config.mode==='live'?'PRODUCTION':'TEST',businessName:'Multifam Home H&A LLC'});}
export function catalog(req,res){res.json({currency:config.currency,sample:true,services:services.map(service=>({...service,token:signService(service.id)}))});}
export function checkoutLink(req,res){const service=verifyServiceToken(req.query.service,req.query.token);res.json({serviceId:service.id,serviceName:service.name,amount:service.price,currency:service.currency});}
export async function googleConfig(req,res){const host=pageHost(req.get('origin'),req.get('referer'),config.origins,req.get('host'));const result=await googlePayConfig(host);if(!result.isEligible)throw new HttpError(503,'Google Pay is not eligible for this sandbox merchant');res.json(result);}
export async function bnplDiagnostic(req,res){if(config.mode!=='sandbox')throw new HttpError(404,'Not found');const host=pageHost(req.get('origin'),req.get('referer'),config.origins,req.get('host'));const service=requireService(typeof req.query.service==='string'?req.query.service:'sample-renovation-deposit');const googlePay=await googlePayConfig(host);const transactionInfo={countryCode:googlePay.countryCode||'US',currencyCode:service.currency,totalPriceStatus:'FINAL',totalPrice:service.price};res.json({...diagnoseBnpl({environment:'TEST',merchantEligible:googlePay.isEligible===true,allowedPaymentMethods:googlePay.allowedPaymentMethods,transactionInfo}),amountMatchesServerOrder:true,paypalSdk:'web-sdk/v6',serviceId:service.id});}
export async function create(req,res){readCustomer(req.body);const service=requireService(req.body?.serviceId);res.status(201).json(await createOrder(service.id));}
export async function status(req,res){res.json(await orderStatus(req.body?.id,req.body?.proof));}
export async function capture(req,res){res.json(await captureOrder(req.body?.id,req.body?.proof));}
