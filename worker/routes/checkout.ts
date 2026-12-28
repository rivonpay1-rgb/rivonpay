import { z } from "zod";
export const checkout = z.strictObject({
	amount: z
		.string()
		.regex(/^[1-9][0-9]{0,7}$/)
		.transform(Number)
		.pipe(z.number().max(10000000)),
	profile: z.string().regex(/^Sandbox [A-Za-z0-9 ]{1,24}$/),
	reference: z.string().regex(/^DEMO-[A-Z0-9]{1,20}$/),
});
