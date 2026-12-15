import {config} from '../config/env.js';
import {HttpError} from '../middleware/errors.js';
const googlePayQuery=`query getGooglePayConfig($clientId:String!,$merchantId:[String]!,$merchantOrigin:String!,$buyerCountry:CountryCodes){googlePayConfig(clientId:$clientId,merchantId:$merchantId,merchantOrigin:$merchantOrigin,buyerCountry:$buyerCountry){isEligible apiVersion apiVersionMinor countryCode allowedPaymentMethods{type parameters{allowedAuthMethods allowedCardNetworks billingAddressRequired assuranceDetailsRequired billingAddressParameters{format}} tokenizationSpecification{type parameters{gateway gatewayMerchantId}}} merchantInfo{merchantOrigin merchantId}}}`;
export function pageHost(originHeader,refererHeader,allowedOrigins,fallbackHost){const raw=originHeader||refererHeader||'';if(!raw)return fallbackHost;let url;try{url=new URL(raw);}catch{throw new HttpError(400,'Invalid page origin');}if(!allowedOrigins.includes(url.origin))throw new HttpError(403,'Origin not allowed');return url.host;}
export async function googlePayConfig(merchantOrigin){if(config.mode!=='sandbox')throw new HttpError(503,'Google Pay config is available in sandbox only');if(!config.clientId)throw new HttpError(503,'PayPal credentials not configured');const r=await fetch('https://www.sandbox.paypal.com/graphql?GetGooglePayConfig',{method:'POST',headers:{'Content-Type':'application/json','x-app-name':'sdk-googlepay',Accept:'application/json'},body:JSON.stringify({query:googlePayQuery,variables:{clientId:config.clientId,merchantId:[],merchantOrigin,buyerCountry:'US'}}),signal:AbortSignal.timeout(15000)});const body=await r.json().catch(()=>({}));if(!r.ok||body.errors?.length||!body.data?.googlePayConfig)throw new HttpError(502,'PayPal Google Pay config failed');return body.data.googlePayConfig;}
let cached;
async function token(){
 if(!config.clientId || !config.secret) throw new HttpError(503,'PayPal credentials not configured');
 if(config.mode==='live' && !config.liveEnabled) throw new HttpError(503,'Live payments disabled');
 if(cached && cached.until>Date.now()) return cached.value;
 const r=await fetch(config.base+'/v1/oauth2/token',{method:'POST',headers:{Authorization:'Basic '+Buffer.from(config.clientId+':'+config.secret).toString('base64'),'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=client_credentials',signal:AbortSignal.timeout(15000)});
 if(!r.ok) throw new HttpError(502,'PayPal authentication failed');
 const data=await r.json(); cached={value:data.access_token,until:Date.now()+Math.max(0,data.expires_in-60)*1000};return cached.value;
}
export async function paypal(path,{method='GET',body,requestId}={}){
 const r=await fetch(config.base+path,{method,headers:{Authorization:'Bearer '+await token(),'Content-Type':'application/json',...(requestId?{'PayPal-Request-Id':requestId}:{})},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(20000)});
 const data=await r.json(); if(!r.ok){console.error('PayPal error',r.status,data.debug_id);throw new HttpError(r.status===422?422:502,'PayPal request unsuccessful');}return data;
}
