import { z } from "zod";
export const id = z.string().regex(/^RP-\d{4,12}$/);
const dates = { from: z.iso.date().optional(), to: z.iso.date().optional() };
const paging = {
	page: z.coerce.number().int().min(1).max(10000).default(1),
	limit: z.coerce.number().int().min(1).max(50).default(10),
};
export const query = z
	.strictObject({
		...dates,
		...paging,
		q: z.string().max(60).optional(),
		status: z
			.enum(["pending", "successful", "failed", "settled", "completed"])
			.optional(),
	})
	.refine((v) => !v.from || !v.to || v.from <= v.to);
export type Filters = z.infer<typeof query>;
export const summary = z
	.strictObject(dates)
	.refine((v) => !v.from || !v.to || v.from <= v.to);
export const merchants = z.strictObject(paging);
