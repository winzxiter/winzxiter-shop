"use client";
import { useState } from "react";
export default function BuyButton({productId}:{productId:string}){const [busy,setBusy]=useState(false);const [msg,setMsg]=useState("");
 async function buy(){setBusy(true);setMsg("");try{const r=await fetch("/api/orders",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({product_id:productId,quantity:1})});const j=await r.json();if(!r.ok)throw new Error(j.error||"Gagal membuat pesanan");setMsg(`Pesanan ${j.order_code} dibuat. Pembayaran belum diaktifkan.`);}catch(e){setMsg(e instanceof Error?e.message:"Terjadi kesalahan");}finally{setBusy(false)}}
 return <div><button className="btn" disabled={busy} onClick={buy}>{busy?"Memproses…":"Buat pesanan"}</button>{msg&&<p className="muted">{msg}</p>}</div>}
