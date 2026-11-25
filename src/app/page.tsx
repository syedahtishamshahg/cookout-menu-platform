import Link from "next/link";
import HeaderSearch from "@/components/header-search";

const discovery = [
  ["MENU INDEX", "Every category, searchable", "/menu/", "01"],
  ["PRICE INTELLIGENCE", "Location-aware pricing", "/menu/prices/", "02"],
  ["NUTRITION LAB", "Calories, protein & sodium", "/nutrition/", "03"],
  ["TRAY STUDIO", "Build a custom meal", "/tools/tray-builder/", "04"],
  ["SHAKE LAB", "Mix two flavors", "/tools/shake-mixer/", "05"],
  ["LOCATION FINDER", "Explore stores & hours", "/locations/", "06"],
];

const categories = [
  ["BURGERS", "01", "/menu/category/burgers/"],
  ["CHICKEN", "02", "/menu/category/chicken/"],
  ["BBQ", "03", "/menu/category/bbq/"],
  ["HOT DOGS", "04", "/menu/category/hot-dogs/"],
  ["WRAPS", "05", "/menu/category/wraps/"],
  ["QUESADILLAS", "06", "/menu/category/quesadillas/"],
  ["SIDES", "07", "/menu/category/sides/"],
  ["DRINKS & FLOATS", "08", "/menu/category/drinks/"],
  ["MILKSHAKES", "09", "/menu/category/milkshakes/"],
  ["TRAYS", "10", "/menu/category/trays/"],
];

export default function Home() {
  return (
    <div className="new-home">
      <header className="new-header">
        <div className="container new-nav">
          <Link className="new-brand" href="/" aria-label="Cook Out Menu">
            <span className="new-brand-logo" aria-hidden="true">CO</span>
            <span>COOK OUT <i>INDEX</i></span>
          </Link>
          <nav className="new-navlinks" aria-label="Main navigation">
            <Link href="/menu/">Menu</Link>
            <Link href="/menu/prices/">Prices</Link>
            <Link href="/nutrition/">Nutrition</Link>
            <Link href="/locations/">Locations</Link>
            <Link href="/tools/">Tools</Link>
          </nav>
          <div className="new-nav-actions">
            <Link className="new-ai-link" href="/ai/">✦ Ask AI</Link>
            <HeaderSearch />
          </div>
        </div>
      </header>
      <main>
        <section className="index-hero">
          <video
            className="index-hero-video"
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            poster="https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=1400&q=85"
            aria-hidden="true"
          >
            <source src="https://videos.pexels.com/video-files/5920312/5920312-hd_1920_1080_25fps.mp4" type="video/mp4" />
          </video>
          <div className="index-hero-video-overlay" />
          <div className="index-grid-lines" />
          <div className="container index-hero-inner">
            <div className="index-hero-copy">
              <div className="index-kicker"><span /> INDEPENDENT MENU INTELLIGENCE · 2026</div>
              <h1>The Cook Out<br /><em>menu, decoded.</em></h1>
              <p>Search the menu. Compare nutrition. Build a tray. Explore prices by location. Then ask AI anything.</p>
              <form className="index-search" action="/search">
                <span>⌕</span>
                <input name="q" placeholder="Search burgers, shakes, calories, prices..." aria-label="Search Cook Out" />
                <button type="submit">SEARCH</button>
              </form>
              <div className="index-hero-links">
                <Link href="/menu/">EXPLORE MENU <b>↗</b></Link>
                <Link href="/ai/">ASK COOK OUT AI <b>✦</b></Link>
              </div>
            </div>
            <div className="index-hero-visual" aria-hidden="true">
              <div className="hero-feature-photo">
                <img src="https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=1400&q=85" alt="Close-up burger photograph for menu inspiration" />
                <div className="hero-feature-caption">
                  <span>THE MENU EDIT</span>
                  <strong>Big flavor. No guesswork.</strong>
                  <small>Explore menu items, nutrition and price information</small>
                </div>
              </div>
              <span className="visual-tag tag-one">MENU<br /><b>140</b> ITEMS</span>
              <span className="visual-tag tag-two">AI<br /><b>24/7</b> GUIDE</span>
              <span className="visual-tag tag-three">SOURCE<br /><b>FIRST</b></span>
              <span className="visual-tag tag-four">NUTRITION<br /><b>CHECKED</b></span>
            </div>
          </div>
          <div className="container hero-ticker">
            <span>SCROLL TO EXPLORE</span>
            <i />
            <span>UNOFFICIAL · INDEPENDENT · SOURCE-AWARE</span>
          </div>
        </section>

        <section className="index-statement">
          <div className="container statement-grid">
            <div>
              <span className="index-label">01 / THE IDEA</span>
              <h2>Not another<br /><em>menu list.</em></h2>
            </div>
            <div className="statement-copy">
              <p>We are building a practical Cook Out intelligence layer — part menu guide, part nutrition explorer, part price tracker, part AI assistant.</p>
              <p>Information is separated from estimates, location variation is surfaced, and important claims stay tied to sources.</p>
              <Link href="/methodology/">READ OUR METHODOLOGY ↗</Link>
            </div>
          </div>
        </section>

        <section className="index-discovery">
          <div className="container">
            <div className="index-section-head">
              <div>
                <span className="index-label">02 / DISCOVER</span>
                <h2>One system.<br /><em>Six ways in.</em></h2>
              </div>
              <Link href="/tools/">ALL TOOLS ↗</Link>
            </div>
            <div className="discovery-grid">
              {discovery.map(([title, text, href, num]) => (
                <Link href={href} className="discovery-card" key={href}>
                  <span>{num}</span>
                  <div>
                    <small>{title}</small>
                    <h3>{text}</h3>
                  </div>
                  <b>↗</b>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="index-menu">
          <div className="container">
            <div className="index-section-head">
              <div>
                <span className="index-label">03 / MENU INDEX</span>
                <h2>Pick a lane.</h2>
              </div>
              <Link href="/menu/">FULL MENU ↗</Link>
            </div>
            <div className="category-index">
              {categories.map(([name, num, href]) => (
                <Link href={href} key={name}>
                  <span>{num}</span>
                  <strong>{name}</strong>
                  <b>↗</b>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="ai-feature">
          <div className="container ai-feature-grid">
            <div>
              <span className="index-label light">04 / INTELLIGENCE</span>
              <h2>Ask first.<br /><em>Dig deeper.</em></h2>
              <p>Cook Out Assistant is designed to answer menu, nutrition, price, tray, shake and site questions using the information we actually publish.</p>
              <div className="ai-feature-pills">
                <span>MENU</span>
                <span>NUTRITION</span>
                <span>TRAYS</span>
                <span>SHAKES</span>
                <span>PRICES</span>
              </div>
              <Link className="ai-feature-btn" href="/ai/">OPEN COOK OUT ASSISTANT <b>✦</b></Link>
            </div>
            <div className="ai-console">
              <div className="console-top">
                <span>CO / AI</span>
                <span>LIVE WORKBENCH</span>
              </div>
              <div className="console-q">&ldquo;What can I order if I want high protein?&rdquo;</div>
              <div className="console-line" />
              <div className="console-answer">
                <span>AI</span>
                <p>Let&rsquo;s narrow it down using the nutrition data currently published on this site. I&rsquo;ll avoid filling gaps with guesses.</p>
              </div>
              <div className="console-input">Ask anything about Cook Out... <b>↑</b></div>
            </div>
          </div>
        </section>

        <section className="index-trust">
          <div className="container trust-strip">
            <div>
              <span>✓</span>
              <strong>INDEPENDENT</strong>
              <small>Not affiliated with Cook Out</small>
            </div>
            <div>
              <span>◉</span>
              <strong>SOURCE-AWARE</strong>
              <small>Facts carry source context</small>
            </div>
            <div>
              <span>⌁</span>
              <strong>LOCATION-FIRST</strong>
              <small>Prices can vary by restaurant</small>
            </div>
            <div>
              <span>✦</span>
              <strong>AI-READY</strong>
              <small>Built for useful answers</small>
            </div>
          </div>
        </section>
      </main>

      <footer className="new-footer">
        <div className="container new-footer-main">
          <div>
            <Link className="new-brand" href="/">
              <span className="new-brand-symbol">C</span>
              <span>COOK OUT <i>INDEX</i></span>
            </Link>
            <p>An independent Cook Out information platform.<br />Useful, source-aware, and built for exploration.</p>
          </div>
          <div>
            <strong>EXPLORE</strong>
            <Link href="/menu/">Menu</Link>
            <Link href="/menu/prices/">Prices</Link>
            <Link href="/nutrition/">Nutrition</Link>
            <Link href="/locations/">Locations</Link>
          </div>
          <div>
            <strong>TOOLS</strong>
            <Link href="/tools/tray-builder/">Tray Builder</Link>
            <Link href="/tools/shake-mixer/">Shake Mixer</Link>
            <Link href="/ai/">Ask AI</Link>
            <Link href="/search/">Search</Link>
          </div>
          <div>
            <strong>TRUST</strong>
            <Link href="/sources/">Sources</Link>
            <Link href="/methodology/">Methodology</Link>
            <Link href="/contact/">Contact</Link>
          </div>
        </div>
        <div className="container new-footer-bottom">
          <span>© 2026 COOK OUT INDEX</span>
          <span>INDEPENDENT / UNOFFICIAL RESOURCE</span>
        </div>
      </footer>
    </div>
  );
}