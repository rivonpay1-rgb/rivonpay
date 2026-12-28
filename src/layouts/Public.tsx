import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { Logo, CTA } from "../components/common/ui";
export const links = {
	"/": "Home",
	"/products": "Products",
	"/pricing": "Pricing",
	"/developers": "Developers",
	"/about": "About Us",
	"/contact": "Contact and support",
	"/privacy": "Privacy policy",
	"/terms": "Terms and conditions",
	"/refund-policy": "Refund policy",
	"/login": "Sign In",
	"/register": "Get Started",
};
export default function Public() {
	const [open, set] = useState(false);
	const path = useLocation().pathname;
	return (
		<>
			<header>
				<div className="wrap row justify-between">
					<Logo />
					<button
						type="button"
						className="toggle"
						aria-label="Menu"
						aria-expanded={open}
						onClick={() => set(!open)}
					>
						{open ? <X /> : <Menu />}
					</button>
					<nav className={open ? "open" : ""}>
						{Object.entries(links)
							.slice(0, 5)
							.map(([to, name]) => (
								<NavLink key={to} to={to} onClick={() => set(false)}>
									{name}
								</NavLink>
							))}
						<Link to="/login" onClick={() => set(false)}>
							Sign In
						</Link>
						<span onClickCapture={() => set(false)}>
							<CTA />
						</span>
					</nav>
				</div>
			</header>
			<main key={path}>
				<Outlet />
			</main>
			<footer>
				<div className="wrap grid gap-6 md:grid-cols-3">
					<div>
						<Logo />
						<p>Keep your business flowing.</p>
					</div>
					{[0, 5].map((i) => (
						<div key={i} className="grid gap-3">
							{Object.entries(links)
								.slice(i, i + 5)
								.map(([to, name]) => (
									<Link key={to} to={to}>
										{name}
									</Link>
								))}
						</div>
					))}
					<small className="md:col-span-3">
						Sandbox only · Merchant onboarding, policies and grievance contact
						pending finalization.
					</small>
				</div>
			</footer>
		</>
	);
}
