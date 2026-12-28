export interface FutureProvider {
	verifyEvent(body: ArrayBuffer, signature: string): Promise<boolean>;
}
export const features = Object.freeze({ demo: true, liveProcessing: false });
