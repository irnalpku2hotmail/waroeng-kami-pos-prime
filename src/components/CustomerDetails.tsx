
import React, { useState } from 'react';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CalendarDays, CreditCard, Gift, History, Printer, QrCode, ShoppingBag } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import PaginationComponent from '@/components/PaginationComponent';
import { escapeHtml } from '@/lib/htmlEscaping';
import {
  customerSummaryKey,
  fetchCustomerSummary,
  customerTransactionsKey,
  fetchCustomerTransactions,
  customerTransactionYearsKey,
  fetchCustomerTransactionYears,
  transactionItemsKey,
  fetchTransactionItems,
} from '@/lib/adminQueries';

const TX_PAGE_SIZE = 10;
const HISTORY_PAGE_SIZE = 10;

interface CustomerDetailsProps {
  customer: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const CustomerDetails = ({ customer, open, onOpenChange }: CustomerDetailsProps) => {
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [txPage, setTxPage] = useState(1);
  const [expandedTx, setExpandedTx] = useState<string | null>(null);
  const [pointPage, setPointPage] = useState(1);
  const [exchangePage, setExchangePage] = useState(1);

  // Fetch store settings
  const { data: storeSettings } = useQuery({
    queryKey: ['store-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('settings')
        .select('value')
        .eq('key', 'store_info')
        .single();
      if (error) {
        return {
          store_name: 'LAPAU.ID',
          phone: '',
          address: '',
          email: ''
        };
      }
      return data.value as any;
    }
  });

  // Canonical customer statistics (database aggregation, same RPC as the list & /account)
  const { data: summary } = useQuery({
    queryKey: customerSummaryKey(customer?.id),
    queryFn: () => fetchCustomerSummary(customer!.id),
    enabled: !!customer?.id && open,
    staleTime: 60_000,
  });

  // Server-side paginated transaction history (minimal payload, year filtered in the DB)
  const { data: txData } = useQuery({
    queryKey: customerTransactionsKey(customer?.id, txPage, TX_PAGE_SIZE, selectedYear),
    queryFn: () => fetchCustomerTransactions(customer!.id, txPage, TX_PAGE_SIZE, selectedYear),
    enabled: !!customer?.id && open,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });

  const purchaseHistory = txData?.data || [];
  const txCount = txData?.count || 0;
  const txTotalPages = Math.ceil(txCount / TX_PAGE_SIZE);

  // Year options straight from the database (distinct years only)
  const { data: availableYears = [] } = useQuery({
    queryKey: customerTransactionYearsKey(customer?.id),
    queryFn: () => fetchCustomerTransactionYears(customer!.id),
    enabled: !!customer?.id && open,
    staleTime: 5 * 60_000,
  });

  // Items for the expanded transaction only
  const { data: expandedItems = [] } = useQuery({
    queryKey: transactionItemsKey(expandedTx || undefined),
    queryFn: () => fetchTransactionItems(expandedTx!),
    enabled: !!expandedTx,
    staleTime: 60_000,
  });

  // Point history — SERVER-SIDE pagination, minimal columns (no fetch-all, no client slice)
  const { data: pointData } = useQuery({
    queryKey: ['customer-point-history', customer?.id, pointPage, HISTORY_PAGE_SIZE],
    queryFn: async () => {
      const from = (pointPage - 1) * HISTORY_PAGE_SIZE;
      const { data, error, count } = await supabase
        .from('point_transactions')
        .select('id, points_change, description, created_at', { count: 'exact' })
        .eq('customer_id', customer!.id)
        .order('created_at', { ascending: false })
        .range(from, from + HISTORY_PAGE_SIZE - 1);
      if (error) throw error;
      return { rows: data || [], count: count || 0 };
    },
    enabled: !!customer?.id && open,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
  const pointHistory = pointData?.rows || [];
  const pointCount = pointData?.count || 0;
  const pointTotalPages = Math.ceil(pointCount / HISTORY_PAGE_SIZE);

  // Redemption history — SERVER-SIDE pagination, minimal columns
  const { data: exchangeData } = useQuery({
    queryKey: ['customer-point-exchanges', customer?.id, exchangePage, HISTORY_PAGE_SIZE],
    queryFn: async () => {
      const from = (exchangePage - 1) * HISTORY_PAGE_SIZE;
      const { data, error, count } = await supabase
        .from('point_exchanges')
        .select('id, quantity, points_used, status, created_at, rewards(name, description)', { count: 'exact' })
        .eq('customer_id', customer!.id)
        .order('created_at', { ascending: false })
        .range(from, from + HISTORY_PAGE_SIZE - 1);
      if (error) throw error;
      return { rows: data || [], count: count || 0 };
    },
    enabled: !!customer?.id && open,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
  const pointExchanges = exchangeData?.rows || [];
  const exchangeCount = exchangeData?.count || 0;
  const exchangeTotalPages = Math.ceil(exchangeCount / HISTORY_PAGE_SIZE);



  const generateQRCode = async () => {
    if (!customer) return;
    
    try {
      // QR code will now use customer ID directly, no need to update DB
      toast({ title: 'Berhasil', description: 'QR Code berhasil dibuat' });
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  const printMemberCard = () => {
    if (!customer) return;
    
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const storeName = storeSettings?.store_name || 'LAPAU.ID';
    const storePhone = storeSettings?.phone || '';
    const storeAddress = storeSettings?.address || '';
    const safeCustomerName = escapeHtml(customer.name);
    const safeCustomerId = escapeHtml(customer.id);
    const safeStoreName = escapeHtml(storeName);
    const safeStorePhone = escapeHtml(storePhone);
    const safeStoreAddress = escapeHtml(storeAddress);

    const memberCardHTML = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Member Card - ${safeCustomerName}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .card { 
              width: 85mm; 
              height: 54mm; 
              border: 2px solid #000; 
              border-radius: 8px; 
              padding: 10px; 
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              color: white;
              position: relative;
            }
            .card-header { text-align: center; margin-bottom: 8px; }
            .store-name { font-size: 16px; font-weight: bold; }
            .store-info { font-size: 9px; opacity: 0.9; }
            .member-info { margin: 6px 0; }
            .member-name { font-size: 14px; font-weight: bold; }
            .member-code { font-size: 12px; }
            .qr-code { text-align: center; margin-top: 8px; }
            .qr-code img { width: 50px; height: 50px; }
          </style>
        </head>
        <body>
          <div class="card">
            <div class="card-header">
              <div class="store-name">${safeStoreName}</div>
              <div style="font-size: 12px;">MEMBER CARD</div>
              ${storePhone ? `<div class="store-info">${safeStorePhone}</div>` : ''}
              ${storeAddress ? `<div class="store-info">${safeStoreAddress}</div>` : ''}
            </div>
            <div class="member-info">
              <div class="member-name">${safeCustomerName}</div>
              <div class="member-code">ID: ${safeCustomerId}</div>
              <div style="font-size: 10px;">Bergabung: ${new Date(customer.created_at).toLocaleDateString('id-ID')}</div>
            </div>
            <div class="qr-code">
              <img src="https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(customer.id)}" alt="QR Code" />
            </div>
          </div>
        </body>
      </html>
    `;

    printWindow.document.write(memberCardHTML);
    printWindow.document.close();
    printWindow.print();
  };

  if (!customer) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Detail Customer: {customer.name}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Customer Summary (canonical statistics from database RPC) */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <Gift className="h-4 w-4 text-blue-600" />
                  <div>
                    <p className="text-sm text-gray-600">Total Points</p>
                    <p className="text-2xl font-bold text-blue-600">
                      {(summary?.total_points ?? customer.total_points ?? 0).toLocaleString('id-ID')}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <CalendarDays className="h-4 w-4 text-green-600" />
                  <div>
                    <p className="text-sm text-gray-600">Total Belanja</p>
                    <p className="text-2xl font-bold text-green-600">
                      Rp {(summary?.total_spent ?? 0).toLocaleString('id-ID')}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="h-4 w-4 text-orange-600" />
                  <div>
                    <p className="text-sm text-gray-600">Total Pesanan</p>
                    <p className="text-2xl font-bold text-orange-600">{summary?.total_orders ?? 0}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <History className="h-4 w-4 text-purple-600" />
                  <div>
                    <p className="text-sm text-gray-600">Total Transaksi</p>
                    <p className="text-2xl font-bold text-purple-600">{summary?.total_transactions ?? 0}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>


          {/* Member Card Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <CreditCard className="h-5 w-5" />
                  Kartu Member
                </span>
                <div className="flex gap-2">
                  <Button size="sm" onClick={printMemberCard}>
                    <Printer className="h-4 w-4 mr-2" />
                    Print Kartu
                  </Button>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-center">
                <div className="w-96 h-60 bg-gradient-to-br from-blue-600 to-purple-700 rounded-lg p-6 text-white relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
                  <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/10 rounded-full -ml-12 -mb-12"></div>
                  
                  <div className="relative z-10">
                    <div className="text-center mb-4">
                      <h3 className="text-xl font-bold">{storeSettings?.store_name || 'LAPAU.ID'}</h3>
                      <p className="text-sm opacity-90">KARTU MEMBER</p>
                      {storeSettings?.phone && (
                        <p className="text-xs opacity-75">{storeSettings.phone}</p>
                      )}
                    </div>
                    
                    <div className="space-y-2 mb-4">
                      <p className="text-lg font-semibold">{customer.name}</p>
                      <p className="text-sm opacity-90">ID: {customer.id}</p>
                      <p className="text-xs opacity-75">
                        Bergabung: {new Date(customer.created_at).toLocaleDateString('id-ID')}
                      </p>
                    </div>
                    
                    <div className="absolute bottom-4 right-4">
                      <img 
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(customer.id)}`}
                        alt="QR Code" 
                        className="w-16 h-16 bg-white p-1 rounded"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* History Tabs */}
          <Tabs defaultValue="purchases" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="transactions">Riwayat Transaksi</TabsTrigger>
              <TabsTrigger value="points">Riwayat Point</TabsTrigger>
              <TabsTrigger value="redemptions">Riwayat Redeem</TabsTrigger>
            </TabsList>
            
            <TabsContent value="transactions" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span>Riwayat Pembelian</span>
                    <div className="flex gap-2">
                      <Select
                        value={selectedYear}
                        onValueChange={(v) => { setSelectedYear(v); setTxPage(1); setExpandedTx(null); }}
                      >
                        <SelectTrigger className="w-32">
                          <SelectValue placeholder="Pilih Tahun" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">Semua Tahun</SelectItem>
                          {availableYears.map(year => (
                            <SelectItem key={year} value={year}>
                              {year}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {purchaseHistory.length === 0 ? (
                    <p className="text-center text-gray-500 py-8">Belum ada riwayat pembelian</p>
                  ) : (
                    <>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>No. Transaksi</TableHead>
                          <TableHead>Tanggal</TableHead>
                          <TableHead>Total</TableHead>
                          <TableHead>Points</TableHead>
                          <TableHead>Items</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {purchaseHistory.map((transaction: any) => (
                          <React.Fragment key={transaction.id}>
                          <TableRow
                            className="cursor-pointer"
                            onClick={() => setExpandedTx(expandedTx === transaction.id ? null : transaction.id)}
                          >
                            <TableCell className="font-medium">
                              {transaction.transaction_number}
                            </TableCell>
                            <TableCell>
                              {new Date(transaction.created_at).toLocaleDateString('id-ID')}
                            </TableCell>
                            <TableCell>
                              Rp {Number(transaction.total_amount).toLocaleString('id-ID')}
                            </TableCell>
                            <TableCell>
                              <div className="flex gap-2">
                                {transaction.points_earned > 0 && (
                                  <Badge variant="secondary">
                                    +{transaction.points_earned}
                                  </Badge>
                                )}
                                {transaction.points_used > 0 && (
                                  <Badge variant="destructive">
                                    -{transaction.points_used}
                                  </Badge>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="text-sm">{Number(transaction.item_count) || 0} item</div>
                            </TableCell>
                          </TableRow>
                          {expandedTx === transaction.id && (
                            <TableRow>
                              <TableCell colSpan={5} className="bg-gray-50">
                                <div className="text-sm space-y-1">
                                  {expandedItems.length === 0 ? (
                                    <span className="text-gray-500">Memuat detail item...</span>
                                  ) : (
                                    expandedItems.map((item: any) => (
                                      <div key={item.id} className="flex justify-between">
                                        <span>
                                          {(item.products as any)?.name || 'Unknown'} ({item.sold_quantity ?? item.quantity} {item.sale_unit_name || item.sale_unit_abbreviation || ''})
                                        </span>
                                        <span>Rp {Number(item.total_price).toLocaleString('id-ID')}</span>
                                      </div>
                                    ))
                                  )}
                                </div>
                              </TableCell>
                            </TableRow>
                          )}
                          </React.Fragment>
                        ))}
                      </TableBody>
                    </Table>
                    {txTotalPages > 1 && (
                      <div className="pt-4">
                        <PaginationComponent
                          currentPage={txPage}
                          totalPages={txTotalPages}
                          onPageChange={(p) => { setTxPage(p); setExpandedTx(null); }}
                          itemsPerPage={TX_PAGE_SIZE}
                          totalItems={txCount}
                        />
                      </div>
                    )}
                    </>
                  )}
                </CardContent>

              </Card>
            </TabsContent>
            
            <TabsContent value="points" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Riwayat Point</CardTitle>
                </CardHeader>
                <CardContent>
                  {pointHistory.length === 0 ? (
                    <p className="text-center text-gray-500 py-8">Belum ada riwayat point</p>
                  ) : (
                    <>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Tanggal</TableHead>
                          <TableHead>Deskripsi</TableHead>
                          <TableHead>Perubahan Point</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {pointHistory.map((point: any) => (
                          <TableRow key={point.id}>
                            <TableCell>
                              {new Date(point.created_at).toLocaleDateString('id-ID')}
                            </TableCell>
                            <TableCell>{point.description}</TableCell>
                            <TableCell>
                              <Badge 
                                variant={point.points_change > 0 ? "secondary" : "destructive"}
                              >
                                {point.points_change > 0 ? '+' : ''}{point.points_change}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    {pointTotalPages > 1 && (
                      <div className="pt-4">
                        <PaginationComponent
                          currentPage={pointPage}
                          totalPages={pointTotalPages}
                          onPageChange={setPointPage}
                          itemsPerPage={HISTORY_PAGE_SIZE}
                          totalItems={pointCount}
                        />
                      </div>
                    )}
                    </>
                  )}

                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="redemptions" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Riwayat Redeem Point</CardTitle>
                </CardHeader>
                <CardContent>
                  {pointExchanges.length === 0 ? (
                    <p className="text-center text-gray-500 py-8">Belum ada riwayat redeem point</p>
                  ) : (
                    <>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Tanggal</TableHead>
                          <TableHead>Reward</TableHead>
                          <TableHead>Quantity</TableHead>
                          <TableHead>Points Digunakan</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {pointExchanges.map((exchange: any) => (
                          <TableRow key={exchange.id}>
                            <TableCell>
                              {new Date(exchange.created_at).toLocaleDateString('id-ID')}
                            </TableCell>
                            <TableCell>
                              <div>
                                <p className="font-medium">{exchange.rewards?.name}</p>
                                {exchange.rewards?.description && (
                                  <p className="text-sm text-gray-500">{exchange.rewards.description}</p>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>{exchange.quantity}</TableCell>
                            <TableCell>
                              <Badge variant="destructive">
                                -{exchange.points_used}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge 
                                variant={exchange.status === 'completed' ? 'default' : 'secondary'}
                              >
                                {exchange.status === 'completed' ? 'Selesai' : 'Pending'}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    {exchangeTotalPages > 1 && (
                      <div className="pt-4">
                        <PaginationComponent
                          currentPage={exchangePage}
                          totalPages={exchangeTotalPages}
                          onPageChange={setExchangePage}
                          itemsPerPage={HISTORY_PAGE_SIZE}
                          totalItems={exchangeCount}
                        />
                      </div>
                    )}
                    </>
                  )}

                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CustomerDetails;
