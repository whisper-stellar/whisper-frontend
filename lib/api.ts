const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export interface BuildTipParams {
  tipperAddress: string;
  recipientAddress: string;
  tokenAddress: string;
  /** Amount in the token's smallest unit, as a numeric string. */
  amount: string;
}

export interface SubmitTipResult {
  hash: string;
  status: string;
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const message = await res.text().catch(() => res.statusText);
    throw new Error(`${path} failed (${res.status}): ${message}`);
  }

  return res.json() as Promise<T>;
}

/** Asks the backend to build an unsigned `tip_user` transaction for the caller to sign. */
export function buildTip(params: BuildTipParams): Promise<{ xdr: string }> {
  return postJson("/tips/build", params);
}

/** Submits a wallet-signed tip transaction to the backend for broadcast. */
export function submitTip(signedXdr: string): Promise<SubmitTipResult> {
  return postJson("/tips/submit", { signedXdr });
}
