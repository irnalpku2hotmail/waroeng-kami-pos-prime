import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Download, FileText, X } from 'lucide-react';
import { createExpenseReceiptSignedUrl } from '@/lib/expenseReceiptStorage';
import { getExpenseReceiptPath } from '@/lib/expenseReceiptPaths';

interface ExpenseReceiptViewerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  receipt_url: string | null;
  title: string;
}

const ExpenseReceiptViewer = ({ open, onOpenChange, receipt_url, title }: ExpenseReceiptViewerProps) => {
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let active = true;
    setSignedUrl(null);
    setLoadError(false);
    if (!open || !receipt_url) {
      return;
    }
    createExpenseReceiptSignedUrl(receipt_url)
      .then((url) => { if (active) setSignedUrl(url); })
      .catch(() => { if (active) setLoadError(true); });
    return () => {
      active = false;
    };
  }, [open, receipt_url]);

  if (!receipt_url) return null;

  const receiptPath = getExpenseReceiptPath(receipt_url, import.meta.env.VITE_SUPABASE_URL) || '';
  const isPDF = receiptPath.toLowerCase().endsWith('.pdf');

  const handleDownload = () => {
    if (signedUrl) window.open(signedUrl, '_blank', 'noopener,noreferrer');
  };


  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>Bukti Pengeluaran - {title}</span>
            <Button variant="outline" size="sm" onClick={handleDownload}>
              <Download className="h-4 w-4 mr-2" />
              Download
            </Button>
          </DialogTitle>
        </DialogHeader>
        
        <div className="relative overflow-auto max-h-[70vh]">
          {isPDF ? (
            <div className="flex flex-col items-center justify-center p-8 bg-muted rounded-lg">
              <FileText className="h-16 w-16 text-muted-foreground mb-4" />
              <p className="text-lg font-medium mb-2">File PDF</p>
              <p className="text-sm text-muted-foreground mb-4">Klik tombol download untuk melihat file</p>
              <Button onClick={handleDownload}>
                <Download className="h-4 w-4 mr-2" />
                Download PDF
              </Button>
            </div>
          ) : signedUrl ? (
            <img 
              src={signedUrl} 
              alt={title}
              className="w-full h-auto rounded-lg"
            />
          ) : loadError ? (
            <p className="text-center text-sm text-destructive py-8">Bukti tidak dapat dibuka. Periksa akses atau unggah ulang.</p>
          ) : (
            <p className="text-center text-sm text-muted-foreground py-8">Memuat bukti...</p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ExpenseReceiptViewer;
