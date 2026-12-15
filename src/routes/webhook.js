import {Router} from 'express';
import {config} from '../config/env.js';
import {paypal} from '../services/paypal.js';
import {HttpError} from '../middleware/errors.js';
export const webhookRoutes=Router();
webhookRoutes.post('/',async(req,res)=>{if(!config.webhookId)throw new HttpError(503,'Webhook not configured');const fields={auth_algo:'paypal-auth-algo',cert_url:'paypal-cert-url',transmission_id:'paypal-transmission-id',transmission_sig:'paypal-transmission-sig',transmission_time:'paypal-transmission-time'};const body={webhook_id:config.webhookId,webhook_event:req.body};for(const [key,header] of Object.entries(fields)){body[key]=req.get(header);if(!body[key])throw new HttpError(400,'Missing signature headers');}const result=await paypal('/v1/notifications/verify-webhook-signature',{method:'POST',body});if(result.verification_status!=='SUCCESS')throw new HttpError(400,'Invalid webhook signature'); // Add durable, idempotent event processing before production.
console.info('Verified webhook',req.body.id,req.body.event_type);res.sendStatus(200);});
