import {
  BathtubIcon,
  BedIcon,
  CaretDownIcon,
  CaretLeftIcon,
  ChatsCircleIcon,
  CheckCircleIcon,
  FileTextIcon,
  HeartIcon,
  KeyIcon,
  MagnifyingGlassIcon,
  MapPinIcon,
  MinusIcon,
  PlusIcon,
  SealCheckIcon,
} from "@phosphor-icons/react/ssr";
import Image from "next/image";
import { FeeCalculator } from "@/components/prelaunch/fee-calculator";
import {
  JoinButton,
  LandlordLink,
  WaitlistDialog,
} from "@/components/prelaunch/waitlist-dialog";
import "@/components/prelaunch/prelaunch.css";

export default function Home() {
  return (
    <div className="hecta-launch">
      <main>
        <Hero />
        <Savings />
        <Homes />
        <Steps />
        <Agreement />
        <Questions />
        <Closing />
      </main>
      <Footer />
      <WaitlistDialog />
    </div>
  );
}

function Hero() {
  return (
    <section className="hero" id="top">
      <nav className="wrap" aria-label="Main">
        <a className="home" href="#top">
          <Image
            className="brand"
            src="/assets/logo/hecta-logo-6.svg"
            width={1006}
            height={383}
            alt="Hecta"
          />
        </a>
        <a href="#savings">Savings calculator</a>
        <a href="#how">How it works</a>
        <LandlordLink />
        <JoinButton />
      </nav>
      <div className="stage wrap">
        <div className="copy">
          <h1>
            Your next home
            <br />
            should cost rent.
            <br />
            Not extra fees.
          </h1>
          <p>
            Hecta is coming to Lagos. You’ll be able to rent directly from
            verified landlords without paying agency or legal fees.
          </p>
          <div className="actions">
            <JoinButton />
            <a href="#how">How it works</a>
          </div>
        </div>
        <div
          className="demo"
          role="img"
          aria-label="App preview. Example flat in Ajah at 1.2 million naira per year, with zero agency or legal fees."
        >
          <div className="phone">
            <div className="screen-title">
              <CaretLeftIcon className="icon" aria-hidden="true" /> Find your
              home
            </div>
            <div className="tags">
              <span>
                Price <CaretDownIcon className="icon" aria-hidden="true" />
              </span>
              <span>
                Property type{" "}
                <CaretDownIcon className="icon" aria-hidden="true" />
              </span>
              <span>
                Beds <CaretDownIcon className="icon" aria-hidden="true" />
              </span>
            </div>
            <div className="listing">
              <Image
                alt=""
                src="/images/hecta-img-2.webp"
                width={400}
                height={246}
                sizes="320px"
                loading="eager"
              />
              <span className="example">Sample listing</span>
              <span className="heart">
                <HeartIcon className="icon" aria-hidden="true" />
              </span>
            </div>
            <div className="price">
              ₦1,200,000<small> / year</small>
            </div>
            <strong>One-bedroom flat in Ajah</strong>
            <div className="meta">
              <BedIcon className="icon" aria-hidden="true" /> 1 bed &nbsp;{" "}
              <BathtubIcon className="icon" aria-hidden="true" /> 1 bath &nbsp;{" "}
              <MapPinIcon className="icon" aria-hidden="true" /> Lagos
            </div>
          </div>
          <div className="tally">
            <span>
              Rent / yr<b>₦1.2M</b>
            </span>
            <span>
              Agency fee<b>₦0</b>
            </span>
            <span>
              Legal fee<b>₦0</b>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

function Savings() {
  return (
    <section className="split wrap" id="savings">
      <div>
        <h2>Renting shouldn’t come with unnecessary costs.</h2>
        <p className="body">
          What would you keep if you rented directly? Enter your rent and the
          fees you’ve been quoted to see how much you could save.
        </p>
      </div>
      <div className="scene">
        <FeeCalculator />
      </div>
    </section>
  );
}

function Homes() {
  return (
    <section className="wrap promise" id="homes">
      <Image
        className="back"
        src="/images/hecta-img-10.webp"
        fill
        sizes="90vw"
        alt=""
      />
      <div>
        <h2>Find a home you can trust.</h2>
        <ul>
          <li>
            <CheckCircleIcon className="icon" aria-hidden="true" /> Homes
            checked before they’re listed
          </li>
          <li>
            <CheckCircleIcon className="icon" aria-hidden="true" /> Direct
            contact with the landlord
          </li>
          <li>
            <CheckCircleIcon className="icon" aria-hidden="true" /> Rent and
            deposits shown up front
          </li>
          <li>
            <CheckCircleIcon className="icon" aria-hidden="true" /> No agency or
            legal fees
          </li>
        </ul>
        <JoinButton />
      </div>
      <div className="sample">
        <div className="listing">
          <Image
            src="/images/ajah-flat.jpg"
            width={1536}
            height={1024}
            sizes="(max-width:800px) 78vw, 40vw"
            alt="A sunlit living room with a sofa and coffee table"
          />
          <span className="example">Sample listing</span>
        </div>
        <div className="sampleText">
          <div className="price">
            ₦1,200,000<small> / year</small>
          </div>
          <strong>One-bedroom flat in Ajah</strong>
          <div className="meta">
            1 bedroom &nbsp; · &nbsp; 1 bathroom &nbsp; · &nbsp; Lagos
          </div>
        </div>
      </div>
    </section>
  );
}

function Steps() {
  return (
    <section className="wrap steps" id="how">
      <h2>From search to keys in four steps.</h2>
      <p className="lead">Here’s how you’ll rent a home when Hecta launches.</p>
      <ol className="four">
        <li className="step">
          <MagnifyingGlassIcon className="icon" aria-hidden="true" />
          <strong>01</strong>
          <h3>Search</h3>
          <p>
            Choose your area, budget and move-in date to find homes that fit.
          </p>
        </li>
        <li className="step">
          <SealCheckIcon className="icon" aria-hidden="true" />
          <strong>02</strong>
          <h3>Verify</h3>
          <p>Check the property details and the landlord’s identity.</p>
        </li>
        <li className="step">
          <ChatsCircleIcon className="icon" aria-hidden="true" />
          <strong>03</strong>
          <h3>Apply</h3>
          <p>Talk to the landlord, arrange a viewing and apply directly.</p>
        </li>
        <li className="step">
          <KeyIcon className="icon" aria-hidden="true" />
          <strong>04</strong>
          <h3>Move in</h3>
          <p>Review the agreement together, sign it and collect your keys.</p>
        </li>
      </ol>
    </section>
  );
}

function Agreement() {
  return (
    <section className="wrap tools" id="agreement">
      <h2>
        Less paperwork.
        <br />
        More time to move.
      </h2>
      <p className="lead">
        Keep the details you agree with your landlord in one place.
      </p>
      <div className="pair">
        <div className="lease">
          <Image
            className="back"
            src="/images/hecta-img-4.webp"
            fill
            sizes="90vw"
            alt=""
          />
          <h3>A lease you can review together</h3>
          <p>
            You’ll be able to check the rent, flag changes and sign a digital
            copy when you’re both ready.
          </p>
          <div className="sheet">
            <strong>Sample tenancy agreement</strong>
            <span>
              1. Rent and payment dates{" "}
              <FileTextIcon className="icon" aria-hidden="true" />
            </span>
            <span>
              2. Maintenance{" "}
              <FileTextIcon className="icon" aria-hidden="true" />
            </span>
            <span>
              3. Notice period{" "}
              <FileTextIcon className="icon" aria-hidden="true" />
            </span>
          </div>
        </div>
        <div className="keyshot">
          <Image
            className="back"
            src="/images/moving-day.jpg"
            fill
            sizes="(max-width:800px) 90vw, 42vw"
            alt="Moving boxes beside a dining table in a sunlit apartment"
          />
        </div>
      </div>
      <div className="three">
        <div className="small">
          <h3>Smart search</h3>
          <p>
            Narrow your search by neighbourhood, rent, bedrooms and furnishing.
          </p>
        </div>
        <div className="small">
          <h3>Direct contact</h3>
          <p>
            Ask the landlord about service charges, repairs or viewing times in
            one conversation.
          </p>
        </div>
        <div className="small">
          <h3>Landlord checks</h3>
          <p>
            Hecta plans to check each landlord’s identity and right to list the
            property.
          </p>
        </div>
      </div>
    </section>
  );
}

function Questions() {
  return (
    <section className="wrap questions" id="faq">
      <h2>Frequently asked questions</h2>
      <details open>
        <summary>
          What fees could I save?{" "}
          <PlusIcon className="icon plus" aria-hidden="true" />
          <MinusIcon className="icon minus" aria-hidden="true" />
        </summary>
        <p>
          Hecta is designed to let you rent directly from a landlord without
          paying agency or legal fees. You’ll still need to budget for rent, any
          deposit and any service charges agreed with the landlord.
        </p>
      </details>
      <details>
        <summary>
          Can I view a home on Hecta today?{" "}
          <PlusIcon className="icon plus" aria-hidden="true" />
          <MinusIcon className="icon minus" aria-hidden="true" />
        </summary>
        <p>
          We’re still building Hecta. The homes shown here are examples. Join
          the waitlist and we’ll let you know when you can start browsing.
        </p>
      </details>
      <details>
        <summary>
          How will Hecta check a listing?{" "}
          <PlusIcon className="icon plus" aria-hidden="true" />
          <MinusIcon className="icon minus" aria-hidden="true" />
        </summary>
        <p>
          Before a home appears in search, we plan to check who is listing it
          and ask for documents that show they have permission to rent it out.
        </p>
      </details>
      <details>
        <summary>
          Where will Hecta launch?{" "}
          <PlusIcon className="icon plus" aria-hidden="true" />
          <MinusIcon className="icon minus" aria-hidden="true" />
        </summary>
        <p>
          We’re starting in Lagos. Tell us where you’d like to rent when you
          join the waitlist so we know which areas to prioritise.
        </p>
      </details>
      <details id="landlords">
        <summary>
          I’m a landlord. How do I get involved?{" "}
          <PlusIcon className="icon plus" aria-hidden="true" />
          <MinusIcon className="icon minus" aria-hidden="true" />
        </summary>
        <p>
          Choose “Landlord” on the waitlist and tell us where your property is.
          We’ll email you when you can submit your first listing.
        </p>
      </details>
    </section>
  );
}

function Closing() {
  return (
    <section className="wrap closing">
      <Image
        className="back"
        src="/images/hecta-img-9.webp"
        fill
        sizes="90vw"
        alt=""
      />
      <div>
        <h2>Move in with the money you saved.</h2>
        <p>
          Put what you’d spend on fees towards a new sofa, a fridge or the first
          month’s groceries.
        </p>
      </div>
      <JoinButton />
    </section>
  );
}

function Footer() {
  return (
    <footer>
      <div className="wrap">
        <div className="footgrid">
          <div>
            <a href="#top">
              <Image
                className="brand"
                src="/assets/logo/hecta-logo-2.webp"
                width={783}
                height={294}
                alt="Hecta"
              />
            </a>
            <p>
              A direct way for renters and landlords to meet. Coming soon to
              Lagos.
            </p>
          </div>
          <div>
            <strong>Renting</strong>
            <a href="#homes">Sample listing</a>
            <a href="#savings">Savings calculator</a>
          </div>
          <div>
            <strong>Product</strong>
            <a href="#how">How it works</a>
            <a href="#agreement">Agreements</a>
          </div>
          <div>
            <strong>Help</strong>
            <a href="#faq">FAQs</a>
            <LandlordLink />
            <a href="#top">Back to top</a>
          </div>
        </div>
        <div className="footer-cta">
          <p>Be the first to know when we launch</p>
          <JoinButton />
        </div>
        <div className="row footnote">
          <span>© 2026 Hecta. All rights reserved.</span>
          <span>Lagos, Nigeria</span>
        </div>
      </div>
    </footer>
  );
}
