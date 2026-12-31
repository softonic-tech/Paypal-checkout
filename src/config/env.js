import {existsSync} from 'node:fs';
import dotenv from 'dotenv';
dotenv.config();
if (existsSync('.env.local')) dotenv.config({path:'.env.local',override:true});
const mode = process.env.PAYPAL_MODE || 'sandbox';
if (!['sandbox','live'].includes(mode)) throw new Error('Invalid PAYPAL_MODE');
const amount = process.env.PAYMENT_AMOUNT || '5000.00';
if (!/^\d+\.\d{2}$/.test(amount) || Number(amount)<=0) throw new Error('Invalid PAYMENT_AMOUNT');
export function deploymentOrigins(base = process.env.ALLOWED_ORIGINS || 'http://localhost:5000', env = process.env) {
  const list = String(base).split(',').map(item => item.trim()).filter(Boolean);
  for (const key of ['VERCEL_URL', 'VERCEL_BRANCH_URL', 'VERCEL_PROJECT_PRODUCTION_URL']) {
    const host = env[key];
    if (host) list.push('https://' + String(host).replace(/^https?:\/\//, '').replace(/\/$/, ''));
  }
  return [...new Set(list)];
}
export function liveChargesBlocked(settings = {mode, liveEnabled: process.env.ENABLE_LIVE_PAYMENTS === 'true'}) {
  return settings.mode === 'live' || settings.liveEnabled === true;
}
export const config = Object.freeze({port:Number(process.env.PORT || 5000),mode,amount,currency:process.env.PAYMENT_CURRENCY || 'USD',clientId:process.env.PAYPAL_CLIENT_ID,secret:process.env.PAYPAL_CLIENT_SECRET,webhookId:process.env.PAYPAL_WEBHOOK_ID,origins:deploymentOrigins(),base:mode==='live'?'https://api-m.paypal.com':'https://api-m.sandbox.paypal.com',liveEnabled:process.env.ENABLE_LIVE_PAYMENTS==='true',googlePayConsoleStatus:process.env.GOOGLE_PAY_CONSOLE_STATUS || 'active',bnplInspectMode:process.env.BNPL_INSPECT_MODE==='true',googlePayMerchantId:process.env.GOOGLE_PAY_MERCHANT_ID || 'BCR2DN6D6LSMFTQR',googlePayMerchantName:process.env.GOOGLE_PAY_MERCHANT_NAME || 'Multifam Home H&A LLC',googlePayInspectEnvironment:process.env.GOOGLE_PAY_ENVIRONMENT==='PRODUCTION'?'PRODUCTION':'TEST',paypalLiveClientId:process.env.PAYPAL_LIVE_CLIENT_ID || '',approvedWebsite:'paypal-checkout-two.vercel.app'});
