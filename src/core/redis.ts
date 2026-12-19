import { createClient, type RedisClientType } from "redis";

const CACHE_TIMEOUT_MS = 500;
const ERROR_LOG_INTERVAL_MS = 30_000;

let client: RedisClientType | null = null;
let connectPromise: Promise<void> | null = null;
let lastErrorLog = 0;

/**
 * Logs a Redis error to stderr, rate-limited to at most once per
 * `ERROR_LOG_INTERVAL_MS` to avoid flooding logs during outages.
 */
const logRedisError = (message: string, error: unknown): void => {
	const now = Date.now();
	if (now - lastErrorLog < ERROR_LOG_INTERVAL_MS) return;
	lastErrorLog = now;
	console.error(message, error);
}

/**
 * Races a promise against a timer and rejects with a timeout error if it does
 * not settle within `timeoutMs`.
 */
const withTimeout = <T>(promise: Promise<T>, timeoutMs: number): Promise<T> => {
	return new Promise<T>((resolve, reject) => {
		const timer = setTimeout(() => {
			reject(new Error(`Redis operation timed out after ${timeoutMs}ms`));
		}, timeoutMs);

		promise.then(
			(value) => {
				clearTimeout(timer);
				resolve(value);
			},
			(error) => {
				clearTimeout(timer);
				reject(error);
			},
		);
	});
}

/**
 * Lazily creates the shared Redis client from `REDIS_URL` and starts a
 * background connection if it is not yet open. Returns `null` when unconfigured.
 */
const getOrCreateClient = (): RedisClientType | null => {
	const url = Deno.env.get("REDIS_URL")?.trim();
	if (!url) return null;

	if (!client) {
		const redisClient = createClient({
			url,
			disableOfflineQueue: true,
			socket: {
				connectTimeout: 2_000,
				reconnectStrategy: (retries) => Math.min(retries * 200, 5_000),
			},
		}) as RedisClientType;

		redisClient.on("error", (error) => {
			logRedisError("Redis client error:", error);
		});

		client = redisClient;
	}

	if (!client.isOpen && !connectPromise) {
		connectPromise = client
			.connect()
			.then(() => {
				console.log("Redis initialized!");
			})
			.catch((error) => {
				logRedisError("Redis connection failed:", error);
			})
			.finally(() => {
				connectPromise = null;
			});
	}

	return client;
}

/**
 * Returns the shared Redis client if it is ready to accept commands, waiting
 * briefly for an in-flight initial connection or returning `null` otherwise.
 */
const getReadyClient = async (): Promise<RedisClientType | null> => {
	const redisClient = getOrCreateClient();
	if (!redisClient) return null;
	if (redisClient.isReady) return redisClient;

	// Allow an initial in-flight connect a short deadline, but don't block
	// requests when Redis is down and reconnecting in the background.
	if (connectPromise) {
		try {
			await withTimeout(connectPromise, CACHE_TIMEOUT_MS);
		} catch {
			return null;
		}
	}

	return redisClient.isReady ? redisClient : null;
}

/**
 * Reads and JSON-parses a cached value by key, returning `null` on a cache
 * miss, unavailable client, timeout, or parse error.
 */
export const getCachedJson = async <T>(
	key: string,
	timeoutMs = CACHE_TIMEOUT_MS,
): Promise<T | null> => {
	const redisClient = await getReadyClient();
	if (!redisClient) return null;

	try {
		const raw = await withTimeout(redisClient.get(key), timeoutMs);
		if (raw === null) return null;
		return JSON.parse(raw) as T;
	} catch (error) {
		logRedisError(`Redis GET failed for "${key}":`, error);
		return null;
	}
}

export interface GetOrFetchCachedOptions<T> {
	key: string;
	ttlSeconds: number;
	isValid: (value: unknown) => value is T;
	fetcher: () => Promise<unknown>;
	timeoutMs?: number;
}

const pendingLookups = new Map<string, Promise<unknown>>();

/**
 * JSON-serializes and stores a value in Redis under `key` with the given TTL.
 * Fails silently (with rate-limited logging) if Redis is unavailable or times out.
 */
export const setCachedJson = async (
	key: string,
	value: unknown,
	ttlSeconds: number,
	timeoutMs = CACHE_TIMEOUT_MS,
): Promise<void> => {
	const redisClient = await getReadyClient();
	if (!redisClient) return;

	try {
		const serialized = JSON.stringify(value);
		await withTimeout(
			redisClient.set(key, serialized, { EX: ttlSeconds }),
			timeoutMs,
		);
	} catch (error) {
		logRedisError(`Redis SET failed for "${key}":`, error);
	}
}

/**
 * Returns a valid cached value for `key`, or invokes `fetcher`, caches valid
 * results, and returns them. Deduplicates concurrent lookups for the same key.
 */
export const getOrFetchCached = <T>({
	key,
	ttlSeconds,
	isValid,
	fetcher,
	timeoutMs = CACHE_TIMEOUT_MS,
}: GetOrFetchCachedOptions<T>): Promise<T | null> => {
	const pending = pendingLookups.get(key) as Promise<T | null> | undefined;
	if (pending) return pending;

	const lookup = (async () => {
		const cached = await getCachedJson<unknown>(key, timeoutMs);
		if (isValid(cached)) {
			return cached;
		}

		const fresh = await fetcher();
		if (!isValid(fresh)) {
			return null;
		}

		await setCachedJson(key, fresh, ttlSeconds, timeoutMs);
		return fresh;
	})().finally(() => {
		pendingLookups.delete(key);
	});

	pendingLookups.set(key, lookup);
	return lookup;
}

/**
 * Initializes the shared Redis client and starts connecting in the background.
 * No-ops when `REDIS_URL` is not configured.
 */
export const initRedis = (): void => {
	getOrCreateClient();
};

/**
 * Closes and clears the shared Redis client, falling back to `destroy()` if
 * graceful shutdown fails.
 */
export const closeRedis = async (): Promise<void> => {
	const redisClient = client;
	client = null;
	connectPromise = null;
	if (redisClient?.isOpen) {
		try {
			await redisClient.close();
		} catch {
			redisClient.destroy();
		}
	}
}
