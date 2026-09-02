import Link from "next/link";
import { EmptyLegForm } from "@/components/empty-leg-form";
import { FlightRouteMap } from "@/components/flight-route-map";
import { SpinningGlobe } from "@/components/spinning-globe";
import styles from "./page.module.css";

const categories = [
  { name: "Turboprop" },
  { name: "Light jet" },
  { name: "Midsize jet" },
  { name: "Super-midsize jet" },
  { name: "Heavy jet", image: "/images/private-jet-approach.jpg", alt: "Private jet on final approach" },
  { name: "Ultra-long-range", image: "/images/private-jet-ulr.jpg", alt: "Ultra-long-range private jet on the tarmac at sunset" },
];

const process = [
  ["01", "Share your itinerary", "Routes, timing, passenger count, and the details that matter."],
  ["02", "We source options", "Selected operators and brokers prepare options for review."],
  ["03", "Compare privately", "Review approved aircraft and pricing through a secure link."],
];

const faq = [
  ["Does a quote guarantee the aircraft?", "No. Pricing and aircraft availability remain subject to final operator confirmation."],
  ["Does Onyx book automatically?", "No. In this MVP, a representative confirms availability, contracts, and payment manually."],
  ["Can I request multiple stops?", "Yes. Select a multi-city trip and add up to eight flight legs."],
  ["Will operators receive my personal details?", "Providers receive only the trip information needed to prepare an option."],
];

const ticker = [
  <>Global operator network</>,
  <>Human-reviewed <em>every time</em></>,
  <>No <em>automatic</em> booking</>,
  <>Secure private comparison</>,
  <>One point of contact</>,
];

export default function Home() {
  return (
    <>
      <div className={styles.edgeBar} aria-hidden="true" />

      <section className={styles.hero}>
        <div className={styles.heroCopy}>
          <h1>Private jet quotes, <strong className={styles.emphasis}>Reimagined.</strong></h1>
          <p>Tell us where you need to be. We source and review suitable charter options so you can compare with confidence.</p>
          <Link className={styles.heroCta} href="/request-quote">Request a Quote</Link>
        </div>
        <SpinningGlobe />
      </section>

      <div className={styles.highlights}>
        <div><span>01</span><p>Human-reviewed options</p></div>
        <div><span>02</span><p>Secure, private comparison</p></div>
        <div><span>03</span><p>No automatic booking</p></div>
      </div>

      <section className={styles.routeSection}>
        <div className={styles.narrowHead}>
          <h2>Every route, mapped.</h2>
          <p>A sample of the missions Onyx coordinates most often. Switch routes to see how distance and timing shape the aircraft we recommend.</p>
        </div>
        <div style={{ marginTop: 40 }}>
          <FlightRouteMap />
        </div>
      </section>

      <div className={styles.ticker}>
        <div className={styles.tickerTrack}>
          <span>{ticker.map((item, i) => <span key={i}>{item}</span>)}</span>
          <span>{ticker.map((item, i) => <span key={i}>{item}</span>)}</span>
        </div>
      </div>

      <section id="how-it-works" className={styles.section}>
        <div className={styles.narrowHead}>
          <h2>Deliberate at every step.</h2>
          <p>Every request gets a single point of contact, from the first message to the final comparison.</p>
        </div>
        <div className={styles.stepsList}>
          {process.map(([number, title, text]) => (
            <div key={number} className={styles.stepRow}>
              <span>{number}</span>
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.narrowHead}>
          <h2>Right-sized for the mission.</h2>
          <p>Range, cabin, baggage, runway access, and passenger comfort all shape the right choice.</p>
        </div>
        <div className={styles.bento}>
          {categories.map((category) => (
            <div key={category.name} className={`${styles.bentoCell} ${category.image ? styles.bentoFeatured : ""}`}>
              {category.image && <img src={category.image} alt={category.alt} />}
              <span>{category.image ? "FEATURED" : "CATEGORY"}</span>
              <strong>{category.name}</strong>
            </div>
          ))}
        </div>
        <Link className={styles.moreLink} href="/aircraft">Explore categories &rarr;</Link>
      </section>

      <section className={styles.manifesto}>
        <p>We don&rsquo;t sell seats. We source <em>the right aircraft</em> for the mission at hand.</p>
      </section>

      <section className={styles.posterSection}>
        <div className={styles.posterCard}>
          <img src="/images/private-jet-takeoff.jpg" alt="Private jet taking off through warm sunset light" />
          <div className={styles.posterInner}>
            <h2>Quietly exacting.</h2>
            <p>Every shortlisted option is considered against the realities of your journey, from cabin comfort and luggage to timing and airport access.</p>
          </div>
        </div>
      </section>

      <section className={styles.businessPanel}>
        <div className={styles.businessCard}>
          <img src="/images/private-aviation-ramp.jpg" alt="Private aviation ramp at dusk" />
          <div className={styles.businessInner}>
            <h2>Complex schedules deserve a calm process.</h2>
            <p>Multi-city itineraries, team travel, and time-sensitive missions handled with one point of contact.</p>
            <Link className={styles.textLink} href="/request-quote">Plan business travel &rarr;</Link>
          </div>
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.emptyLeg}>
          <div className={styles.emptyLegCopy}>
            <h2>Flexible by design?</h2>
            <p>Tell us the routes and dates you can flex. This is an expression of interest, not guaranteed inventory.</p>
          </div>
          <div className={styles.emptyLegForm}><EmptyLegForm /></div>
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.narrowHead}><h2>Before you request.</h2></div>
        <div className={styles.faqList}>
          {faq.map(([question, answer]) => (
            <details key={question}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className={styles.posterSection}>
        <div className={styles.posterCard}>
          <img src="/images/private-jet-sunset.jpg" alt="Private jet at sunset on the runway" />
          <div className={styles.posterInner}>
            <h2>Start with the itinerary.</h2>
            <Link className={styles.heroCta} href="/request-quote">Request a Quote</Link>
          </div>
        </div>
      </section>
    </>
  );
}
