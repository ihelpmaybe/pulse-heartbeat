import { createPublicClient, http } from "viem";
import { ETH, PLS } from "./chains";

export const plsClient = createPublicClient({
  chain: {
    id: PLS.id,
    name: PLS.name,
    nativeCurrency: { name: "PLS", symbol: "PLS", decimals: 18 },
    rpcUrls: { default: { http: [PLS.rpc] } },
  },
  transport: http(PLS.rpc),
});

export const ethClient = createPublicClient({
  chain: {
    id: ETH.id,
    name: ETH.name,
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
    rpcUrls: { default: { http: [ETH.rpc] } },
  },
  transport: http(ETH.rpc),
});
