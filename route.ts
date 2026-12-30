import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";

const schema=z.object({product_id:z.string().uuid(),quantity:z.number().int().min(1).max(10)});
export async function POST(req:Request){
  const supabase=await createClient();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user)return NextResponse.json({error:"Silakan login."},{status:401});
  const parsed=schema.safeParse(await req.json().catch(()=>null));
  if(!parsed.success)return NextResponse.json({error:"Data pesanan tidak valid."},{status:400});
  const {data:profile}=await supabase.from("profiles").select("role").eq("id",user.id).single();
  const {data:p}=await supabase.from("products").select("id,name,customer_price,reseller_price,stock,active").eq("id",parsed.data.product_id).single();
  if(!p||!p.active)return NextResponse.json({error:"Produk tidak tersedia."},{status:404});
  if(p.stock<parsed.data.quantity)return NextResponse.json({error:"Stok tidak cukup."},{status:400});
  const unit=profile?.role==="reseller"?p.reseller_price:p.customer_price;
  const code=`WZ-${Date.now().toString(36).toUpperCase()}`;
  const {data:order,error}=await supabase.from("orders").insert({user_id:user.id,order_code:code,total:unit*parsed.data.quantity,status:"awaiting_payment"}).select().single();
  if(error)return NextResponse.json({error:"Tidak dapat membuat pesanan."},{status:500});
  const {error:itemError}=await supabase.from("order_items").insert({order_id:order.id,product_id:p.id,product_name:p.name,quantity:parsed.data.quantity,unit_price:unit});
  if(itemError){await supabase.from("orders").delete().eq("id",order.id);return NextResponse.json({error:"Gagal menyimpan detail pesanan."},{status:500});}
  return NextResponse.json({order_code:code,status:order.status,total:order.total,message:"Pesanan dibuat; gateway pembayaran belum diaktifkan."});
}
