const SESSION_COOKIE_NAME = "cemc_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
const PBKDF2_ITERATIONS = 100_000;

function toHex(bytes: ArrayBuffer | Uint8Array): string {
	const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
	return Array.from(arr)
		.map((b) => b.toString(16).padStart(2, "0"))
		.join("");
}

function fromHex(hex: string): Uint8Array | null {
	if (hex.length === 0 || hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) {
		return null;
	}
	const out = new Uint8Array(hex.length / 2);
	for (let i = 0; i < out.length; i++) {
		out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
	}
	return out;
}

function generateRandomHex(byteLength = 32): string {
	const bytes = new Uint8Array(byteLength);
	crypto.getRandomValues(bytes);
	return toHex(bytes);
}

/** Constant-time string comparison via fixed-size SHA-256 digests. */
export async function timingSafeStringEqual(a: string, b: string): Promise<boolean> {
	const encoder = new TextEncoder();
	const [hashA, hashB] = await Promise.all([
		crypto.subtle.digest("SHA-256", encoder.encode(a)),
		crypto.subtle.digest("SHA-256", encoder.encode(b)),
	]);
	return crypto.subtle.timingSafeEqual(hashA, hashB);
}

/** Derive a PBKDF2-SHA256 password hash formatted as `pbkdf2$iterations$saltHex$hashHex`. */
export async function hashPassword(password: string): Promise<string> {
	const salt = new Uint8Array(16);
	crypto.getRandomValues(salt);
	const keyMaterial = await crypto.subtle.importKey(
		"raw",
		new TextEncoder().encode(password),
		"PBKDF2",
		false,
		["deriveBits"],
	);
	const derived = await crypto.subtle.deriveBits(
		{
			name: "PBKDF2",
			salt,
			iterations: PBKDF2_ITERATIONS,
			hash: "SHA-256",
		},
		keyMaterial,
		256,
	);
	return `pbkdf2$${PBKDF2_ITERATIONS}$${toHex(salt)}$${toHex(derived)}`;
}

export async function verifyPasswordHash(password: string, stored: string): Promise<boolean> {
	const parts = stored.split("$");
	if (parts.length !== 4 || parts[0] !== "pbkdf2") return false;
	const iterations = Number.parseInt(parts[1], 10);
	const salt = fromHex(parts[2]);
	const expectedHex = parts[3];
	if (!Number.isFinite(iterations) || iterations < 10_000 || !salt || !expectedHex) {
		return false;
	}
	const keyMaterial = await crypto.subtle.importKey(
		"raw",
		new TextEncoder().encode(password),
		"PBKDF2",
		false,
		["deriveBits"],
	);
	const derived = await crypto.subtle.deriveBits(
		{
			name: "PBKDF2",
			salt: salt.buffer as ArrayBuffer,
			iterations,
			hash: "SHA-256",
		},
		keyMaterial,
		256,
	);
	return timingSafeStringEqual(toHex(derived), expectedHex);
}

async function getOrCreateSessionSecret(db: D1Database, envSecret?: string): Promise<string> {
	if (envSecret && envSecret.trim().length >= 16) {
		return envSecret.trim();
	}
	const existing = await db
		.prepare("SELECT value FROM admin_config WHERE key = 'session_secret'")
		.first<{ value: string }>();
	if (existing?.value) {
		return existing.value;
	}
	const generated = generateRandomHex(32);
	await db
		.prepare("INSERT OR IGNORE INTO admin_config (key, value) VALUES ('session_secret', ?)")
		.bind(generated)
		.run();
	const confirmed = await db
		.prepare("SELECT value FROM admin_config WHERE key = 'session_secret'")
		.first<{ value: string }>();
	return confirmed?.value ?? generated;
}

async function signPayload(payload: string, secret: string): Promise<string> {
	const key = await crypto.subtle.importKey(
		"raw",
		new TextEncoder().encode(secret),
		{ name: "HMAC", hash: "SHA-256" },
		false,
		["sign"],
	);
	const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
	return toHex(sig);
}

function parseCookies(header: string | null): Record<string, string> {
	const out: Record<string, string> = {};
	if (!header) return out;
	for (const part of header.split(";")) {
		const idx = part.indexOf("=");
		if (idx <= 0) continue;
		const k = part.slice(0, idx).trim();
		const v = part.slice(idx + 1).trim();
		out[k] = v;
	}
	return out;
}

export async function isAdminConfigured(
	db: D1Database,
	envAdminPassword?: string,
): Promise<boolean> {
	if (envAdminPassword && envAdminPassword.trim().length > 0) {
		return true;
	}
	const row = await db
		.prepare("SELECT value FROM admin_config WHERE key = 'password_hash'")
		.first<{ value: string }>();
	return Boolean(row?.value);
}

export async function verifyAdminCredentials(
	db: D1Database,
	password: string,
	envAdminPassword?: string,
): Promise<boolean> {
	if (envAdminPassword && envAdminPassword.trim().length > 0) {
		return timingSafeStringEqual(password, envAdminPassword.trim());
	}
	const row = await db
		.prepare("SELECT value FROM admin_config WHERE key = 'password_hash'")
		.first<{ value: string }>();
	if (!row?.value) return false;
	return verifyPasswordHash(password, row.value);
}

export async function createSessionCookie(
	request: Request,
	db: D1Database,
	envSessionSecret?: string,
): Promise<string> {
	const secret = await getOrCreateSessionSecret(db, envSessionSecret);
	const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
	const nonce = generateRandomHex(12);
	const payload = `${exp}.${nonce}`;
	const sig = await signPayload(payload, secret);
	const token = `${payload}.${sig}`;
	const isHttps = new URL(request.url).protocol === "https:";
	return `${SESSION_COOKIE_NAME}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_TTL_SECONDS}${isHttps ? "; Secure" : ""}`;
}

export function clearSessionCookie(request: Request): string {
	const isHttps = new URL(request.url).protocol === "https:";
	return `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${isHttps ? "; Secure" : ""}`;
}

export async function isAuthenticated(
	request: Request,
	db: D1Database,
	envSessionSecret?: string,
): Promise<boolean> {
	const cookies = parseCookies(request.headers.get("Cookie"));
	const token = cookies[SESSION_COOKIE_NAME];
	if (!token) return false;
	const parts = token.split(".");
	if (parts.length !== 3) return false;
	const [expStr, nonce, sig] = parts;
	const exp = Number.parseInt(expStr, 10);
	if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000) || !nonce || !sig) {
		return false;
	}
	const secret = await getOrCreateSessionSecret(db, envSessionSecret);
	const expectedSig = await signPayload(`${expStr}.${nonce}`, secret);
	return timingSafeStringEqual(sig, expectedSig);
}
