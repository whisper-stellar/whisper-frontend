import {
  isConnected,
  isAllowed,
  setAllowed,
  getAddress,
  signTransaction,
} from "@stellar/freighter-api";

const NETWORK_PASSPHRASE_BY_NETWORK: Record<string, string> = {
  testnet: "Test SDF Network ; September 2015",
  mainnet: "Public Global Stellar Network ; September 2015",
};

export function getNetworkPassphrase(): string {
  const network = process.env.NEXT_PUBLIC_STELLAR_NETWORK ?? "testnet";
  return NETWORK_PASSPHRASE_BY_NETWORK[network] ?? NETWORK_PASSPHRASE_BY_NETWORK.testnet;
}

/** Connects to the user's Freighter wallet and returns their public address. */
export async function connectWallet(): Promise<string> {
  const connected = await isConnected();
  if (!connected.isConnected) {
    throw new Error("Freighter wallet extension is not installed.");
  }

  const allowed = await isAllowed();
  if (!allowed.isAllowed) {
    await setAllowed();
  }

  const { address, error } = await getAddress();
  if (error) {
    throw new Error(error);
  }
  return address;
}

/** Asks Freighter to sign a transaction XDR built by the backend. */
export async function signXdr(xdr: string, address: string): Promise<string> {
  const { signedTxXdr, error } = await signTransaction(xdr, {
    address,
    networkPassphrase: getNetworkPassphrase(),
  });
  if (error) {
    throw new Error(error);
  }
  return signedTxXdr;
}
