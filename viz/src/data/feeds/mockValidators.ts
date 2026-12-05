import type { ChainValidatorSnapshot } from "../types";

export function buildMockPulseValidators(): ChainValidatorSnapshot {
  return {
    chain: "pls",
    active: 46842,
    owners: 545,
    participationPct: 96.7,
    clusters: [
      { owner: "0xVouch…pool", count: 8200, label: "Vouch-ish" },
      { owner: "0xStore…ops", count: 4100, label: "Validator store-ish" },
      { owner: "0xSolo…a1", count: 180 },
      { owner: "0xSolo…b2", count: 96 },
      { owner: "0xSolo…c3", count: 64 },
      { owner: "0xRest…", count: 34202, label: "long tail" },
    ],
    source: "mock",
    note: "Mock counts — wire beacon adapter for live active set",
  };
}

export function buildMockEthValidators(): ChainValidatorSnapshot {
  return {
    chain: "eth",
    active: 1_050_000,
    owners: null,
    participationPct: 99.1,
    clusters: [
      { owner: "lido-ish", count: 280_000, label: "large pool" },
      { owner: "coinbase-ish", count: 140_000, label: "cex" },
      { owner: "long-tail", count: 630_000, label: "rest" },
    ],
    source: "mock",
    note: "Placeholder until ETH beacon wire",
  };
}
