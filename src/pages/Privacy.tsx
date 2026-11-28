import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { TopBar } from '../components/ui'

const UPDATED = '28 November 2026'

/** Privacy policy and terms for iTaste accounts on itaste.beer and itaste.wine; Google and Apple sign in link here */
export default function Privacy() {
  return (
    <div className="min-h-screen bg-foam">
      <TopBar title="Privacy and terms" />
      <main className="mx-auto flex max-w-2xl flex-col gap-6 px-4 pb-20 pt-10 text-[16px] leading-relaxed">
        <div>
          <h1 className="font-display text-5xl leading-none">Privacy and terms</h1>
          <p className="mt-3 text-sm text-muted">Last updated {UPDATED}</p>
        </div>

        <Section title="What we keep">
          <p>
            When you sign in with Google or Apple we receive your name, your email address and, from Google, your profile picture. We
            keep them so you can get back into your account. We never see or store your password. One account works on both
            iTaste.beer and iTaste.wine.
          </p>
          <p>
            We store what you put into iTaste yourself: the wines in your cellar, how many bottles you have, when to drink them,
            prices, stores and notes, the wines and beers on your list, your friends, and the wines you recommend to them.
          </p>
          <p>
            Photos of bottle labels are sent to Anthropic&apos;s Claude to read the label. We do not keep the photos.
          </p>
          <p>
            Tastings work without an account. In a tasting we keep your name and your scores, as part of the room. When you are
            signed in, your first name is used in tastings unless you change it.
          </p>
          <p>
            Other signed in people can find you by your name, or by your exact email address, to send you a friend request. They
            see only your name and picture, never your email. Your friends see the wines you recommend to them.
          </p>
        </Section>

        <Section title="What we do not do">
          <p>We do not sell your data, share it with advertisers, or send you marketing email.</p>
        </Section>

        <Section title="Who handles it">
          <p>
            The site runs on Railway. Wine details and bottle pictures come from Vivino, and beer details from Untappd. Sign in is handled by Google and Apple, and
            label reading by Anthropic. Each only gets what it needs for its part.
          </p>
        </Section>

        <Section title="Deleting your data">
          <p>
            You can delete your account at any time from the <Link to="/account" className="font-semibold text-pink">account page</Link>.
            That removes your cellar, your list, your friends, your recommendations and your sign in for good.
          </p>
        </Section>

        <Section title="Terms">
          <p>
            iTaste is a free service, offered as it is. Wine and beer details come from Vivino and Untappd and may be incomplete.
            Please drink responsibly and only if you are of legal drinking age where you live.
          </p>
        </Section>

        <Section title="Contact">
          <p>
            Questions or requests: <a href="mailto:gumbosveins@gmail.com" className="font-semibold text-pink">gumbosveins@gmail.com</a>
          </p>
        </Section>
      </main>
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-serif text-3xl font-semibold">{title}</h2>
      {children}
    </section>
  )
}
