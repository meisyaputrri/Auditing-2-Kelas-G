export type DepartmentId =
  | 'penjualan'
  | 'kredit'
  | 'gudang'
  | 'penagihan'
  | 'akuntansi';

export type AnomalyId =
  | 'anomali-1'
  | 'anomali-2'
  | 'anomali-3'
  | 'anomali-4'
  | 'anomali-5';

export type FlowMode = 'normal' | 'vouching' | 'tracing';

export type CameraPresetId = 'isometric' | 'top' | 'warehouse' | 'office';

export interface DepartmentSpec {
  id: DepartmentId;
  order: number;
  name: string;
  shortName: string;
  roleTitle: string;
  description: string;
  documents: string[];
  controlsNote: string;
  accentColor: string;
  position: [number, number, number];
  cameraTarget: [number, number, number];
  cameraOffset: [number, number, number];
  zoom: number;
}

export interface AjeLine {
  side: 'Dr' | 'Cr';
  accountCode: string;
  accountName: string;
  amount: number;
}

export interface AnomalySpec {
  id: AnomalyId;
  code: string;
  voucherNo: string;
  customer: string;
  assertion: string;
  procedureType: 'STOT' | 'TOC';
  procedureLabel: string;
  varianceAmount: number;
  reconciliationDelta: number; // negative reduces recorded sales, positive increases, 0 = TOC only
  departmentId: DepartmentId;
  summary: string;
  detailNarrative: string;
  auditProcedure: string;
  ajeTitle: string;
  ajeLines: AjeLine[];
  ajeNote: string;
  requiresAdjustment: boolean;
  markerPosition: [number, number, number];
  cameraTarget: [number, number, number];
  cameraOffset: [number, number, number];
  zoom: number;
  severityColor: string;
}

export const AUDIT_CLIENT_PROFILE = {
  title: 'Laporan Audit Siklus Penjualan dan Penagihan (Chapter 14)',
  clientName: 'PT Nusantara Distribusi Mandiri',
  auditPeriod: '31 Desember 2023',
  fiscalYear: 'Tahun Buku 2023',
  auditFirm: 'KAP Prof. Dr. Zulkarnain & Rekan',
  standards: 'SA / SPAP & Arens et al. (18th Edition)',
  businessNature:
    'Distributor perdagangan besar barang konsumsi (consumer goods) untuk pelanggan ritel & grosir di seluruh Indonesia.',
  creditTerms: '2/10, n/30',
  accountsIntegrated: [
    '4101 — Jurnal Penjualan Kredit',
    '1102 — Buku Besar Piutang Usaha (AR Sub Ledger)',
    'Inventory Ledger — Persediaan Barang Jadi',
  ],
  internalControlFinding:
    'Evaluasi awal menunjukkan kelemahan signifikan (significant deficiency) pada pemisahan fungsi (segregation of duties) dan efektivitas pengendalian aplikasi (application controls).',
  recordedCreditSales: 625_000_000,
  targetAuditedCreditSales: 435_000_000,
};

export const DEPARTMENTS: DepartmentSpec[] = [
  {
    id: 'penjualan',
    order: 1,
    name: 'Departemen Penjualan',
    shortName: '1. Penjualan',
    roleTitle: 'Penerimaan Sales Order & Input ERP',
    description:
      'Menerima pesanan pembelian dari pelanggan ritel/grosir, menerbitkan Sales Order (SO), dan menginput data pesanan ke sistem ERP.',
    documents: ['Customer Purchase Order', 'Sales Order (SO)', 'ERP Order Log'],
    controlsNote:
      'Harus membatasi akses persetujuan kredit dan perubahan daftar harga (Master Price List).',
    accentColor: '#2563eb',
    position: [-6.8, 0, -4.2],
    cameraTarget: [-6.8, 1.0, -4.2],
    cameraOffset: [15, 13, 15],
    zoom: 1.55,
  },
  {
    id: 'kredit',
    order: 2,
    name: 'Departemen Kredit',
    shortName: '2. Kredit',
    roleTitle: 'Pemeriksaan Plafon & Otorisasi Kredit',
    description:
      'Melakukan pemeriksaan batas plafon kredit pelanggan (Credit Limit Check) serta saldo piutang berjalan sebelum menerbitkan Otorisasi Kredit.',
    documents: ['Credit Limit Report', 'Otorisasi Kredit', 'Aging Schedule AR'],
    controlsNote:
      'Terdeteksi kelemahan TOC: pesanan PT Cahaya Utama senilai Rp300 juta lolos melebihi plafon Rp150 juta.',
    accentColor: '#d97706',
    position: [0.0, 0, -4.2],
    cameraTarget: [0.0, 1.0, -4.2],
    cameraOffset: [15, 13, 15],
    zoom: 1.55,
  },
  {
    id: 'gudang',
    order: 3,
    name: 'Departemen Gudang & Pengiriman',
    shortName: '3. Gudang',
    roleTitle: 'Pengeluaran Barang & Penerbitan BL',
    description:
      'Mengeluarkan persediaan barang konsumsi (PROD-A) berdasarkan Shipping Order yang sah dan menerbitkan Bill of Lading (BL) / Surat Jalan di dermaga muat.',
    documents: ['Shipping Order', 'Bill of Lading (BL) / Surat Jalan', 'Shipping Log'],
    controlsNote:
      'Kunci pembuktian Asersi Occurrence & Completeness (BL-803 belum ditagih; SJ-1006 baru dikirim 4 Jan 2024).',
    accentColor: '#059669',
    position: [6.8, 0, -1.0],
    cameraTarget: [6.8, 1.2, 0.2],
    cameraOffset: [16, 13.5, 16],
    zoom: 1.4,
  },
  {
    id: 'penagihan',
    order: 4,
    name: 'Departemen Penagihan (Billing)',
    shortName: '4. Penagihan',
    roleTitle: 'Persandingan 3 Arah & Pencetakan Faktur',
    description:
      'Melaksanakan 3-Way Match antara Sales Order (SO), Bill of Lading (BL), dan Approved Price List sebelum mencetak Faktur Penjualan (Sales Invoice).',
    documents: ['Faktur Penjualan (Sales Invoice)', 'Approved Price List', '3-Way Match Checklist'],
    controlsNote:
      'Kelemahan pengendalian aplikasi menyebabkan SJ-1003 terbit tanpa BL dan SJ-1004 ditagih Rp85.000/unit (seharusnya Rp75.000).',
    accentColor: '#7c3aed',
    position: [0.2, 0, 3.8],
    cameraTarget: [0.2, 1.0, 3.8],
    cameraOffset: [15, 13, 15],
    zoom: 1.55,
  },
  {
    id: 'akuntansi',
    order: 5,
    name: 'Departemen Akuntansi',
    shortName: '5. Akuntansi',
    roleTitle: 'Pencatatan Jurnal 4101 & Buku Besar 1102',
    description:
      'Mencatat faktur ke Jurnal Penjualan Kredit (Akun 4101) serta memutakhirkan Buku Besar Piutang Usaha (Akun 1102) dan AR Sub Ledger pelanggan.',
    documents: ['Jurnal Penjualan Kredit (4101)', 'Buku Besar Piutang Usaha (1102)', 'AR Sub Ledger'],
    controlsNote:
      'Titik awal pengujian Vouching (ke belakang ke BL) dan titik akhir pengujian Tracing (ke depan dari BL).',
    accentColor: '#0f766e',
    position: [-6.8, 0, 3.8],
    cameraTarget: [-6.8, 1.0, 3.8],
    cameraOffset: [15, 13, 15],
    zoom: 1.55,
  },
];

export const ANOMALIES: AnomalySpec[] = [
  {
    id: 'anomali-1',
    code: 'ANOMALI 1',
    voucherNo: 'SJ-1003',
    customer: 'PT Delta Niaga',
    assertion: 'Occurrence',
    procedureType: 'STOT',
    procedureLabel: 'Vouching (Jurnal → BL)',
    varianceAmount: 150_000_000,
    reconciliationDelta: -150_000_000,
    departmentId: 'akuntansi',
    summary: 'Penjualan fiktif (Sham Sale) tanpa Bill of Lading (BL).',
    detailNarrative:
      'Faktur SJ-1003 senilai Rp150.000.000 dicatat ke Jurnal Penjualan Kredit untuk PT Delta Niaga, namun tidak ditemukan bukti pengiriman barang maupun Bill of Lading (BL) di Departemen Gudang.',
    auditProcedure:
      'Pengujian Substantif Transaksi (STOT): Vouching (backward testing) dari Jurnal Penjualan (4101) menuju dokumen sumber Bill of Lading / Surat Jalan.',
    ajeTitle: 'Koreksi Anomali 1 (SJ-1003 — Sham Sale)',
    ajeLines: [
      { side: 'Dr', accountCode: '4101', accountName: 'Penjualan Kredit', amount: 150_000_000 },
      { side: 'Cr', accountCode: '1102', accountName: 'Piutang Usaha (PT Delta Niaga)', amount: 150_000_000 },
    ],
    ajeNote: 'Mengeliminasi pencatatan penjualan fiktif tanpa bukti pengiriman barang.',
    requiresAdjustment: true,
    markerPosition: [-6.6, 3.6, 4.1],
    cameraTarget: [-6.8, 1.3, 3.8],
    cameraOffset: [13, 11.5, 13],
    zoom: 1.7,
    severityColor: '#dc2626',
  },
  {
    id: 'anomali-2',
    code: 'ANOMALI 2',
    voucherNo: 'BL-803',
    customer: 'PT Sinar Mulia',
    assertion: 'Completeness',
    procedureType: 'STOT',
    procedureLabel: 'Tracing (BL → Jurnal)',
    varianceAmount: 60_000_000,
    reconciliationDelta: 60_000_000,
    departmentId: 'gudang',
    summary: 'Pengiriman barang 25 Des 2023 belum diterbitkan faktur.',
    detailNarrative:
      'Barang telah diserahkan kepada PT Sinar Mulia pada 25 Desember 2023 disertai BL-803 yang sah senilai Rp60.000.000, tetapi tertinggal tidak dibuatkan faktur maupun dicatat di jurnal.',
    auditProcedure:
      'Pengujian Substantif Transaksi (STOT): Tracing (forward testing) dari dokumen sumber Bill of Lading (BL-803) ke Faktur Penjualan dan Jurnal Penjualan.',
    ajeTitle: 'Koreksi Anomali 2 (BL-803 — Unbilled Shipment)',
    ajeLines: [
      { side: 'Dr', accountCode: '1102', accountName: 'Piutang Usaha (PT Sinar Mulia)', amount: 60_000_000 },
      { side: 'Cr', accountCode: '4101', accountName: 'Penjualan Kredit', amount: 60_000_000 },
    ],
    ajeNote: 'Mencatat pengakuan penjualan dan piutang atas barang yang telah dikirim pada Tahun Buku 2023.',
    requiresAdjustment: true,
    markerPosition: [6.4, 3.9, -2.5],
    cameraTarget: [6.5, 1.5, -2.0],
    cameraOffset: [13, 11.5, 13],
    zoom: 1.7,
    severityColor: '#ea580c',
  },
  {
    id: 'anomali-3',
    code: 'ANOMALI 3',
    voucherNo: 'SJ-1004',
    customer: 'PT Eka Maju',
    assertion: 'Accuracy',
    procedureType: 'STOT',
    procedureLabel: 'Recalculation & Price List',
    varianceAmount: 10_000_000,
    reconciliationDelta: -10_000_000,
    departmentId: 'penagihan',
    summary: 'Overpriced Invoice: Ditagih Rp85.000 vs Price List Rp75.000.',
    detailNarrative:
      'Faktur SJ-1004 untuk 1.000 unit PROD-A kepada PT Eka Maju ditagih menggunakan harga Rp85.000/unit, padahal Approved Price List resmi adalah Rp75.000/unit (selisih Rp10.000/unit).',
    auditProcedure:
      'Pengujian Substantif Transaksi (STOT): Recalculation perkalian kuantitas × harga serta Cross-check terhadap Approved Price List.',
    ajeTitle: 'Koreksi Anomali 3 (SJ-1004 — Overpriced Invoice)',
    ajeLines: [
      { side: 'Dr', accountCode: '4101', accountName: 'Penjualan Kredit', amount: 10_000_000 },
      { side: 'Cr', accountCode: '1102', accountName: 'Piutang Usaha (PT Eka Maju)', amount: 10_000_000 },
    ],
    ajeNote: 'Koreksi kelebihan harga faktur 1.000 unit PROD-A selisih Rp10.000/unit.',
    requiresAdjustment: true,
    markerPosition: [0.2, 3.5, 4.2],
    cameraTarget: [0.2, 1.3, 3.8],
    cameraOffset: [13, 11.5, 13],
    zoom: 1.7,
    severityColor: '#dc2626',
  },
  {
    id: 'anomali-4',
    code: 'ANOMALI 4',
    voucherNo: 'SJ-1006',
    customer: 'PT Sinar Mulia',
    assertion: 'Cutoff / Timing',
    procedureType: 'STOT',
    procedureLabel: 'Cutoff Test (Shipping Log)',
    varianceAmount: 90_000_000,
    reconciliationDelta: -90_000_000,
    departmentId: 'gudang',
    summary: 'Pengakuan prematur 31 Des 2023, barang dikirim 4 Jan 2024.',
    detailNarrative:
      'Transaksi SJ-1006 senilai Rp90.000.000 diakui sebagai penjualan tahun 2023 pada tanggal 31 Desember 2023, namun bukti Shipping Log menunjukkan truk baru berangkat mengirim barang pada 4 Januari 2024.',
    auditProcedure:
      'Pengujian Substantif Transaksi (STOT): Cutoff Test dengan membandingkan tanggal Shipping Log & BL di sekitar tanggal neraca terhadap Jurnal Penjualan.',
    ajeTitle: 'Koreksi Anomali 4 (SJ-1006 — Cutoff / Timing Error)',
    ajeLines: [
      { side: 'Dr', accountCode: '4101', accountName: 'Penjualan Kredit', amount: 90_000_000 },
      { side: 'Cr', accountCode: '1102', accountName: 'Piutang Usaha (PT Sinar Mulia)', amount: 90_000_000 },
    ],
    ajeNote: 'Mengeliminasi pengakuan penjualan prematur yang barangnya baru dikirim pada Januari 2024.',
    requiresAdjustment: true,
    markerPosition: [7.9, 3.9, 2.7],
    cameraTarget: [7.6, 1.4, 2.4],
    cameraOffset: [13.5, 12, 13.5],
    zoom: 1.65,
    severityColor: '#dc2626',
  },
  {
    id: 'anomali-5',
    code: 'ANOMALI 5',
    voucherNo: 'SJ-1007',
    customer: 'PT Cahaya Utama',
    assertion: 'Authorization',
    procedureType: 'TOC',
    procedureLabel: 'Test of Controls (Otorisasi)',
    varianceAmount: 300_000_000,
    reconciliationDelta: 0,
    departmentId: 'kredit',
    summary: 'Plafon kredit PT Cahaya Utama terlampaui (Plafon Rp150M).',
    detailNarrative:
      'Pesanan SJ-1007 senilai Rp300.000.000 disetujui meskipun plafon kredit PT Cahaya Utama hanya Rp150.000.000, tanpa persetujuan tertulis Manajer Kredit.',
    auditProcedure:
      'Pengujian Pengendalian (TOC): Testing Otorisasi Kredit Manajer Kredit serta pengecekan application control hard-limit di sistem ERP.',
    ajeTitle: 'Catatan Pengendalian Anomali 5 (SJ-1007 — Authorization)',
    ajeLines: [],
    ajeNote:
      'Tidak memerlukan penyesuaian angka piutang karena penjualan dan pengiriman barang sah terjadi, namun direkomendasikan perbaikan pengendalian internal (TOC) dan surat peringatan manajemen atas pelanggaran batasan plafon kredit.',
    requiresAdjustment: false,
    markerPosition: [0.3, 3.5, -4.4],
    cameraTarget: [0.0, 1.3, -4.2],
    cameraOffset: [13, 11.5, 13],
    zoom: 1.7,
    severityColor: '#d97706',
  },
];

export const CAMERA_PRESETS: Record<
  CameraPresetId,
  {
    label: string;
    target: [number, number, number];
    offset: [number, number, number];
    zoom: number;
  }
> = {
  isometric: {
    label: 'Isometrik Penuh',
    target: [0, 0.5, 0.2],
    offset: [24, 20, 24],
    zoom: 1.0,
  },
  top: {
    label: 'Denah Atas',
    target: [0, 0, 0],
    offset: [0.01, 34, 0.01],
    zoom: 1.05,
  },
  warehouse: {
    label: 'Fokus Gudang & Dock',
    target: [6.8, 1.0, 0.6],
    offset: [17, 14, 17],
    zoom: 1.35,
  },
  office: {
    label: 'Fokus Kantor & Jurnal',
    target: [-3.2, 0.8, 0.2],
    offset: [18, 15, 18],
    zoom: 1.25,
  },
};

export const AUDIT_THEORY = {
  vouching: {
    title: 'Vouching (Arah Pengujian Ke Belakang / Backward Testing)',
    flow: 'Jurnal Penjualan (Akuntansi) ➔ Dokumen Sumber (BL / Surat Jalan)',
    assertion: 'OCCURRENCE (Keabsahan / Keterjadian)',
    purpose:
      'Memastikan bahwa transaksi yang dicatat benar-benar terjadi dan memiliki bukti pengiriman barang yang sah (mendeteksi Penjualan Fiktif seperti SJ-1003).',
  },
  tracing: {
    title: 'Tracing (Arah Pengujian Ke Depan / Forward Testing)',
    flow: 'Dokumen Sumber (BL / Surat Jalan) ➔ Jurnal Penjualan (Akuntansi)',
    assertion: 'COMPLETENESS (Kelengkapan)',
    purpose:
      'Memastikan bahwa seluruh barang yang telah diserahkan/dikirim telah dicatat secara lengkap ke dalam jurnal tanpa ada yang terlewat (mendeteksi Unbilled Shipment seperti BL-803).',
  },
};

export function formatRupiah(value: number): string {
  const abs = Math.abs(value);
  const formatted = new Intl.NumberFormat('id-ID').format(abs);
  return value < 0 ? `(Rp${formatted})` : `Rp${formatted}`;
}
