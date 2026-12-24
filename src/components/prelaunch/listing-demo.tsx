"use client";

import {
  BathtubIcon,
  BedIcon,
  CaretDownIcon,
  CaretLeftIcon,
  HeartIcon,
  MapPinIcon,
  PauseIcon,
  PlayIcon,
} from "@phosphor-icons/react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

const homes = [
  {
    image: "hecta-img-2.webp",
    title: "One-bedroom flat in Ajah",
    beds: "1 bed",
    baths: "1 bath",
    rent: 1200000,
  },
  {
    image: "yaba-studio.jpg",
    title: "Studio apartment in Yaba",
    beds: "Studio",
    baths: "1 bath",
    rent: 850000,
  },
  {
    image: "lekki-flat.jpg",
    title: "Two-bedroom flat in Lekki",
    beds: "2 beds",
    baths: "2 baths",
    rent: 3600000,
  },
];

const firstDelay = 2400;
const slideInterval = 4400;
const compactRent = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

export function ListingDemo() {
  const container = useRef<HTMLElement>(null);
  const [paused, setPaused] = useState(false);
  const [step, setStep] = useState(0);
  const current = step % homes.length;

  useEffect(() => {
    const demo = container.current;
    if (!demo || paused || !window.IntersectionObserver) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const dialog = document.querySelector<HTMLDialogElement>("#waitlist");
    let visible = false;
    let timer: number | undefined;
    function schedule() {
      window.clearTimeout(timer);
      if (!visible || document.hidden || dialog?.open || reduced.matches)
        return;
      timer = window.setTimeout(
        () => setStep((s) => s + 1),
        step === 0 ? firstDelay : slideInterval,
      );
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.intersectionRatio >= 0.32;
        schedule();
      },
      { threshold: 0.32 },
    );
    observer.observe(demo);
    const modalObserver = new MutationObserver(schedule);
    if (dialog) modalObserver.observe(dialog, { attributeFilter: ["open"] });
    reduced.addEventListener("change", schedule);
    document.addEventListener("visibilitychange", schedule);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
      modalObserver.disconnect();
      reduced.removeEventListener("change", schedule);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [paused, step]);

  function slideClass(index: number) {
    if (step > 0) {
      if (index === current) return "slide arriving";
      if (index === (step - 1) % homes.length) return "slide departing";
    }
    return "slide";
  }

  return (
    <section
      className="demo"
      ref={container}
      aria-label="Sample homes with zero agency and legal fees"
    >
      <div className="phone">
        <div className="screen-title">
          <CaretLeftIcon className="icon" aria-hidden="true" /> Find your home
          <button
            type="button"
            className="playback"
            aria-label={
              paused ? "Play sample listings" : "Pause sample listings"
            }
            onClick={() => setPaused((p) => !p)}
          >
            {paused ? (
              <PlayIcon className="icon" aria-hidden="true" />
            ) : (
              <PauseIcon className="icon" aria-hidden="true" />
            )}
          </button>
        </div>
        <div className="tags">
          {["Price", "Property type", "Beds"].map((label) => (
            <span key={label}>
              {label} <CaretDownIcon className="icon" aria-hidden="true" />
            </span>
          ))}
        </div>
        <div className="feed">
          {homes.map((home, i) => (
            <div
              key={home.image}
              className={slideClass(i)}
              aria-hidden={i !== current}
            >
              <div className="listing">
                <Image
                  alt=""
                  src={`/images/${home.image}`}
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
                ₦{home.rent.toLocaleString("en-US")}
                <small> / year</small>
              </div>
              <strong>{home.title}</strong>
              <div className="meta">
                <BedIcon className="icon" aria-hidden="true" /> {home.beds}{" "}
                &nbsp; <BathtubIcon className="icon" aria-hidden="true" />{" "}
                {home.baths} &nbsp;{" "}
                <MapPinIcon className="icon" aria-hidden="true" /> Lagos
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="tally">
        <span>
          Rent / yr
          <b className="rents">
            {homes.map((home, i) => (
              <i
                key={home.image}
                className={slideClass(i)}
                aria-hidden={i !== current}
              >
                ₦{compactRent.format(home.rent)}
              </i>
            ))}
          </b>
        </span>
        <span>
          Agency fee<b>₦0</b>
        </span>
        <span>
          Legal fee<b>₦0</b>
        </span>
      </div>
    </section>
  );
}
