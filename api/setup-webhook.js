// Webhook provisioning is an operator-only task, not a public HTTP route.
// Existing Telegram webhook registration is left unchanged.
export default function handler(req,res){return res.status(404).json({ok:false,error:"Not found"});}
