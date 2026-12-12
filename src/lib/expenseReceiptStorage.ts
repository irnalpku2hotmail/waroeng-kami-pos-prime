import { supabase } from '@/integrations/supabase/client';
import { EXPENSE_RECEIPTS_BUCKET, getExpenseReceiptPath } from './expenseReceiptPaths';

export { EXPENSE_RECEIPTS_BUCKET, getExpenseReceiptPath } from './expenseReceiptPaths';

export async function createExpenseReceiptSignedUrl(reference: string): Promise<string> {
  const path = getExpenseReceiptPath(reference, import.meta.env.VITE_SUPABASE_URL);
  if (!path) throw new Error('Referensi bukti pengeluaran tidak valid.');

  const { data, error } = await supabase.storage
    .from(EXPENSE_RECEIPTS_BUCKET)
    .createSignedUrl(path, 10 * 60);

  if (error || !data?.signedUrl) throw new Error('Bukti pengeluaran tidak dapat dibuka.');
  return data.signedUrl;
}

export async function deleteExpenseReceiptFile(reference: string): Promise<boolean> {
  const path = getExpenseReceiptPath(reference, import.meta.env.VITE_SUPABASE_URL);
  if (!path) return false;

  const { error } = await supabase.storage.from(EXPENSE_RECEIPTS_BUCKET).remove([path]);
  return !error;
}