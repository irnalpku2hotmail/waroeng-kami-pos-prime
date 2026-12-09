import { auth, defineMcp } from "@lovable.dev/mcp-js";
import searchProducts from "./tools/search-products";
import getProduct from "./tools/get-product";
import listLowStock from "./tools/list-low-stock";
import salesSummary from "./tools/sales-summary";

export default defineMcp({
  name: "tinggalklik",
  title: "TinggalKlik",
  version: "0.1.0",
  instructions:
    "Read-only tools for TinggalKlik: search active products and retrieve product details. Staff accounts can also view low-stock products and sales summaries.",
  auth: auth.oauth.issuer({
    issuer: `https://${import.meta.env["VITE_SUPABASE_PROJECT_ID"] ?? "project-ref-unset"}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [searchProducts, getProduct, listLowStock, salesSummary],
});