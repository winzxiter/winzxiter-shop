"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

export default function AuthForm({mode}:{mode:"login"|"register"}) {
  const [email,setEmail]=useState(""); const [password,setPassword]=useState(""); const [name,setName]=useState(""); const [error,setError]=useState(""); const [busy,setBusy]=useState(false); const router=useRouter();
  async function submit(e:React.FormEvent){e.preventDefault();setBusy(true);setError("");const supabase=createClient();
    const result=mode==="login"
      ? await supabase.auth.signInWithPassword({email,password})
      : await supabase.auth.signUp({email,password,options:{data:{display_name:name}}});
    setBusy(false); if(result.error){setError(result.error.message);return;}
    if(mode==="register" && !result.data.session){setError("Pendaftaran berhasil. Periksa email untuk verifikasi, lalu masuk.");return;}
    router.push("/dashboard");router.refresh();
  }
  return <form className="panel" onSubmit={submit}>
    {mode==="register"&&<><label>Nama tampilan</label><input className="field" required value={name} onChange={e=>setName(e.target.value)}/></>}
    <label>Email</label><input className="field" type="email" required value={email} onChange={e=>setEmail(e.target.value)}/>
    <label>Password</label><input className="field" type="password" minLength={8} required value={password} onChange={e=>setPassword(e.target.value)}/>
    {error&&<p style={{color:"#ff8c9c"}}>{error}</p>}<button className="btn" disabled={busy} style={{width:"100%"}}>{busy?"Memproses…":mode==="login"?"Masuk":"Daftar"}</button>
  </form>;
}
