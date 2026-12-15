export class HttpError extends Error { constructor(status,message){super(message);this.status=status;} }
export function errorHandler(err,req,res,next){ if(res.headersSent)return next(err); const status=err.status || 500; if(status>=500) console.error('Request failed',req.method,req.path,status); res.status(status).json({error:status===500?'Internal server error':err.message}); }
