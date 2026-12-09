import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { authenticatedSupabase } from "../supabase";

export default defineTool({
  name: "search_products",
  title: "Search products",
  description: "Search the active TinggalKlik catalog by product name or barcode.",
  inputSchema: {
    query: z.string().trim().min(1).max(100).describe("Product name or barcode."),
    limit: z.number().int().min(1).max(50).optional().describe("Max results to return (default 10)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ query, limit }, ctx) => {
    const supabase = authenticatedSupabase(ctx);
    if (!supabase) {
      return { content: [{ type: "text", text: "Authentication is required." }], isError: true };
    }

    const max = limit ?? 10;
    const pattern = `%${query}%`;
    const [byName, byBarcode] = await Promise.all([
      supabase
        .from("products")
        .select("id, name, selling_price, current_stock, barcode, categories(name)")
        .eq("is_active", true)
        .ilike("name", pattern)
        .limit(max),
      supabase
        .from("products")
        .select("id, name, selling_price, current_stock, barcode, categories(name)")
        .eq("is_active", true)
        .ilike("barcode", pattern)
        .limit(max),
    ]);

    if (byName.error || byBarcode.error) {
      return { content: [{ type: "text", text: "Product search is temporarily unavailable." }], isError: true };
    }

    const uniqueProducts = Array.from(
      new Map([...(byName.data ?? []), ...(byBarcode.data ?? [])].map((product) => [product.id, product])).values(),
    ).slice(0, max);

    return {
      content: [{ type: "text", text: JSON.stringify(uniqueProducts) }],
      structuredContent: { products: uniqueProducts },
    };
  },
});