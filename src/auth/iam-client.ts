import { z } from 'zod'
import { MfaRequiredError, type MfaProof } from './mfa-challenge'
import { IamError, type IamClient, type IamSession, type RefreshedTokens } from './types'

const REQUEST_TIMEOUT_MS = 10_000
/** Used when an access token carries no readable expiry: refresh soon rather than trust it for long. */
const FALLBACK_LIFETIME_MS = 60_000

/** Reads the `exp` claim (seconds) of a JWT as milliseconds since the epoch. The signature is not checked here. */
export function tokenExpiry(accessToken: string, now: number): number {
  try {
    const payload = JSON.parse(
      Buffer.from(accessToken.split('.')[1] ?? '', 'base64url').toString('utf8')
    )
    if (typeof payload?.exp === 'number') return payload.exp * 1000
  } catch {
    // fall through to the fallback below
  }
  return now + FALLBACK_LIFETIME_MS
}

const stringList = z
  .array(z.string())
  .nullish()
  .transform((value) => value ?? [])

const loginSchema = z.object({
  data: z.object({
    id: z.string(),
    name: z.string(),
    email: z.string(),
    phone: z.string().optional(),
    // The server may send null for an empty list (a Go nil slice) or leave it out.
    roles: stringList,
    warehouseScopes: stringList,
    accessToken: z.string().min(1),
    refreshToken: z.string().min(1),
  }),
})

const signInSchema = z.union([
  z.object({
    data: z.object({
      passwordChangeRequired: z.literal(true),
      challengeToken: z.string().min(1),
    }),
  }),
  z.object({
    data: z.object({
      mfaRequired: z.literal(true),
      mfaEnrolled: z.boolean(),
      challengeToken: z.string().min(1),
    }),
  }),
  loginSchema,
])

const refreshSchema = z.object({
  data: z.object({ accessToken: z.string().min(1), refreshToken: z.string().min(1) }),
})

const registerSchema = z.object({
  data: z.object({ refreshToken: z.string().min(1) }).passthrough(),
})

const logoutSchema = z.object({}).passthrough()

const fieldErrorsSchema = z.record(z.string(), z.array(z.string())).catch({})
const errorSchema = z.object({ code: z.string(), errors: fieldErrorsSchema.optional() })

interface Options {
  /** Base URL ending in /api/v1 (decision D-10). */
  baseUrl: string | undefined
  fetchImpl?: typeof fetch
  now?: () => number
}

/** The IAM client used on the server (NextAuth). It calls the gateway; the browser never sees the refresh token. */
export function createHttpIamClient({
  baseUrl,
  fetchImpl = fetch,
  now = Date.now,
}: Options): IamClient {
  async function post<T>(
    path: string,
    body: unknown,
    schema: z.ZodType<T>,
    accessToken?: string,
    forwardedFor?: string
  ): Promise<T> {
    if (!baseUrl) throw new IamError(0, 'API_BASE_URL_MISSING')
    const response = await fetchImpl(`${baseUrl}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
        ...(forwardedFor && { 'X-Forwarded-For': forwardedFor }),
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      cache: 'no-store',
    })
    const payload: unknown = await response.json().catch(() => undefined)
    if (!response.ok) {
      const parsed = errorSchema.safeParse(payload)
      throw new IamError(
        response.status,
        parsed.success ? parsed.data.code : 'UNKNOWN_ERROR',
        parsed.success ? (parsed.data.errors ?? {}) : {}
      )
    }
    const parsed = schema.safeParse(payload)
    if (!parsed.success) throw new IamError(response.status, 'INVALID_RESPONSE')
    return parsed.data
  }

  function toSession(data: z.infer<typeof loginSchema>['data']): IamSession {
    return {
      user: {
        id: data.id,
        name: data.name,
        email: data.email,
        ...(data.phone !== undefined && { phone: data.phone }),
        roles: data.roles,
        warehouseScopes: data.warehouseScopes,
      },
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
      accessTokenExpires: tokenExpiry(data.accessToken, now()),
    }
  }

  return {
    async login(email, password, clientAddress): Promise<IamSession> {
      const { data } = await post(
        '/auth/login',
        { email, password },
        signInSchema,
        undefined,
        clientAddress
      )
      if ('passwordChangeRequired' in data)
        throw new MfaRequiredError({
          token: data.challengeToken,
          enrolled: false,
          kind: 'PASSWORD',
        })
      if ('mfaRequired' in data)
        throw new MfaRequiredError({ token: data.challengeToken, enrolled: data.mfaEnrolled })
      return toSession(data)
    },

    async requestPasswordReset(email, clientAddress): Promise<void> {
      await post('/auth/password/forgot', { email }, logoutSchema, undefined, clientAddress)
    },

    async resetPassword(token, newPassword): Promise<void> {
      await post('/auth/password/reset', { token, newPassword }, logoutSchema)
    },

    async verifyMfa(challengeToken: string, proof: MfaProof): Promise<IamSession> {
      const { data } = await post('/auth/mfa/verify', { challengeToken, ...proof }, loginSchema)
      return toSession(data)
    },

    async refresh(refreshToken): Promise<RefreshedTokens> {
      const { data } = await post('/auth/refresh', { refreshToken }, refreshSchema)
      return {
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        accessTokenExpires: tokenExpiry(data.accessToken, now()),
      }
    },

    async logout(refreshToken): Promise<void> {
      await post('/auth/logout', { refreshToken }, logoutSchema)
    },

    async register(email, password, fullName, clientAddress): Promise<void> {
      const { data } = await post(
        '/auth/register',
        { email, password, fullName },
        registerSchema,
        undefined,
        clientAddress
      )
      // The new account came with a session nobody will use; end it so no refresh token is left alive.
      await post('/auth/logout', { refreshToken: data.refreshToken }, logoutSchema).catch(
        () => undefined
      )
    },

    async changePassword(accessToken, currentPassword, newPassword): Promise<void> {
      // The response carries a fresh session for this device; it is deliberately discarded here.
      await post(
        '/auth/change-password',
        { currentPassword, newPassword },
        logoutSchema,
        accessToken
      )
    },

    async deleteAccount(accessToken, currentPassword, confirmation): Promise<void> {
      await post(
        '/auth/delete-account',
        { currentPassword, confirmation },
        logoutSchema,
        accessToken
      )
    },
  }
}
