import type { Address } from "viem";

/**
 * Official PulseChain OmniBridge proxies (Cryptospecting / desk omnibridgeTx).
 * Same stack as omni/tokenbridge + ALM — we read; we don’t host the Go monitor.
 */
export const OMNI = {
  eth: {
    tokenMediator: "0x1715a3E4A142d8b698131108995174F37aEBA10D" as Address,
    plsMediator: "0xe20E337DB2a00b1C37139c873B92a0AAd3F468bF" as Address,
    amb: "0xd0764FAe29E0a6a96fF685f71CfC685456D5636c" as Address,
    validators: "0x2fa878ab3f87cc1c9737fc071108f904c0b0c95d" as Address,
  },
  pls: {
    tokenMediator: "0x4fD0aaa7506f3d9cB8274bdB946Ec42A1b8751Ef" as Address,
    plsMediator: "0x0e18d0d556b652794EF12Bf68B2dC857EF5f3996" as Address,
    amb: "0x6ef79FD6f9f840264332884240539Ed7A2dA8b2b" as Address,
    validators: "0x0fd542ff87cd22db5402c92decb13d2bdfb995b7" as Address,
  },
} as const;

/** Well-known bridged / native tokens for symbol + decimals (ETH + Pulse sides). */
export const TOKEN_META: Record<
  string,
  { symbol: string; decimals: number; usdHint?: number }
> = {
  // Ethereum natives / majors
  "0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2": { symbol: "WETH", decimals: 18, usdHint: 3000 },
  "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48": { symbol: "USDC", decimals: 6, usdHint: 1 },
  "0xdac17f958d2ee523a2206206994597c13d831ec7": { symbol: "USDT", decimals: 6, usdHint: 1 },
  "0x6b175474e89094c44da98b954eedeac495271d0f": { symbol: "DAI", decimals: 18, usdHint: 1 },
  "0x2b591e99afe9f32eaa6214f7b7629768c40eeb39": { symbol: "HEX", decimals: 8, usdHint: 0.005 },
  // Pulse mirrored / e-tokens (common)
  "0x02dcdd04e3f455d838cd124807c3c03880f01c40": { symbol: "WETH", decimals: 18, usdHint: 3000 },
  "0x15d38573d2feeb82e7ad5187ab8c1d52810b1f07": { symbol: "USDC", decimals: 6, usdHint: 1 },
  "0x0cb6f5a34ad42ec934882a05265a7d5f59b51a2f": { symbol: "USDT", decimals: 6, usdHint: 1 },
  "0xefd766ccb38eaf1dfd701853bfce31359239f305": { symbol: "DAI", decimals: 18, usdHint: 1 },
  "0x57fde0a71132198bbec454c0408360a43eddfe9b": { symbol: "HEX", decimals: 8, usdHint: 0.005 },
  "0xa1077a294dde1b09bb078844df40758a5d0f9a27": { symbol: "WPLS", decimals: 18, usdHint: 0.00003 },
};

export function tokenMeta(address: string) {
  return TOKEN_META[address.toLowerCase()] ?? {
    symbol: `${address.slice(0, 6)}…`,
    decimals: 18,
  };
}
