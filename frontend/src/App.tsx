import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ACCENT = "#fbbf24";

const ABI = [
  { name: "give", type: "function", stateMutability: "nonpayable", inputs: [{ name: "to", type: "address" }, { name: "rating", type: "uint8" }, { name: "reason", type: "string" }], outputs: [] },
  { name: "getAverage", type: "function", stateMutability: "view", inputs: [{ name: "addr", type: "address" }], outputs: [{ type: "uint256" }, { type: "uint256" }] },
  { name: "getStar", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ type: "tuple", components: [{ name: "from", type: "address" }, { name: "to", type: "address" }, { name: "rating", type: "uint8" }, { name: "reason", type: "string" }, { name: "timestamp", type: "uint256" }] }] },
  { name: "getMyReceived", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
  { name: "getMyGiven", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
  { name: "hasRated", type: "function", stateMutability: "view", inputs: [{ name: "from", type: "address" }, { name: "to", type: "address" }], outputs: [{ type: "bool" }] },
  { name: "totalRatings", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;

const s: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", background: "#080b14", color: "#e2e8f0", fontFamily: "Inter,sans-serif", padding: "24px" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 },
  title: { fontSize: 24, fontWeight: 700, color: ACCENT },
  tabs: { display: "flex", gap: 8, marginBottom: 24 },
  tab: (a: boolean) => ({ padding: "8px 20px", borderRadius: 8, border: "none", cursor: "pointer", background: a ? ACCENT : "#1e2533", color: a ? "#000" : "#94a3b8", fontWeight: 600 }),
  card: { background: "#111827", borderRadius: 12, padding: 20, marginBottom: 16, border: "1px solid #1e2533" },
  label: { display: "block", fontSize: 13, color: "#94a3b8", marginBottom: 6 },
  input: { width: "100%", background: "#1e2533", border: "1px solid #374151", borderRadius: 8, padding: "10px 14px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" as const, marginBottom: 14 },
  btn: { background: ACCENT, color: "#000", border: "none", borderRadius: 8, padding: "10px 20px", fontWeight: 700, cursor: "pointer", fontSize: 14 },
};

function StarCard({ id }: { id: bigint }) {
  const { data } = useReadContract({ address: ADDR, abi: ABI, functionName: "getStar", args: [id] });
  if (!data) return null;
  const [from, , rating, reason] = data as [string, string, number, string, bigint];
  return (
    <div style={s.card}>
      <div style={{ display: "flex", gap: 2, marginBottom: 6 }}>
        {Array.from({ length: 5 }, (_, i) => <span key={i} style={{ fontSize: 18, color: i < Number(rating) ? ACCENT : "#1e2533" }}>★</span>)}
        <span style={{ marginLeft: 8, fontSize: 13, color: "#64748b" }}>from {from.slice(0, 10)}...</span>
      </div>
      {reason && <div style={{ fontSize: 13, color: "#94a3b8" }}>{reason}</div>}
    </div>
  );
}

export default function App() {
  const { isConnected, address } = useAccount();
  const [tab, setTab] = useState<"rate" | "received">("received");
  const [to, setTo] = useState(""); const [rating, setRating] = useState(5); const [reason, setReason] = useState("");
  const [lookup, setLookup] = useState("");
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: confirming } = useWaitForTransactionReceipt({ hash });
  const { data: myReceived } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMyReceived" });
  const { data: myAvg } = useReadContract({ address: ADDR, abi: ABI, functionName: "getAverage", args: [address ?? "0x0000000000000000000000000000000000000000"] });
  const { data: lookupAvg } = useReadContract({ address: ADDR, abi: ABI, functionName: "getAverage", args: [(lookup || "0x0000000000000000000000000000000000000000") as `0x${string}`] });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalRatings" });

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div><div style={s.title}>⭐ GoldStar</div><div style={{ fontSize: 13, color: "#64748b" }}>Rate anyone on-chain • {total?.toString() ?? 0} ratings</div></div>
        <ConnectButton />
      </div>
      {isConnected && myAvg && (myAvg as bigint[])[1] > 0n && (
        <div style={{ ...s.card, background: "#0f172a", marginBottom: 24 }}>
          <div style={{ fontSize: 13, color: "#64748b" }}>Your rating</div>
          <div style={{ display: "flex", gap: 2, margin: "8px 0" }}>
            {Array.from({ length: 5 }, (_, i) => <span key={i} style={{ fontSize: 24, color: i < Number((myAvg as bigint[])[0]) ? ACCENT : "#374151" }}>★</span>)}
          </div>
          <div style={{ fontSize: 13, color: "#94a3b8" }}>{(myAvg as bigint[])[0].toString()}/5 average from {(myAvg as bigint[])[1].toString()} ratings</div>
        </div>
      )}
      {!isConnected ? <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>Connect wallet to rate or see ratings</div> : (
        <>
          <div style={s.tabs}>
            <button style={s.tab(tab === "received")} onClick={() => setTab("received")}>My Ratings</button>
            <button style={s.tab(tab === "rate")} onClick={() => setTab("rate")}>Rate Someone</button>
          </div>
          {tab === "received" && (
            <div>
              <div style={{ ...s.card, marginBottom: 24 }}>
                <label style={s.label}>Lookup any address</label>
                <input style={{ ...s.input, marginBottom: 8 }} value={lookup} onChange={e => setLookup(e.target.value)} placeholder="0x..." />
                {lookup && lookupAvg && <div style={{ fontSize: 13, color: ACCENT }}>{(lookupAvg as bigint[])[0].toString()}/5 avg ({(lookupAvg as bigint[])[1].toString()} ratings)</div>}
              </div>
              {(myReceived as bigint[])?.map(id => <StarCard key={id.toString()} id={id} />) ?? <div style={{ color: "#64748b", padding: 20 }}>No ratings yet</div>}
            </div>
          )}
          {tab === "rate" && (
            <div style={s.card}>
              <label style={s.label}>Address to Rate</label>
              <input style={s.input} value={to} onChange={e => setTo(e.target.value)} placeholder="0x..." />
              <label style={s.label}>Rating</label>
              <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
                {[1, 2, 3, 4, 5].map(r => <button key={r} onClick={() => setRating(r)} style={{ fontSize: 28, background: "transparent", border: "none", cursor: "pointer", color: r <= rating ? ACCENT : "#374151" }}>★</button>)}
              </div>
              <label style={s.label}>Reason (optional)</label>
              <input style={s.input} value={reason} onChange={e => setReason(e.target.value)} placeholder="Why this rating?" />
              <button style={{ ...s.btn, opacity: (isPending || confirming) ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "give", args: [to as `0x${string}`, rating, reason] })} disabled={isPending || confirming}>
                {isPending || confirming ? "Rating..." : "Give Stars"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
