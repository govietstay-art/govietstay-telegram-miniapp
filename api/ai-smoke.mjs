// Initial OpenAI connectivity confirmed 2026-12-05. Paid smoke test retired.
// This endpoint never invokes OpenAI or exposes credentials.
export default function handler(req,res) {
 res.setHeader('Cache-Control','no-store');
 return res.status(req.method==='GET'?200:410).json({diagnostic_revision:5,smoke_test_retired:true,paid_request:false});
}
