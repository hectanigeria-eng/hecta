"use client";

import { useState } from "react";
import { ScrollReveal } from "./scroll-reveal";

const money = (n: number) => `₦${n.toLocaleString("en-US")}`;
const rates = [0, 5, 10, 15, 20, 25, 30, 35];

export function FeeCalculator() {
  const [annualRent, setAnnualRent] = useState<number | null>(1200000);
  const [monthly, setMonthly] = useState(false);
  const [agency, setAgency] = useState(25);
  const [legal, setLegal] = useState(10);
  const factor = monthly ? 12 : 1;
  const rent =
    annualRent === null
      ? ""
      : Math.round(annualRent / factor).toLocaleString("en-US");
  const fee = (rate: number) => Math.round(((annualRent ?? 0) * rate) / 100);

  return (
    <ScrollReveal className="calc">
      <div className="row">
        <label htmlFor="rent">Enter your rent</label>
        <div className="switch">
          <button
            type="button"
            aria-pressed={monthly}
            onClick={() => setMonthly(true)}
          >
            Monthly
          </button>
          <button
            type="button"
            aria-pressed={!monthly}
            onClick={() => setMonthly(false)}
          >
            Annual
          </button>
        </div>
      </div>
      <div className="entry">
        ₦
        <input
          id="rent"
          inputMode="numeric"
          value={rent}
          autoComplete="off"
          placeholder="0"
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, "").slice(0, 11);
            setAnnualRent(digits ? Number(digits) * factor : null);
          }}
        />
        <small>{monthly ? "/ mo" : "/ yr"}</small>
      </div>
      {[
        { name: "Agency", rate: agency, change: setAgency },
        { name: "Legal", rate: legal, change: setLegal },
      ].map(({ name, rate, change }) => (
        <div className="line" key={name}>
          <label>
            {name} fee
            <select
              id={name.toLowerCase()}
              aria-label={`${name} fee percentage`}
              value={rate}
              onChange={(e) => change(Number(e.target.value))}
            >
              {rates.map((n) => (
                <option key={n} value={n}>
                  {n}%
                </option>
              ))}
            </select>
          </label>
          <b>
            ₦0 <small>{money(fee(rate))}</small>
          </b>
        </div>
      ))}
      <div className="row total">
        Potential savings{" "}
        <output id="total" htmlFor="rent agency legal" aria-live="polite">
          {money(fee(agency) + fee(legal))}
        </output>
      </div>
      <p>
        Estimate based on one year’s rent and your selected rates. Other move-in
        costs may apply.
      </p>
    </ScrollReveal>
  );
}
