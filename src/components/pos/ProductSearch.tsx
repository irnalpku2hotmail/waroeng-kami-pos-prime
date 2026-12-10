import React from 'react';
import { Input } from '@/components/ui/input';
import VoiceSearch from '@/components/VoiceSearch';
import { Check, Search } from 'lucide-react';
import { Switch } from '@/components/ui/switch';

interface ProductSearchProps {
  searchTerm: string;
  setSearchTerm: (value: string) => void;
  handleVoiceSearch: (text: string) => void;
  searchInputRef?: React.RefObject<HTMLInputElement>;
  voiceSearchRef?: React.RefObject<HTMLButtonElement>;
  hardwareMultiScan: boolean;
  hardwareScanCount: number;
  onHardwareMultiScanChange: (enabled: boolean) => void;
  lastScannedProduct: string | null;
}

const ProductSearch: React.FC<ProductSearchProps> = ({ 
  searchTerm, 
  setSearchTerm, 
  handleVoiceSearch,
  searchInputRef,
  voiceSearchRef,
  hardwareMultiScan,
  hardwareScanCount,
  onHardwareMultiScanChange,
  lastScannedProduct,
}) => {
  const showLastScan = !!lastScannedProduct && !searchTerm.trim();

  return (
    <div className="relative flex min-w-0 flex-1 flex-col gap-1">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          ref={searchInputRef}
          placeholder="Cari produk atau scan barcode..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10 pr-36"
        />
        <div className="absolute right-1 top-1 flex h-8 items-center gap-1">
          <label className="flex cursor-pointer select-none items-center gap-1 rounded-md px-1 text-[11px] text-muted-foreground hover:text-foreground">
            <span>Multi</span>
            {hardwareMultiScan && (
              <span className="rounded bg-primary/10 px-1 font-semibold tabular-nums text-primary" aria-label={`${hardwareScanCount} scan berhasil`}>
                {hardwareScanCount}
              </span>
            )}
            <Switch
              aria-label="Hardware Multi Scan"
              checked={hardwareMultiScan}
              onCheckedChange={onHardwareMultiScanChange}
              className="scale-90"
            />
          </label>
          <VoiceSearch onVoiceResult={handleVoiceSearch} buttonRef={voiceSearchRef} />
        </div>
      </div>
      {showLastScan && (
        <div role="status" aria-live="polite" className="flex min-w-0 items-center gap-1.5 px-1 text-[11px] text-primary">
          <Check className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate font-medium">Terakhir: {lastScannedProduct}</span>
          <span className="shrink-0 text-muted-foreground">· +1 ke keranjang</span>
        </div>
      )}
    </div>
  );
};

export default ProductSearch;
