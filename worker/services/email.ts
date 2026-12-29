export function emailTemplate(code: string, reset: boolean) {
	return `<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;background:#eff4f3;font-family:Arial,sans-serif;color:#14282a">
<div style="display:none;max-height:0;overflow:hidden">Your one-time code expires in 10 minutes. Keep it private.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 12px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:540px;background:white;border-radius:20px;overflow:hidden">
<tr><td style="padding:25px 30px;background:#0c2023;border-bottom:4px solid #71d9ad;color:white;font-size:25px;font-weight:bold;letter-spacing:-1px">Rivon<span style="color:#71d9ad">Pay</span></td></tr>
<tr><td style="padding:34px 28px">
<div style="font-size:11px;letter-spacing:2px;color:#167558;font-weight:bold">ACCOUNT SECURITY</div>
<h1 style="font-size:27px;margin:12px 0 14px">${reset ? "Reset your password" : "Verify your email"}</h1>
<p style="font-size:16px;line-height:25px;color:#475c61">Enter this code on the RivonPay ${reset ? "password reset page to confirm your new password" : "registration page to submit your business for admin review"}.</p>
<div style="background:#ecfbf4;border:1px solid #bdebd6;border-radius:14px;text-align:center;padding:23px 0;margin:24px 0">
<div style="font:bold 34px monospace;letter-spacing:6px;color:#104638">${code}</div>
<div style="font-size:13px;color:#24664e;margin-top:10px">Expires in 10 minutes</div></div>
<p style="font-size:14px;line-height:22px"><b>Keep this code private.</b> RivonPay support will never ask you to share it by email, phone or Telegram.</p>
<p style="border-top:1px solid #e4ecea;padding-top:20px;margin-bottom:0;color:#596c71;font-size:13px;line-height:21px">If you didn’t request this code, you can ignore this email. ${reset ? "Your password will stay the same." : "No application will be submitted."}</p>
</td></tr></table><p style="font-size:12px;color:#526667">RivonPay &nbsp; · &nbsp; Team sandbox</p></td></tr></table></body></html>`;
}
