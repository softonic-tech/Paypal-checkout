import {join} from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import {config} from './config/env.js';
import {paymentRoutes} from './routes/payment.js';
import {webhookRoutes} from './routes/webhook.js';
import {errorHandler,HttpError} from './middleware/errors.js';

const sdkOrigins=['https://www.paypal.com','https://www.sandbox.paypal.com','https://www.paypalobjects.com','https://pay.google.com','https://payments.google.com','https://www.google.com','https://google.com','https://www.gstatic.com'];
export const app=express();
app.disable('x-powered-by');
app.use(helmet({
 crossOriginOpenerPolicy:false,
 crossOriginResourcePolicy:{policy:'cross-origin'},
 contentSecurityPolicy:{directives:{
  defaultSrc:["'self'"],
  scriptSrc:["'self'","'unsafe-inline'",...sdkOrigins],
  scriptSrcElem:["'self'","'unsafe-inline'",...sdkOrigins],
  styleSrc:["'self'","'unsafe-inline'",...sdkOrigins],
  imgSrc:["'self'",'data:','blob:',...sdkOrigins],
  fontSrc:["'self'",'data:',...sdkOrigins],
  connectSrc:["'self'",'https://api-m.sandbox.paypal.com','https://api-m.paypal.com','https://api.sandbox.paypal.com',...sdkOrigins],
  frameSrc:["'self'",'blob:',...sdkOrigins],
  workerSrc:["'self'",'blob:'],
  objectSrc:["'none'"],
  baseUri:["'self'"],
  formAction:["'self'",...sdkOrigins]
 }}
}));
app.use(express.json({limit:'256kb'}));
app.get('/api/health',(req,res)=>res.json({ok:true,mode:config.mode,configured:Boolean(config.clientId&&config.secret)}));
app.use('/api/paypal/webhook',webhookRoutes);
app.use('/api/paypal',cors({origin:config.origins}),rateLimit({windowMs:60000,limit:30}),paymentRoutes);
app.get('/',(req,res)=>res.redirect('/checkout.html'));
app.use(express.static(join(import.meta.dirname,'../public')));
app.use((req,res,next)=>next(new HttpError(404,'Not found')));
app.use(errorHandler);
export default app;
