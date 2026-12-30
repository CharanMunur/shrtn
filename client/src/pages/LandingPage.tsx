import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  ArrowDownIcon,
  ArrowRightIcon,
  BurgerMenuThreeIcon,
  ChevronDownIcon,
  GithubIcon,
  LaptopIcon,
  MoonIcon,
  MultipleCrossCancelIcon,
  SunIcon,
} from "@/components/icons"
import { useAuth } from "@/providers/auth-provider"
import { useTheme } from "@/providers/theme-provider"
import { getAppDashboardBaseUrl } from "@/lib/env"
import "./landing.css"

const FAQs = [
  {
    question: "Is Shrtn free to use?",
    answer: "Yes. A free account includes custom links, QR codes, device routing, and click analytics. Shrtn is also open source under the MIT license.",
  },
  {
    question: "How many links can I save?",
    answer: "You can keep up to 25 links per account. Paused links still count toward that limit. Delete a link you no longer need to make room for another.",
  },
  {
    question: "Can I choose my own short URL?",
    answer: "Yes. Choose an available name between 3 and 30 characters using letters, numbers, hyphens, or underscores. Leave it blank to let Shrtn pick one.",
  },
  {
    question: "How long does a short link last?",
    answer: "Links expire after 30 days by default. When you create one, you can also choose 1, 7, or 90 days. A printed QR code points to the same link, so choose a duration that covers your event.",
  },
  {
    question: "What happens if I only set a website destination?",
    answer: "Everyone goes to that website. You can add a separate destination for iOS, Android, or both when you create the link.",
  },
  {
    question: "Can I take my click data with me?",
    answer: "Yes. Open analytics for a link and export recent clicks as a CSV file. It includes timestamps, locations, referrers, and campaign tags when available.",
  },
]

const features = [
  {
    art: "link-tag",
    title: "Custom short links",
    description: "Give a signup page a name you can say out loud, like shrtn.fun/workshop.",
  },
  {
    art: "device-routing",
    title: "Device routing",
    description: "Send visitors to the App Store, Google Play, or your site based on their device.",
  },
  {
    art: "qr-ticket",
    title: "QR codes for print",
    description: "Download a QR code for your link and put it on a poster, ticket, or slide.",
  },
]

export function LandingPage() {
  const navigate = useNavigate()
  const { token } = useAuth()
  const { theme, setTheme } = useTheme()
  const [menuOpen, setMenuOpen] = useState(false)
  const [openFaq, setOpenFaq] = useState<number | null>(0)

  const appBase = getAppDashboardBaseUrl()

  function goTo(path: string) {
    if (appBase) window.location.href = `${appBase}${path}`
    else navigate(path)
  }

  useEffect(() => {
    if (window.location.hash) {
      document.getElementById(window.location.hash.slice(1))?.scrollIntoView()
    }
    document.title = "Shrtn — Make every link count"
  }, [])

  return (
    <div className="lp" id="top">
      {/* Compact Sticky Navbar */}
      <header className="lp-header">
        <div className="lp-wrap lp-nav">
          <a className="lp-logo" href="#top" aria-label="Shrtn home">
            <img src="/logo.svg" alt="Shrtn" className="dark:invert" />
          </a>

          <nav className="lp-nav-links" aria-label="Main navigation">
            <a href="#features">Features</a>
            <a href="#analytics">Analytics</a>
            <a href="#access">Access</a>
            <a href="#faq">FAQ</a>
          </nav>

          <div className="lp-nav-actions">
            {token ? (
              <button
                type="button"
                className="lp-btn lp-btn-primary lp-btn-sm"
                onClick={() => goTo("/dashboard")}
              >
                Dashboard
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="lp-text-link"
                  onClick={() => goTo("/signin")}
                >
                  Log in
                </button>
                <button
                  type="button"
                  className="lp-btn lp-btn-primary lp-btn-sm"
                  onClick={() => goTo("/signup")}
                >
                  Start free
                </button>
              </>
            )}
          </div>

          <button
            type="button"
            className="lp-mobile-toggle"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? (
              <MultipleCrossCancelIcon className="size-4.5" aria-hidden />
            ) : (
              <BurgerMenuThreeIcon className="size-4.5" aria-hidden />
            )}
          </button>
        </div>

        {menuOpen && (
          <nav className="lp-mobile-menu" aria-label="Mobile navigation">
            <div className="lp-wrap lp-mobile-menu-inner">
              <a href="#features" onClick={() => setMenuOpen(false)}>Features</a>
              <a href="#analytics" onClick={() => setMenuOpen(false)}>Analytics</a>
              <a href="#access" onClick={() => setMenuOpen(false)}>Access</a>
              <a href="#faq" onClick={() => setMenuOpen(false)}>FAQ</a>
              <div className="lp-mobile-actions">
                <button
                  type="button"
                  className="lp-btn lp-btn-neutral lp-btn-sm"
                  onClick={() => goTo(token ? "/dashboard" : "/signin")}
                >
                  {token ? "Dashboard" : "Log in"}
                </button>
                {!token && (
                  <button
                    type="button"
                    className="lp-btn lp-btn-primary lp-btn-sm"
                    onClick={() => goTo("/signup")}
                  >
                    Start free
                  </button>
                )}
              </div>
            </div>
          </nav>
        )}
      </header>

      <main>
        {/* Hero */}
        <section className="lp-wrap lp-screen lp-hero">
          <div className="lp-hero-copy">
            <img className="lp-hero-art" src="/illustrations/shorten.svg" alt="" width="560" height="148" />
            <h1>
              Short links.
              <br />
              Room for more.
            </h1>
            <p>
              Shrtn is a free, open source URL shortener. Create custom links and QR codes, then see where your clicks come from.
            </p>
            <div className="lp-hero-cta">
              <button
                type="button"
                className="lp-btn lp-btn-primary"
                onClick={() => goTo(token ? "/dashboard" : "/signup")}
              >
                {token ? "Open dashboard" : "Start for free"}
                <ArrowRightIcon className="size-4" aria-hidden />
              </button>
              <a
                href="https://github.com/CharanMunur/shrtn"
                target="_blank"
                rel="noopener noreferrer"
                className="lp-btn lp-btn-neutral"
              >
                <GithubIcon className="size-4" aria-hidden />
                GitHub
              </a>
            </div>
          </div>
          <a href="#features" className="lp-explore">
            Explore features
            <ArrowDownIcon className="size-4" aria-hidden />
          </a>
        </section>

        <section id="features" className="lp-wrap lp-screen lp-section" aria-labelledby="features-title">
          <div className="lp-section-head">
            <h2 id="features-title">One link, wherever you share it.</h2>
            <p>Choose a name, set a destination for each device, and take your link from a profile to a printed poster.</p>
          </div>
          <div className="lp-features">
            {features.map(({ art, title, description }) => (
              <article key={art} className="lp-shell lp-feature">
                <div className="lp-panel lp-art">
                  <img src={`/illustrations/${art}.svg`} alt="" loading="lazy" />
                </div>
                <div className="lp-caption">
                  <h3>{title}</h3>
                  <p>{description}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section id="analytics" className="lp-wrap lp-screen lp-section lp-story" aria-labelledby="analytics-title">
          <div className="lp-shell lp-story-art">
            <div className="lp-panel lp-art">
              <img src="/illustrations/reach.svg" alt="" loading="lazy" />
            </div>
          </div>
          <div className="lp-story-copy">
            <h2 id="analytics-title">See what drives clicks.</h2>
            <p>See whether your newsletter or your latest social post brought more people to your workshop.</p>
            <dl>
              <dt>Where readers are</dt>
              <dd>Explore clicks by country, region, and city.</dd>
              <dt>When to share</dt>
              <dd>Use daily trends and peak hours to time your next post.</dd>
              <dt>Which campaigns worked</dt>
              <dd>Compare UTM tags and export recent clicks as a CSV.</dd>
            </dl>
          </div>
        </section>

        <section id="access" className="lp-wrap lp-screen lp-section lp-story lp-access" aria-labelledby="access-title">
          <div className="lp-shell lp-story-art">
            <div className="lp-panel lp-art">
              <img src="/illustrations/lock-and-key.svg" alt="" loading="lazy" />
            </div>
          </div>
          <div className="lp-story-copy">
            <h2 id="access-title">Manage access to your short links.</h2>
            <p>These settings apply to the short link. They don’t change who can visit the original URL directly.</p>
            <dl>
              <dt>Password protection</dt>
              <dd>Ask visitors for a password before redirecting them.</dd>
              <dt>Expiration and click limits</dt>
              <dd>Choose a lifespan of 1, 7, 30, or 90 days and add an optional click limit.</dd>
              <dt>Pause and resume</dt>
              <dd>Turn a link off in My Links, then turn it back on without changing the short URL.</dd>
            </dl>
          </div>
        </section>

        {/* Open Hairline FAQ */}
        <section id="faq" className="lp-wrap lp-screen lp-section lp-faq-section">
          <div className="lp-section-head">
            <h2>Frequently asked questions</h2>
          </div>

          <div className="lp-faq-list">
            {FAQs.map((item, index) => (
              <div className={`lp-faq-item ${openFaq === index ? "is-open" : ""}`} key={item.question}>
                <button
                  type="button"
                  aria-expanded={openFaq === index}
                  aria-controls={`faq-answer-${index}`}
                  onClick={() => setOpenFaq(openFaq === index ? null : index)}
                >
                  <span>{item.question}</span>
                  <ChevronDownIcon className="size-4" aria-hidden />
                </button>
                <div id={`faq-answer-${index}`} hidden={openFaq !== index}>
                  <p>{item.answer}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

      </main>

      <footer className="lp-wrap lp-screen lp-footer-wrap">
        <div className="lp-close">
          <h2>Ready to shorten your next link?</h2>
          <button
            type="button"
            className="lp-btn lp-btn-primary"
            onClick={() => goTo(token ? "/dashboard" : "/signup")}
          >
            {token ? "Open dashboard" : "Start for free"}
            <ArrowRightIcon className="size-4" aria-hidden />
          </button>
        </div>
        <div className="lp-shell lp-footer-shell">
          <div className="lp-panel lp-footer-panel">
            <div className="lp-footer-brand">
              <img src="/logo.svg" alt="Shrtn" className="dark:invert" />
              <p>Short links, QR codes, and click analytics.</p>
            </div>

            <div className="lp-footer-cols">
              <div>
                <strong>Product</strong>
                <a href="#features">Features</a>
                <a href="#analytics">Analytics</a>
                <a href="#access">Access</a>
                <a href="#faq">FAQ</a>
              </div>
              <div>
                <strong>Account</strong>
                <button type="button" onClick={() => goTo("/signin")}>Log in</button>
                <button type="button" onClick={() => goTo("/signup")}>Start free</button>
                <button type="button" onClick={() => goTo("/dashboard")}>Dashboard</button>
              </div>
              <div>
                <strong>Open source</strong>
                <a href="https://github.com/CharanMunur/shrtn" target="_blank" rel="noopener noreferrer">
                  GitHub
                </a>
                <a href="https://github.com/CharanMunur/shrtn/blob/master/LICENSE" target="_blank" rel="noopener noreferrer">
                  MIT License
                </a>
              </div>
            </div>
          </div>

          <div className="lp-footer-bar">
            <span>© {new Date().getFullYear()} Shrtn. Free and open-source.</span>

            <div className="lp-footer-right">
              <a href="https://github.com/CharanMunur/shrtn" target="_blank" rel="noopener noreferrer">
                Source code
              </a>
              <span className="lp-footer-sep" aria-hidden="true" />
              <div className="lp-theme-toggle" role="group" aria-label="Color theme">
                {([
                  { id: "light", label: "Light", icon: <SunIcon className="size-3.5" aria-hidden /> },
                  { id: "dark", label: "Dark", icon: <MoonIcon className="size-3.5" aria-hidden /> },
                  { id: "system", label: "System", icon: <LaptopIcon className="size-3.5" aria-hidden /> },
                ] as const).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    title={t.label}
                    aria-label={`${t.label} theme`}
                    aria-pressed={theme === t.id}
                    onClick={() => setTheme(t.id)}
                    className={theme === t.id ? "is-active" : ""}
                  >
                    {t.icon}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
