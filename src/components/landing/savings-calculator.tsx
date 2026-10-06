"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { ArrowRight } from "./icons";

interface SavingsCalculatorProps {
  agencyRate?: number;
  legalRate?: number;
}

const naira = (n: number) => `₦${Math.round(n).toLocaleString("en-US")}`;

export function SavingsCalculator({
  agencyRate: initialAgencyRate = 0.25,
  legalRate: initialLegalRate = 0.1,
}: SavingsCalculatorProps) {
  const [rawValue, setRawValue] = useState("1,200,000");
  const [isAnnual, setIsAnnual] = useState(true);
  const [agencyRate, setAgencyRate] = useState(initialAgencyRate);
  const [legalRate, setLegalRate] = useState(initialLegalRate);

  // Parse rent from formatted string
  const rent = parseInt(rawValue.replace(/\D/g, "")) || 0;

  const agencyFee = rent * agencyRate;
  const legalFee = rent * legalRate;
  const saved = agencyFee + legalFee;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Remove non-digits
    const numStr = e.target.value.replace(/\D/g, "");
    if (!numStr) {
      setRawValue("");
      return;
    }
    const num = parseInt(numStr, 10);
    setRawValue(num.toLocaleString("en-US"));
  };

  return (
    <div className="rounded-[32px] bg-white p-6 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.45)]">
      {/* Header & Toggle */}
      <div className="flex items-center justify-between">
        <h3 className="text-[17px] font-medium text-ink">Enter your rent</h3>
        <div className="flex items-center rounded-full bg-paper p-1 text-[13px] font-medium text-ink/70">
          <button
            onClick={() => setIsAnnual(false)}
            className={cn(
              "rounded-full px-3 py-1.5 transition-colors",
              !isAnnual ? "bg-white text-ink shadow-sm" : "hover:text-ink"
            )}
          >
            Monthly
          </button>
          <button
            onClick={() => setIsAnnual(true)}
            className={cn(
              "rounded-full px-3 py-1.5 transition-colors",
              isAnnual ? "bg-white text-ink shadow-sm" : "hover:text-ink"
            )}
          >
            Annual
          </button>
        </div>
      </div>

      {/* Input Field */}
      <div className="mt-5 flex items-center justify-between rounded-xl border border-ink/20 bg-white px-5 py-4 focus-within:border-mint focus-within:ring-1 focus-within:ring-mint">
        <div className="flex flex-1 items-center gap-1.5 text-[24px] font-medium text-[#0a2413]">
          <span>₦</span>
          <input
            type="text"
            value={rawValue}
            onChange={handleInputChange}
            className="w-full bg-transparent outline-none placeholder:text-ink/20"
            placeholder="0"
          />
        </div>
        <span className="text-[15px] text-ink/40">
          / {isAnnual ? "yr" : "mo"}
        </span>
      </div>

      {/* Savings Breakdown */}
      <div className="mt-4 rounded-[20px] bg-[#F5F6F2] p-5">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2">
              <p className="text-[15px] text-ink/70">Agency fee</p>
              <select
                value={agencyRate}
                onChange={(e) => setAgencyRate(Number(e.target.value))}
                className="cursor-pointer rounded-md border border-ink/10 bg-white px-1.5 py-0.5 text-[12px] font-medium text-ink/70 outline-none transition-colors hover:border-ink/20 focus:border-mint focus:ring-1 focus:ring-mint"
              >
                <option value={0.05}>5%</option>
                <option value={0.1}>10%</option>
                <option value={0.15}>15%</option>
                <option value={0.2}>20%</option>
                <option value={0.25}>25%</option>
                <option value={0.3}>30%</option>
                <option value={0.35}>35%</option>
              </select>
            </div>
            <p className="mt-0.5 text-[12px] text-ink/40 line-through">
              {naira(agencyFee)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[15px] font-bold text-[#0a2413]">₦0</p>
            <p className="mt-0.5 text-[12px] text-ink/40">
              {Math.round(agencyRate * 100)}% waived
            </p>
          </div>
        </div>

        <div className="mt-4 flex items-start justify-between border-t border-ink/5 pt-4">
          <div>
            <div className="flex items-center gap-2">
              <p className="text-[15px] text-ink/70">Legal fee</p>
              <select
                value={legalRate}
                onChange={(e) => setLegalRate(Number(e.target.value))}
                className="cursor-pointer rounded-md border border-ink/10 bg-white px-1.5 py-0.5 text-[12px] font-medium text-ink/70 outline-none transition-colors hover:border-ink/20 focus:border-mint focus:ring-1 focus:ring-mint"
              >
                <option value={0.05}>5%</option>
                <option value={0.1}>10%</option>
                <option value={0.15}>15%</option>
                <option value={0.2}>20%</option>
                <option value={0.25}>25%</option>
                <option value={0.3}>30%</option>
                <option value={0.35}>35%</option>
              </select>
            </div>
            <p className="mt-0.5 text-[12px] text-ink/40 line-through">
              {naira(legalFee)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[15px] font-bold text-[#0a2413]">₦0</p>
            <p className="mt-0.5 text-[12px] text-ink/40">
              {Math.round(legalRate * 100)}% waived
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-end justify-between border-t border-ink/5 pt-5">
          <span className="text-[13px] font-semibold tracking-wider text-ink/60 uppercase">
            TOTAL YOU SAVE
          </span>
          <span className="text-[40px] font-bold leading-none tracking-tight text-primary-600">
            {naira(saved)}
          </span>
        </div>
      </div>

      {/*
      <button
        type="button"
        data-waitlist
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-mint py-4 text-[16px] font-semibold text-ink transition-transform hover:scale-[1.02]"
      >
        Browse fee-free homes
        <ArrowRight className="h-4 w-4" />
      </button>
      */}
    </div>
  );
}
