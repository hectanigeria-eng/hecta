"use client";
import { XIcon } from "@phosphor-icons/react";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";

const roles = [
  { key: "supporter", label: "Supporter" },
  { key: "seeker", label: "Home seeker" },
  { key: "landlord", label: "Landlord" },
] as const;

export function JoinButton() {
  return (
    <button
      type="button"
      className="btn"
      aria-haspopup="dialog"
      aria-controls="waitlist"
      onClick={() => {
        const dialog = document.getElementById("waitlist");
        if (dialog instanceof HTMLDialogElement) dialog.showModal();
      }}
    >
      Join waitlist
    </button>
  );
}

export function LandlordLink() {
  return (
    <Link
      href="#landlords"
      onClick={() => {
        const details = document.getElementById("landlords");
        if (details instanceof HTMLDetailsElement) details.open = true;
      }}
    >
      For landlords
    </Link>
  );
}

export function WaitlistDialog() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [active, setActive] = useState(0);
  const role = roles[active].key;
  return (
    <dialog
      ref={dialog}
      id="waitlist"
      aria-labelledby="signup"
      onClose={() => setActive(0)}
    >
      <div className="row">
        <Image
          className="brand"
          src="/assets/logo/hecta-logo-6.svg"
          width={1006}
          height={383}
          alt="Hecta"
        />
        <button
          className="close"
          aria-label="Close"
          type="button"
          onClick={() => dialog.current?.close()}
        >
          <XIcon className="icon" aria-hidden="true" />
        </button>
      </div>
      <h2 id="signup">Join the waitlist</h2>
      <div role="tablist" aria-label="Join as" className="roles">
        {roles.map(({ key, label }, index) => (
          <button
            key={key}
            id={key}
            type="button"
            role="tab"
            aria-selected={active === index}
            aria-controls="waitlist-fields"
            tabIndex={active === index ? 0 : -1}
            onClick={() => setActive(index)}
            onKeyDown={(e) => {
              const count = roles.length;
              const target: Record<string, number> = {
                ArrowRight: (index + 1) % count,
                ArrowLeft: (index + count - 1) % count,
                Home: 0,
                End: count - 1,
              };
              if (!Object.hasOwn(target, e.key)) return;
              e.preventDefault();
              const next = target[e.key];
              setActive(next);
              document.getElementById(roles[next].key)?.focus();
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="waitlist-fields" aria-labelledby={role}>
        {/* Keep collection off until a backend confirms durable storage. */}
        <form onSubmit={(e) => e.preventDefault()}>
          <input type="hidden" name="role" value={role} />
          <fieldset disabled>
            <div className="duo">
              <label>
                First name
                <input
                  name="firstName"
                  autoComplete="given-name"
                  placeholder="First name"
                  required
                  maxLength={100}
                />
              </label>
              <label>
                Last name
                <input
                  name="lastName"
                  autoComplete="family-name"
                  placeholder="Last name"
                  required
                  maxLength={100}
                />
              </label>
            </div>
            <label>
              Email address
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                placeholder="you@example.com"
                maxLength={254}
              />
            </label>
            <label>
              Phone or WhatsApp number
              <input
                type="tel"
                inputMode="tel"
                name="phone"
                autoComplete="tel"
                required
                placeholder="+234 803 000 0000"
                maxLength={30}
              />
            </label>
            {role !== "supporter" && (
              <div className="duo">
                <label>
                  City
                  <input
                    name="city"
                    required
                    autoComplete="address-level2"
                    maxLength={100}
                    placeholder="City"
                  />
                </label>
                <label>
                  State
                  <input
                    name="state"
                    required
                    autoComplete="address-level1"
                    maxLength={100}
                    placeholder="State"
                  />
                </label>
              </div>
            )}
            <button className="btn" type="submit">
              Signups open soon
            </button>
          </fieldset>
        </form>
      </div>
    </dialog>
  );
}
