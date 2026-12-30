import Link from "next/link";
import { requireUser } from "@/lib/auth";
import ApplyReseller from "@/components/apply-reseller";
export default async function ResellerPage(){const {profile}=await requireUser();return <main className="container" style={{maxWidth:650,padding:"36px 0"}}><Link href="/dashboard">← Dashboard</Link><h1>Open Reseller</h1><div className="panel"><p className="muted">Ajukan akun reseller. Harga khusus aktif setelah disetujui admin.</p><p>Status akun: <b>{profile?.role}</b></p><ApplyReseller/></div></main>}
