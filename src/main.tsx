import Password from "./components/Password";
import RegistrationStatus from "./pages/public/RegistrationStatus";
import Checkout from "./pages/public/Checkout";
import { lazy, Suspense, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
	BrowserRouter,
	Routes,
	Route,
	useLocation,
	Link,
} from "react-router-dom";
import Public, { links } from "./layouts/Public";
import Home from "./pages/public/Home";
import Info from "./pages/public/Info";
import "@fontsource-variable/inter/index.css";
import "./styles/base.css";
import "./styles/public.css";
import "./styles/onboarding.css";
const Pay = lazy(() => import("./pages/public/Pay"));
const Portal = lazy(() => import("./layouts/Portal"));
function App() {
	const { pathname } = useLocation();
	useEffect(() => {
		document.title =
			(links[pathname as keyof typeof links] ??
				(pathname === "/registration-status"
					? "Application status"
					: pathname.split("/").slice(2).join(" · ").replaceAll("-", " "))) +
			" | RivonPay";
		window.scrollTo(0, 0);
	}, [pathname]);
	return (
		<Suspense fallback={<p>Loading sandbox…</p>}>
			<Routes>
				<Route element={<Public />}>
					<Route path="/pay/:id" element={<Pay />} />
					<Route
						path="/reset-password"
						element={
							<section className="wrap inner">
								<div className="mx-auto max-w-lg">
									<Password reset />
								</div>
							</section>
						}
					/>
					<Route path="/registration-status" element={<RegistrationStatus />} />
					<Route
						path="/checkout"
						element={
							<section className="wrap inner">
								<Checkout key={location.search} />
							</section>
						}
					/>
					<Route index element={<Home />} />
					{Object.keys(links)
						.slice(1)
						.map((path) => (
							<Route key={path} path={path} element={<Info />} />
						))}
					<Route
						path="*"
						element={
							<section className="wrap">
								<h1>Page unavailable</h1>
								<Link to="/">Back home</Link>
							</section>
						}
					/>
				</Route>
				<Route path="/demo/:role/:page?" element={<Portal key={pathname} />} />
			</Routes>
		</Suspense>
	);
}
const root = document.getElementById("root");
if (root)
	createRoot(root).render(
		<BrowserRouter>
			<App />
		</BrowserRouter>,
	);
