"use client";
import { useState } from "react";import { createClient } from "@/lib/supabase/client";
export default function ApplyReseller(){const [note,setNote]=useState("");const [msg,setMsg]=useState("");const [busy,setBusy]=useState(false);
async function submit(){setBusy(true);setMsg("");const s=createClient();const {data:{user}}=await s.auth.getUser();if(!user){setMsg("Silakan login.");setBusy(false);return;}const {error}=await s.from("reseller_applications").insert({user_id:user.id,note});setMsg(error?error.message:"Pengajuan terkirim. Tunggu persetujuan admin.");setBusy(false)}
return <div><label>Alasan / informasi tambahan</label><textarea className="field" rows={4} value={note} onChange={e=>setNote(e.target.value)}/><button className="btn" disabled={busy} onClick={submit}>Kirim pengajuan</button>{msg&&<p className="muted">{msg}</p>}</div>}
