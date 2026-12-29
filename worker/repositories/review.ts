export function review(db: D1Database) {
	return {
		async ownerPassword(email: string, fallback: string) {
			return (
				(
					await db
						.prepare("SELECT verifier FROM owner_password WHERE email=?")
						.bind(email)
						.first<{ verifier: string }>()
				)?.verifier ?? fallback
			);
		},
		async fee(id: number, bps: number, previous: number) {
			return db
				.prepare(
					"UPDATE demo_applications SET fee_bps=? WHERE id=? AND (status='approved' OR (status='pending' AND email_verified_at IS NOT NULL)) AND fee_bps=? RETURNING id",
				)
				.bind(bps, id, previous)
				.first<{ id: number }>();
		},
		async applications() {
			return (
				await db
					.prepare(
						"SELECT a.id,a.fee_bps,a.email_verified_at,a.website,a.terms_version,a.accepted_at,a.company,a.email,a.category,a.telegram,a.status,a.reason,a.created_at,a.updated_at,g.grant_id FROM demo_applications a LEFT JOIN demo_admin_access g ON g.application_id=a.id WHERE a.status<>'pending' OR a.email_verified_at IS NOT NULL ORDER BY a.id DESC LIMIT 500",
					)
					.all()
			).results;
		},
		async grant(id: number, passwordHash: string) {
			return db
				.prepare(
					"INSERT OR IGNORE INTO demo_admin_access(application_id,grant_id,password_hash) SELECT id,?,? FROM demo_applications WHERE id=? AND status='approved' RETURNING application_id AS id",
				)
				.bind(crypto.randomUUID(), passwordHash, id)
				.first<{ id: number }>();
		},
		async revoke(id: number, grantId: string) {
			return db
				.prepare(
					"DELETE FROM demo_admin_access WHERE application_id=? AND grant_id=? RETURNING application_id AS id",
				)
				.bind(id, grantId)
				.first<{ id: number }>();
		},
		async credential(email: string) {
			return db
				.prepare(
					"SELECT a.id,a.status,g.grant_id,coalesce(a.login_hash,g.password_hash) password_hash FROM demo_applications a LEFT JOIN demo_admin_access g ON a.id=g.application_id WHERE a.email=? AND (a.status!='pending' OR a.email_verified_at IS NOT NULL) AND (a.login_hash IS NOT NULL OR g.application_id IS NOT NULL)",
				)
				.bind(email)
				.first<{
					id: number;
					status: string;
					grant_id: string | null;
					password_hash: string;
				}>();
		},
		async validGrant(grantId: string) {
			return db
				.prepare(
					"SELECT 1 FROM demo_admin_access g JOIN demo_applications a ON a.id=g.application_id WHERE g.grant_id=? AND a.status='approved'",
				)
				.bind(grantId)
				.first();
		},
		async contact() {
			return db
				.prepare("SELECT telegram FROM demo_support_contact WHERE id=?")
				.bind(1)
				.first<{ telegram: string }>();
		},
		async setContact(name: string) {
			return db
				.prepare(
					"UPDATE demo_support_contact SET telegram=?,updated_at=CURRENT_TIMESTAMP WHERE id=1 RETURNING id",
				)
				.bind(name)
				.first();
		},
		async status(id: number) {
			return db
				.prepare("SELECT id,status,reason FROM demo_applications WHERE id=?")
				.bind(id)
				.first<{ id: number; status: string; reason: string }>();
		},
		async hasLogin(id: number) {
			return db
				.prepare(
					"SELECT id FROM demo_applications WHERE id=? AND login_hash IS NOT NULL",
				)
				.bind(id)
				.first();
		},
		async register(a: {
			company: string;
			email: string;
			telegram: string;
			category: string;
			loginHash: string;
			website: string;
			terms: string;
		}) {
			return db
				.prepare(
					"INSERT OR IGNORE INTO demo_applications(company,email,telegram,category,login_hash,website,terms_version,accepted_at,email_verified_at) SELECT ?,?,?,?,?,?,?,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP WHERE (SELECT count(*) FROM demo_applications)<500 ON CONFLICT(email) DO UPDATE SET company=excluded.company,telegram=excluded.telegram,category=excluded.category,login_hash=excluded.login_hash,website=excluded.website,terms_version=excluded.terms_version,accepted_at=CURRENT_TIMESTAMP,email_verified_at=CURRENT_TIMESTAMP WHERE status='pending' AND email_verified_at IS NULL RETURNING id",
				)
				.bind(
					a.company,
					a.email,
					a.telegram,
					a.category,
					a.loginHash,
					a.website,
					a.terms,
				)
				.first<{ id: number }>();
		},
		async decide(id: number, status: string, reason: string) {
			return db
				.prepare(
					"UPDATE demo_applications SET status=?,reason=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND status='pending' AND email_verified_at IS NOT NULL RETURNING id",
				)
				.bind(status, reason, id)
				.first();
		},
		async profiles() {
			return (
				await db
					.prepare(
						"SELECT p.id,p.label,p.id=s.profile_id AS active FROM demo_profiles p CROSS JOIN demo_selection s ORDER BY p.id",
					)
					.all()
			).results;
		},
		async add(label: string) {
			return db
				.prepare(
					"INSERT OR IGNORE INTO demo_profiles(label) SELECT ? WHERE (SELECT count(*) FROM demo_profiles)<20 RETURNING id",
				)
				.bind(label)
				.first();
		},
		async activate(id: number) {
			return db
				.prepare(
					"UPDATE demo_selection SET profile_id=?,updated_at=CURRENT_TIMESTAMP WHERE id=1 AND EXISTS(SELECT 1 FROM demo_profiles WHERE id=?) RETURNING profile_id",
				)
				.bind(id, id)
				.first();
		},
	};
}
