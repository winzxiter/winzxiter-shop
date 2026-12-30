import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function Nav() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return <header className="container nav">
    <Link href="/" className="brand">WINZ<span>X</span>SHOP</Link>
    <nav style={{display:"flex",gap:16,alignItems:"center",fontSize:14}}>
      <Link href="/">Beranda</Link><Link href="/leaderboard">Leaderboard</Link>
      {user ? <Link className="btn secondary" href="/dashboard">Dashboard</Link> : <><Link href="/login">Masuk</Link><Link className="btn" href="/register">Daftar</Link></>}
    </nav>
  </header>;
}
