import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { authenticatedSupabase } from "../supabase";

export default defineTool({
  name: "get_product",
  title: "Get product details",
  description: "Fetch customer-safe details for an active product by id or barcode.",
  inputSchema: {
    id: z.string().uuid().optional().describe("Product UUID."),
    barcode: z.string().trim().min(1).max(100).optional().describe("Product barcode."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ id, barcode }, ctx) => {
    if (!id && !barcode) {
      return { content: [{ type: "text", text: "Provide id or barcode." }], isError: true };
    }

    const supabase = authenticatedSupabase(ctx);
    if (!supabase) {
      return { content: [{ type: "text", text: "Authentication is required." }], isError: true };
    }

    let q = supabase
      .from("products")
      .select("id, name, barcode, description, selling_price, current_stock, min_quantity, image_url, categories(name), product_brands(name)")
      .eq("is_active", true)
      .limit(1);
    q = id ? q.eq("id", id) : q.eq("barcode", barcode ?? "");
    const { data, error } = await q.maybeSingle();
    if (error) {
      return { content: [{ type: "text", text: "Product details are temporarily unavailable." }], isError: true };
    }
    if (!data) {
      return { content: [{ type: "text", text: "Product not found." }], isError: true };
    }
    return {
      content: [{ type: "text", text: JSON.stringify(data) }],
      structuredContent: { product: data },
    };
  },
});