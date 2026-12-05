/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_PLS_RPC?: string;
  readonly VITE_ETH_RPC?: string;
  readonly VITE_DEFILLAMA_BRIDGE?: string;
  readonly VITE_OPC_BRIDGE_URL?: string;
  readonly VITE_PLS_BEACON_URL?: string;
  readonly VITE_ETH_BEACON_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
