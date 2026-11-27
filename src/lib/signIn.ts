import { accountApi, signedIn, type Account } from './account'

// Google Identity Services and Sign in with Apple JS both hand the browser an ID token; the API checks it.

interface GoogleId {
  initialize(options: { client_id: string; callback: (r: { credential: string }) => void; nonce: string; ux_mode: 'popup'; itp_support: boolean }): void
  renderButton(el: HTMLElement, options: Record<string, string | number>): void
}

interface AppleSignInResponse {
  authorization: { id_token: string }
  user?: { name?: { firstName?: string; lastName?: string } }
}

interface AppleId {
  auth: {
    init(options: { clientId: string; scope: string; redirectURI: string; usePopup: boolean; nonce: string; state: string }): void
    signIn(): Promise<AppleSignInResponse>
  }
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } }
    AppleID?: AppleId
  }
}

const GOOGLE_SCRIPT = 'https://accounts.google.com/gsi/client'
const APPLE_SCRIPT = 'https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js'

const loaded = new Map<string, Promise<void>>()

function loadScript(src: string): Promise<void> {
  const existing = loaded.get(src)
  if (existing) {
    return existing
  }
  const promise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = src
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => {
      loaded.delete(src)
      reject(new Error('Could not load sign in, check your connection'))
    }
    document.head.appendChild(script)
  })
  loaded.set(src, promise)
  return promise
}

/** Draws the Google button into el; onDone gets the account once Google and the API agree */
export async function renderGoogleButton(
  el: HTMLElement,
  clientId: string,
  onDone: (account: Account) => void,
  onError: (message: string) => void,
): Promise<void> {
  await loadScript(GOOGLE_SCRIPT)
  const google = window.google?.accounts.id
  if (!google) {
    throw new Error('Google sign in did not load')
  }
  const { nonce } = await accountApi.nonce()
  google.initialize({
    client_id: clientId,
    nonce,
    ux_mode: 'popup',
    itp_support: true,
    callback: ({ credential }) => {
      accountApi.google(credential).then(
        (account) => {
          signedIn(account)
          onDone(account)
        },
        (e: unknown) => onError(e instanceof Error ? e.message : 'Sign in failed'),
      )
    },
  })
  google.renderButton(el, { theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', width: Math.min(el.clientWidth || 320, 400) })
}

/** Opens the Apple popup; resolves with the account, or null when the person closed the popup */
export async function signInWithApple(servicesId: string): Promise<Account | null> {
  await loadScript(APPLE_SCRIPT)
  const apple = window.AppleID
  if (!apple) {
    throw new Error('Apple sign in did not load')
  }
  const { nonce } = await accountApi.nonce()
  apple.auth.init({
    clientId: servicesId,
    scope: 'name email',
    redirectURI: `${window.location.origin}/signin`,
    usePopup: true,
    nonce,
    state: nonce,
  })
  let response: AppleSignInResponse
  try {
    response = await apple.auth.signIn()
  } catch (e: unknown) {
    // Apple rejects with { error: 'popup_closed_by_user' } when the person backs out
    const code = (e as { error?: string } | null)?.error
    if (code === 'popup_closed_by_user' || code === 'user_cancelled_authorize') {
      return null
    }
    throw new Error('Apple sign in failed, try again')
  }
  // Apple shares the name only the very first time
  const name = [response.user?.name?.firstName, response.user?.name?.lastName].filter(Boolean).join(' ') || null
  const account = await accountApi.apple(response.authorization.id_token, name)
  signedIn(account)
  return account
}

export async function devSignIn(email: string, name: string): Promise<Account> {
  const account = await accountApi.dev(email, name)
  signedIn(account)
  return account
}
