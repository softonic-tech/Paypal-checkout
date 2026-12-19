import {HttpError} from '../middleware/errors.js';

export const services = Object.freeze([
  {id:'sample-inspection',name:'Sample home inspection',description:'Sandbox sample for a scheduled home inspection visit. This is not a confirmed client price.',price:'149.00',currency:'USD',sample:true},
  {id:'sample-hvac',name:'Sample HVAC tune-up',description:'Sandbox sample for a seasonal heating and cooling tune-up. This is not a confirmed client price.',price:'275.00',currency:'USD',sample:true},
  {id:'sample-renovation-deposit',name:'Sample renovation deposit',description:'Sandbox sample for a home renovation deposit. This is not a confirmed client price.',price:'5000.00',currency:'USD',sample:true}
]);

export function findService(id){return services.find(service=>service.id===id)||null;}

export function requireService(id){const service=typeof id==='string'?findService(id):null;if(!service)throw new HttpError(400,'Unknown service');return service;}

export function readCustomer(body){
  const name=typeof body?.customerName==='string'?body.customerName.trim():'';
  const email=typeof body?.customerEmail==='string'?body.customerEmail.trim():'';
  if(name.length<2||name.length>80)throw new HttpError(400,'Enter the customer name');
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>120)throw new HttpError(400,'Enter a valid customer email');
  return {name,email};
}
