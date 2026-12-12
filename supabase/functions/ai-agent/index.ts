import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";
import { GatewayError, streamChatCompletion, type ChatRequest } from "npm:@lovable.dev/ai-gateway@0.2.1";
import type {} from "../_shared/ai-gateway/models.d.ts";
import { parseAiAgentRequest } from "../_shared/ai-agent-validation.ts";

interface AnalyticsData {
  products: any[];
  transactions: any[];
  purchases: any[];
  searchAnalytics: any[];
  lowStockProducts: any[];
  customers: any[];
  expenses: any[];
}

async function fetchAnalyticsData(supabase: any): Promise<AnalyticsData> {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  
  const [
    productsRes,
    transactionsRes,
    purchasesRes,
    searchAnalyticsRes,
    customersRes,
    expensesRes
  ] = await Promise.all([
    supabase.from('products').select(`
      id, name, current_stock, min_stock, selling_price, base_price, 
      categories(name), units(name, abbreviation)
    `).eq('is_active', true),
    
    supabase.from('transactions').select(`
      id, total_amount, created_at, payment_type,
      transaction_items(quantity, total_price, products(name, id))
    `).gte('created_at', thirtyDaysAgo.toISOString()).order('created_at', { ascending: false }),
    
    supabase.from('purchases').select(`
      id, total_amount, purchase_date, supplier_id,
      suppliers(name),
      purchase_items(quantity, unit_cost, product_id, expiration_date, products(name))
    `).gte('purchase_date', thirtyDaysAgo.toISOString()).order('purchase_date', { ascending: false }),
    
    supabase.from('search_analytics').select('*')
      .gte('created_at', thirtyDaysAgo.toISOString())
      .order('created_at', { ascending: false })
      .limit(500),
    
    supabase.from('customers').select('*').order('total_spent', { ascending: false }).limit(100),
    
    supabase.from('expenses').select('*')
      .gte('expense_date', thirtyDaysAgo.toISOString())
      .order('expense_date', { ascending: false })
  ]);

  const products = productsRes.data || [];
  const lowStockProducts = products.filter((p: any) => p.current_stock <= p.min_stock);

  return {
    products,
    transactions: transactionsRes.data || [],
    purchases: purchasesRes.data || [],
    searchAnalytics: searchAnalyticsRes.data || [],
    lowStockProducts,
    customers: customersRes.data || [],
    expenses: expensesRes.data || []
  };
}

function buildSystemPrompt(data: AnalyticsData): string {
  // Calculate key metrics
  const totalRevenue = data.transactions.reduce((sum, t) => sum + (t.total_amount || 0), 0);
  const totalTransactions = data.transactions.length;
  const totalExpenses = data.expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
  
  // Product sales analysis
  const productSales: Record<string, { name: string; quantity: number; revenue: number }> = {};
  data.transactions.forEach(t => {
    t.transaction_items?.forEach((item: any) => {
      const productId = item.products?.id;
      const productName = item.products?.name || 'Unknown';
      if (productId) {
        if (!productSales[productId]) {
          productSales[productId] = { name: productName, quantity: 0, revenue: 0 };
        }
        productSales[productId].quantity += item.quantity || 0;
        productSales[productId].revenue += item.total_price || 0;
      }
    });
  });
  
  const topSellingProducts = Object.values(productSales)
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 10);
  
  // Search analytics
  const searchTerms: Record<string, { count: number; noResults: number }> = {};
  data.searchAnalytics.forEach(s => {
    const term = s.search_query?.toLowerCase().trim();
    if (term) {
      if (!searchTerms[term]) {
        searchTerms[term] = { count: 0, noResults: 0 };
      }
      searchTerms[term].count++;
      if (s.results_count === 0) {
        searchTerms[term].noResults++;
      }
    }
  });
  
  const topSearches = Object.entries(searchTerms)
    .map(([term, data]) => ({ term, ...data }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 20);
  
  const noResultSearches = Object.entries(searchTerms)
    .filter(([_, data]) => data.noResults > 0)
    .map(([term, data]) => ({ term, noResultCount: data.noResults }))
    .sort((a, b) => b.noResultCount - a.noResultCount)
    .slice(0, 10);

  // Purchase suggestions based on stock and sales
  const purchaseSuggestions = data.products.map(p => {
    const sales = productSales[p.id];
    const avgDailySales = sales ? sales.quantity / 30 : 0;
    const daysOfStock = avgDailySales > 0 ? p.current_stock / avgDailySales : 999;
    const suggestedPurchase = Math.max(0, Math.ceil(avgDailySales * 14) - p.current_stock); // 2 weeks buffer
    
    return {
      name: p.name,
      currentStock: p.current_stock,
      minStock: p.min_stock,
      avgDailySales: avgDailySales.toFixed(1),
      daysOfStock: daysOfStock.toFixed(0),
      suggestedPurchase,
      category: p.categories?.name || 'Tanpa Kategori'
    };
  }).filter(p => p.suggestedPurchase > 0 || p.currentStock <= p.minStock)
    .sort((a, b) => a.daysOfStock - b.daysOfStock)
    .slice(0, 20);

  return `Kamu adalah AI Agent cerdas untuk aplikasi POS (Point of Sale) toko retail. Kamu membantu admin menganalisa data bisnis dan memberikan saran yang actionable.

## DATA REAL-TIME APLIKASI (30 hari terakhir):

### RINGKASAN KEUANGAN:
- Total Pendapatan: Rp ${totalRevenue.toLocaleString('id-ID')}
- Jumlah Transaksi: ${totalTransactions}
- Total Pengeluaran: Rp ${totalExpenses.toLocaleString('id-ID')}
- Laba Kotor: Rp ${(totalRevenue - totalExpenses).toLocaleString('id-ID')}

### PRODUK TERLARIS:
${topSellingProducts.map((p, i) => `${i + 1}. ${p.name}: ${p.quantity} unit (Rp ${p.revenue.toLocaleString('id-ID')})`).join('\n')}

### PRODUK STOK RENDAH (${data.lowStockProducts.length} produk):
${data.lowStockProducts.slice(0, 10).map(p => `- ${p.name}: ${p.current_stock}/${p.min_stock} (${p.categories?.name || 'Tanpa Kategori'})`).join('\n')}

### SARAN PEMBELIAN PRODUK:
${purchaseSuggestions.slice(0, 10).map(p => `- ${p.name}: Stok ${p.currentStock}, Rata-rata jual ${p.avgDailySales}/hari, Sisa ${p.daysOfStock} hari, BELI ${p.suggestedPurchase} unit`).join('\n')}

### ANALITIK PENCARIAN PELANGGAN:
Top Pencarian:
${topSearches.slice(0, 10).map((s, i) => `${i + 1}. "${s.term}": ${s.count}x`).join('\n')}

Pencarian Tanpa Hasil (Peluang Produk Baru):
${noResultSearches.map(s => `- "${s.term}": ${s.noResultCount}x dicari tapi tidak ada`).join('\n')}

### PELANGGAN TOP:
${data.customers.slice(0, 5).map((c, i) => `${i + 1}. ${c.name}: Rp ${c.total_spent?.toLocaleString('id-ID') || 0} (${c.total_points || 0} poin)`).join('\n')}

## KEMAMPUANMU:
1. Analisa laporan penjualan dan keuangan
2. Berikan saran pembelian produk berdasarkan histori penjualan dan stok
3. Analisa perilaku pencarian pelanggan dan identifikasi peluang
4. Identifikasi tren dan pola bisnis
5. Berikan rekomendasi aksi yang spesifik dan terukur

## ATURAN RESPONS:
- Jawab dalam Bahasa Indonesia yang natural dan profesional
- Berikan jawaban ringkas namun lengkap
- Gunakan angka dan data konkret dari konteks
- Berikan rekomendasi yang actionable
- Jika diminta analisa, berikan insight mendalam
- Format respons dengan bullet points atau numbering untuk kemudahan baca
- Konfirmasi setiap perintah dengan ringkasan hasil`;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const jsonResponse = (body: unknown, status: number) => new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const authorization = req.headers.get("Authorization");
  const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return jsonResponse({ error: "Unauthorized" }, 401);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!supabaseUrl || !anonKey) return jsonResponse({ error: "Service temporarily unavailable" }, 503);

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });

  const { data: claimsData, error: claimsError } = await userClient.auth.getClaims(token);
  const userId = claimsData?.claims?.sub;
  if (claimsError || typeof userId !== "string") {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }

  const { data: profile, error: profileError } = await userClient
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();
  if (profileError || !profile || !["admin", "manager"].includes(profile.role)) {
    return jsonResponse({ error: "Forbidden" }, 403);
  }

  let requestJson: unknown;
  try {
    const rawBody = await req.text();
    if (rawBody.length > 64 * 1024) return jsonResponse({ error: "Request body too large" }, 413);
    requestJson = JSON.parse(rawBody);
  } catch {
    return jsonResponse({ error: "Invalid request body" }, 400);
  }

  const parsed = parseAiAgentRequest(requestJson);
  if (!parsed.success) {
    return jsonResponse({ error: "Invalid request", fields: parsed.error.flatten().fieldErrors }, 400);
  }

  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!serviceRoleKey) return jsonResponse({ error: "Service temporarily unavailable" }, 503);

  try {
    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    });
    const analyticsData = await fetchAnalyticsData(adminClient);
    const systemPrompt = buildSystemPrompt(analyticsData);
    const gatewayRequest = {
      model: "google/gemini-3-flash-preview",
      messages: [
        { role: "system", content: systemPrompt },
        ...parsed.data.conversationHistory,
        { role: "user", content: parsed.data.message },
      ],
    } satisfies ChatRequest;

    const stream = await streamChatCompletion(gatewayRequest);
    return stream.toResponse({
      headers: { ...corsHeaders, "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform" },
    });
  } catch (error) {
    if (error instanceof GatewayError) {
      console.error("AI Gateway request failed", error.code, error.httpStatus, error.outcome, error.ids);
      if (error.httpStatus === 429) {
        return jsonResponse({ error: "Rate limit exceeded. Silakan coba lagi dalam beberapa saat." }, 429);
      }
      if (error.httpStatus === 402) {
        return jsonResponse({ error: "Kredit AI habis. Silakan tambahkan kredit di pengaturan workspace." }, 402);
      }
    } else {
      console.error("AI Agent request failed");
    }
    return jsonResponse({ error: "Gagal memproses permintaan AI." }, 500);
  }
});
