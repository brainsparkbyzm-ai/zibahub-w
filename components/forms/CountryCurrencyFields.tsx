"use client";

import { useState } from "react";
import { countries, currencies, secondaryCountries } from "@/config/geo";

const currencyOptions = [...new Set(Object.values(currencies))].sort();

export function CountryCurrencyFields({
  defaultCountry,
  defaultCurrency,
}: {
  defaultCountry: string;
  defaultCurrency: string;
}) {
  const [country, setCountry] = useState(defaultCountry);
  const [currency, setCurrency] = useState(defaultCurrency || currencies[defaultCountry] || "USD");

  function handleCountryChange(nextCountry: string) {
    setCountry(nextCountry);
    setCurrency(currencies[nextCountry] || "USD");
  }

  return (
    <>
      <label>Country<select name="country" value={country} onChange={(event) => handleCountryChange(event.target.value)}>
        <optgroup label="Primary markets">{countries.map((item) => <option key={item} value={item}>{item}</option>)}</optgroup>
        <optgroup label="Secondary markets">{secondaryCountries.map((item) => <option key={item} value={item}>{item}</option>)}</optgroup>
      </select></label>
      <label>Currency<select name="salaryCurrency" value={currency} onChange={(event) => setCurrency(event.target.value)}>
        {currencyOptions.map((item) => <option key={item} value={item}>{item}</option>)}
      </select></label>
    </>
  );
}
