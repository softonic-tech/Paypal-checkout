import {config} from '../config/env.js';
import {HttpError} from '../middleware/errors.js';
import {googlePayConfig,pageHost} from '../services/paypal.js';
import {createOrder,captureOrder,orderStatus} from '../services/orders.js';
export function clientConfig(req,res){if(!config.clientId||!config.secret)throw new HttpError(503,'PayPal credentials not configured');res.json({clientId:config.clientId,amount:config.amount,currency:config.currency,mode:config.mode,googlePayEnvironment:config.mode==='live'?'PRODUCTION':'TEST'});}
export async function googleConfig(req,res){const host=pageHost(req.get('origin'),req.get('referer'),config.origins,req.get('host'));const result=await googlePayConfig(host);if(!result.isEligible)throw new HttpError(503,'Google Pay is not eligible for this sandbox merchant');res.json(result);}
export async function create(req,res){res.status(201).json(await createOrder());}
export async function status(req,res){res.json(await orderStatus(req.body?.id,req.body?.proof));}
export async function capture(req,res){res.json(await captureOrder(req.body?.id,req.body?.proof));}
