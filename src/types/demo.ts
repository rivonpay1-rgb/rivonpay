export type RecordRow = {
	id: string;
	status: string;
	amount: number;
	created_at: string;
	reference: string;
	method: string;
	merchant_id: string;
	company: string;
	website: string;
	bps: number;
	count: number;
	transaction_id: string;
};
export type Summary = {
	collections: number;
	successful: number;
	failed: number;
	pending: number;
	settled: number;
	waiting: number;
	merchants: number;
	active: number;
	revenue: number;
	trend: {
		day: string;
		successful: number;
		failed: number;
		pending: number;
		volume: number;
	}[];
};
export type Result<T> = { data: T; total: number };
