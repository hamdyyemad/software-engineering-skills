"use client";

import { useState } from "react";

export function AddressForm({ onChange }: { onChange: (address: { name: string; line1: string; city: string; country: string }) => void }) {
  const [address, setAddress] = useState({ name: "", line1: "", city: "", country: "" });

  function update(field: keyof typeof address, value: string) {
    const next = { ...address, [field]: value };
    setAddress(next);
    onChange(next);
  }

  return (
    <fieldset>
      <input placeholder="Full name" value={address.name} onChange={(e) => update("name", e.target.value)} />
      <input placeholder="Address" value={address.line1} onChange={(e) => update("line1", e.target.value)} />
      <input placeholder="City" value={address.city} onChange={(e) => update("city", e.target.value)} />
      <input placeholder="Country code" value={address.country} onChange={(e) => update("country", e.target.value)} />
    </fieldset>
  );
}
