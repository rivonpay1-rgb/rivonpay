import { Link } from "react-router-dom";
import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
export const money = (n: number) =>
	`₹${(n / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
export function Logo() {
	return (
		<Link to="/" className="logo">
			<img alt="" width="38" src="/icons/wave.svg" />
			Rivon<span>Pay</span>
		</Link>
	);
}
export function CTA({
	to = "/register",
	children = "Get Started",
	secondary = false,
}: {
	to?: string;
	children?: ReactNode;
	secondary?: boolean;
}) {
	return (
		<Link className={secondary ? "btn alt" : "btn"} to={to}>
			{children}
			{!secondary && <ArrowUpRight size={18} />}
		</Link>
	);
}
export function Card({ children }: { children: ReactNode }) {
	return <div className="card">{children}</div>;
}
export function Status({ value }: { value: string }) {
	return <span className={`status ${value}`}>{value}</span>;
}
export function Field({
	label,
	children,
}: {
	label: string;
	children: ReactNode;
}) {
	return (
		// biome-ignore lint/a11y/noLabelWithoutControl: wraps the supplied select
		<label className="grid gap-2">
			{label}
			{children}
		</label>
	);
}
export function Notice({ children }: { children: ReactNode }) {
	return (
		<p role="status" className="py-5">
			{children}
		</p>
	);
}
