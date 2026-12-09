import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { staffSupabase } from "../authorization";

export default defineTool({
  name: "list_low_stock_products",
  title: "List low-stock products",
  description:
    "List products whose current_stock is at or below a threshold. Useful for restock planning.",
  inputSchema: {
    threshold: z.number().int().min(0).max(1000).optional().describe("Stock threshold (default 5)."),
    limit: z.number().int().min(1).max(100).optional().describe("Max results (default 25)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ threshold, limit }, ctx) => {
    const supabase = await staffSupabase(ctx);
    if (!supabase) {
      return { content: [{ type: "text", text: "A staff account is required." }], isError: true };
    }

    const { data, error } = await supabase
      .from("products")
      .select("id, name, current_stock, selling_price, barcode, categories(name)")
      .lte("current_stock", threshold ?? 5)
      .order("current_stock", { ascending: true })
      .limit(limit ?? 25);
    if (error) {
      return { content: [{ type: "text", text: "Low-stock data is temporarily unavailable." }], isError: true };
    }
    return {
      content: [{ type: "text", text: JSON.stringify(data ?? []) }],
      structuredContent: { products: data ?? [] },
    };
  },
});