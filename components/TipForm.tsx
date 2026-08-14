"use client";

import { useState, type FormEvent } from "react";
import { buildTip, submitTip } from "@/lib/api";
import { connectWallet, signXdr } from "@/lib/stellar";

type Status = "idle" | "connecting" | "building" | "signing" | "submitting" | "success" | "error";

const BUSY_STATUSES: Status[] = ["connecting", "building", "signing", "submitting"];

const STATUS_LABEL: Record<Status, string> = {
  idle: "Send tip",
  connecting: "Connecting wallet…",
  building: "Preparing transaction…",
  signing: "Waiting for signature…",
  submitting: "Sending…",
  success: "Send another tip",
  error: "Retry",
};

export function TipForm() {
  const [recipientAddress, setRecipientAddress] = useState("");
  const [tokenAddress, setTokenAddress] = useState("");
  const [amount, setAmount] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);

  const isBusy = BUSY_STATUSES.includes(status);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setTxHash(null);

    try {
      setStatus("connecting");
      const tipperAddress = await connectWallet();

      setStatus("building");
      const { xdr } = await buildTip({ tipperAddress, recipientAddress, tokenAddress, amount });

      setStatus("signing");
      const signedXdr = await signXdr(xdr, tipperAddress);

      setStatus("submitting");
      const result = await submitTip(signedXdr);

      setTxHash(result.hash);
      setStatus("success");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setStatus("error");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full max-w-sm flex-col gap-4">
      <h2 className="text-xl font-semibold text-black dark:text-zinc-50">Send a tip</h2>

      <label className="flex flex-col gap-1 text-sm text-zinc-600 dark:text-zinc-400">
        Recipient address
        <input
          required
          value={recipientAddress}
          onChange={(event) => setRecipientAddress(event.target.value)}
          placeholder="G..."
          className="rounded-md border border-black/10 bg-white px-3 py-2 text-black dark:border-white/10 dark:bg-black dark:text-zinc-50"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm text-zinc-600 dark:text-zinc-400">
        Token contract address
        <input
          required
          value={tokenAddress}
          onChange={(event) => setTokenAddress(event.target.value)}
          placeholder="C..."
          className="rounded-md border border-black/10 bg-white px-3 py-2 text-black dark:border-white/10 dark:bg-black dark:text-zinc-50"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm text-zinc-600 dark:text-zinc-400">
        Amount (base units)
        <input
          required
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          placeholder="1000"
          inputMode="numeric"
          pattern="[0-9]*"
          className="rounded-md border border-black/10 bg-white px-3 py-2 text-black dark:border-white/10 dark:bg-black dark:text-zinc-50"
        />
      </label>

      <button
        type="submit"
        disabled={isBusy}
        className="rounded-full bg-foreground px-5 py-2 text-background transition-colors hover:bg-[#383838] disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-[#ccc]"
      >
        {STATUS_LABEL[status]}
      </button>

      {status === "success" && txHash && (
        <p className="break-all text-sm text-green-600 dark:text-green-400">Tip sent — tx {txHash}</p>
      )}
      {status === "error" && error && (
        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
      )}

      <p className="text-xs text-zinc-500 dark:text-zinc-500">
        A 2% platform fee is taken automatically by the messaging contract; the rest goes straight to the recipient.
      </p>
    </form>
  );
}
