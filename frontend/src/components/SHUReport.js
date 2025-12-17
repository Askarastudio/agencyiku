import React, { useState, useEffect } from 'react';
import { getSHUReport, getSHU } from '../services/shuApi';
import './SHUReport.css';

const SHUReport = ({ shuId, onClose }) => {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (shuId) {
      fetchReport();
    }
  }, [shuId]);

  const fetchReport = async () => {
    try {
      setLoading(true);
      const response = await getSHUReport(shuId);
      setReport(response.data);
    } catch (err) {
      setError(err.error || 'Failed to fetch SHU report');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR'
    }).format(amount);
  };

  const formatPercentage = (value) => {
    return `${(value * 100).toFixed(2)}%`;
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('id-ID', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getStatusBadge = (status) => {
    const statusClasses = {
      calculated: 'status-calculated',
      approved: 'status-approved',
      distributed: 'status-distributed'
    };
    
    return (
      <span className={`status-badge ${statusClasses[status]}`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  const getPeriodString = (shu) => {
    if (shu.period.type === 'yearly') {
      return `Tahun ${shu.period.year}`;
    } else {
      const months = [
        'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
        'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
      ];
      return `${months[shu.period.month - 1]} ${shu.period.year}`;
    }
  };

  const printReport = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="shu-report-loading">
        <div className="loading-spinner"></div>
        <p>Loading SHU report...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="shu-report-error">
        <p>{error}</p>
        <button className="btn btn-secondary" onClick={onClose}>
          Close
        </button>
      </div>
    );
  }

  if (!report) {
    return null;
  }

  const { shu, period, transactions, summary } = report;

  return (
    <div className="shu-report">
      <div className="report-header no-print">
        <h1>SHU Report - {getPeriodString(shu)}</h1>
        <div className="report-actions">
          <button className="btn btn-primary" onClick={printReport}>
            Print Report
          </button>
          <button className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>

      <div className="report-content">
        {/* Report Title for Print */}
        <div className="print-only">
          <div className="report-title">
            <h1>Laporan Sisa Hasil Usaha (SHU)</h1>
            <h2>PT TikTok Agency Management</h2>
            <h3>Periode: {getPeriodString(shu)}</h3>
          </div>
        </div>

        {/* Executive Summary */}
        <section className="report-section">
          <h2>Ringkasan Eksekutif</h2>
          <div className="summary-grid">
            <div className="summary-item">
              <span className="summary-label">Status SHU:</span>
              <span className="summary-value">{getStatusBadge(shu.status)}</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Total Pendapatan:</span>
              <span className="summary-value">{formatCurrency(summary.totalRevenue)}</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Total Pengeluaran:</span>
              <span className="summary-value">{formatCurrency(summary.totalExpense)}</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Laba Bersih:</span>
              <span className="summary-value">{formatCurrency(summary.netProfit)}</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Margin Keuntungan:</span>
              <span className="summary-value">{summary.profitMargin.toFixed(2)}%</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Tingkat Distribusi:</span>
              <span className="summary-value">{formatPercentage(summary.distributionRate)}</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Total Distribusi:</span>
              <span className="summary-value">{formatCurrency(summary.totalDistribution)}</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Talent Penerima:</span>
              <span className="summary-value">{summary.eligibleTalents} orang</span>
            </div>
          </div>
        </section>

        {/* Revenue Breakdown */}
        <section className="report-section">
          <h2>Rincian Pendapatan</h2>
          <div className="breakdown-grid">
            <div className="breakdown-item">
              <h4>Diamond Gifts</h4>
              <p>{formatCurrency(shu.calculationDetails?.revenueBreakdown?.diamondGifts || 0)}</p>
            </div>
            <div className="breakdown-item">
              <h4>Affiliate Sales</h4>
              <p>{formatCurrency(shu.calculationDetails?.revenueBreakdown?.affiliateSales || 0)}</p>
            </div>
            <div className="breakdown-item">
              <h4>Lainnya</h4>
              <p>{formatCurrency(shu.calculationDetails?.revenueBreakdown?.other || 0)}</p>
            </div>
          </div>
          
          {transactions.revenue.length > 0 && (
            <div className="transactions-table">
              <h4>Detail Transaksi Pendapatan</h4>
              <table>
                <thead>
                  <tr>
                    <th>Tanggal</th>
                    <th>Jenis</th>
                    <th>Talent</th>
                    <th>Deskripsi</th>
                    <th>Jumlah</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.revenue.slice(0, 10).map((transaction, index) => (
                    <tr key={index}>
                      <td>{formatDate(transaction.createdAt)}</td>
                      <td>{transaction.type === 'diamond_gift' ? 'Diamond Gift' : 'Affiliate Sale'}</td>
                      <td>{transaction.talentId?.name || '-'}</td>
                      <td>{transaction.description}</td>
                      <td>{formatCurrency(transaction.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {transactions.revenue.length > 10 && (
                <p className="table-note">
                  Menampilkan 10 dari {transactions.revenue.length} transaksi pendapatan
                </p>
              )}
            </div>
          )}
        </section>

        {/* Expense Breakdown */}
        <section className="report-section">
          <h2>Rincian Pengeluaran</h2>
          <div className="breakdown-grid">
            <div className="breakdown-item">
              <h4>Gaji & Payroll</h4>
              <p>{formatCurrency(shu.calculationDetails?.expenseBreakdown?.salaries || 0)}</p>
            </div>
            <div className="breakdown-item">
              <h4>Operasional</h4>
              <p>{formatCurrency(shu.calculationDetails?.expenseBreakdown?.operational || 0)}</p>
            </div>
            <div className="breakdown-item">
              <h4>Lainnya</h4>
              <p>{formatCurrency(shu.calculationDetails?.expenseBreakdown?.other || 0)}</p>
            </div>
          </div>
          
          {transactions.expense.length > 0 && (
            <div className="transactions-table">
              <h4>Detail Transaksi Pengeluaran</h4>
              <table>
                <thead>
                  <tr>
                    <th>Tanggal</th>
                    <th>Jenis</th>
                    <th>Talent</th>
                    <th>Deskripsi</th>
                    <th>Jumlah</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.expense.slice(0, 10).map((transaction, index) => (
                    <tr key={index}>
                      <td>{formatDate(transaction.createdAt)}</td>
                      <td>{transaction.type === 'salary' ? 'Gaji' : 'Pengeluaran'}</td>
                      <td>{transaction.talentId?.name || '-'}</td>
                      <td>{transaction.description}</td>
                      <td>{formatCurrency(transaction.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {transactions.expense.length > 10 && (
                <p className="table-note">
                  Menampilkan 10 dari {transactions.expense.length} transaksi pengeluaran
                </p>
              )}
            </div>
          )}
        </section>

        {/* Distribution Details */}
        <section className="report-section">
          <h2>Detail Distribusi SHU</h2>
          <div className="distribution-summary">
            <p>
              Total SHU yang didistribusikan sebesar <strong>{formatCurrency(summary.totalDistribution)}</strong> 
              kepada <strong>{summary.eligibleTalents}</strong> talent dengan rata-rata 
              <strong>{formatCurrency(summary.averageDistribution)}</strong> per talent.
            </p>
          </div>
          
          <div className="distributions-table">
            <table>
              <thead>
                <tr>
                  <th>No</th>
                  <th>Nama Talent</th>
                  <th>Tipe</th>
                  <th>Skor Performa</th>
                  <th>Persentase</th>
                  <th>Jumlah SHU</th>
                  <th>Bank Account</th>
                </tr>
              </thead>
              <tbody>
                {shu.distributions.map((dist, index) => (
                  <tr key={index}>
                    <td>{index + 1}</td>
                    <td>{dist.talentId?.name || 'Unknown'}</td>
                    <td>{dist.talentId?.type || '-'}</td>
                    <td>{dist.performanceScore.toFixed(2)}</td>
                    <td>{formatPercentage(dist.percentage)}</td>
                    <td>{formatCurrency(dist.amount)}</td>
                    <td>
                      {dist.talentId?.bankAccount?.bankName && dist.talentId?.bankAccount?.accountNumber
                        ? `${dist.talentId.bankAccount.bankName} - ${dist.talentId.bankAccount.accountNumber}`
                        : '-'
                      }
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="total-row">
                  <td colSpan="4"><strong>Total</strong></td>
                  <td><strong>100.00%</strong></td>
                  <td><strong>{formatCurrency(summary.totalDistribution)}</strong></td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        {/* Distribution Transactions */}
        {transactions.distributions.length > 0 && (
          <section className="report-section">
            <h2>Transaksi Distribusi</h2>
            <div className="transactions-table">
              <table>
                <thead>
                  <tr>
                    <th>Tanggal</th>
                    <th>Talent</th>
                    <th>Jumlah</th>
                    <th>Status</th>
                    <th>Referensi</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.distributions.map((transaction, index) => (
                    <tr key={index}>
                      <td>{formatDate(transaction.createdAt)}</td>
                      <td>{transaction.talentId?.name || 'Unknown'}</td>
                      <td>{formatCurrency(transaction.amount)}</td>
                      <td>
                        <span className={`status-badge status-${transaction.status}`}>
                          {transaction.status}
                        </span>
                      </td>
                      <td>{transaction.referenceNumber || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Calculation Methodology */}
        <section className="report-section">
          <h2>Metodologi Perhitungan</h2>
          <div className="methodology">
            <h4>Perhitungan Skor Performa</h4>
            <p>
              Skor performa talent dihitung berdasarkan kombinasi faktor-faktor berikut:
            </p>
            <ul>
              <li><strong>Pendapatan (40%):</strong> Total pendapatan dari diamond gifts dan affiliate sales</li>
              <li><strong>Kehadiran (30%):</strong> Jumlah hari kehadiran dan total jam kerja</li>
              <li><strong>Diamond Gifts (20%):</strong> Jumlah diamond gifts yang diterima</li>
              <li><strong>Affiliate Sales (10%):</strong> Jumlah penjualan affiliate yang berhasil</li>
            </ul>
            
            <h4>Distribusi SHU</h4>
            <p>
              Distribusi SHU dilakukan berdasarkan proporsi skor performa masing-masing talent 
              terhadap total skor performa semua talent yang memenuhi syarat. 
              Tingkat distribusi yang digunakan adalah {formatPercentage(summary.distributionRate)} 
              dari laba bersih periode ini.
            </p>
            
            <div className="calculation-details">
              <h4>Detail Perhitungan</h4>
              <div className="calc-grid">
                <div className="calc-item">
                  <span>Total Skor Performa:</span>
                  <span>{shu.calculationDetails?.totalPerformanceScore?.toFixed(2) || 0}</span>
                </div>
                <div className="calc-item">
                  <span>Rata-rata Skor Performa:</span>
                  <span>{shu.calculationDetails?.averagePerformanceScore?.toFixed(2) || 0}</span>
                </div>
                <div className="calc-item">
                  <span>Metode Perhitungan:</span>
                  <span>{shu.calculationDetails?.calculationMethod || 'performance_weighted'}</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Approval Information */}
        <section className="report-section">
          <h2>Informasi Persetujuan</h2>
          <div className="approval-info">
            <div className="approval-grid">
              <div className="approval-item">
                <span>Dibuat oleh:</span>
                <span>{shu.createdBy?.username || 'Unknown'}</span>
              </div>
              <div className="approval-item">
                <span>Tanggal dibuat:</span>
                <span>{formatDate(shu.createdAt)}</span>
              </div>
              {shu.approvedBy && (
                <>
                  <div className="approval-item">
                    <span>Disetujui oleh:</span>
                    <span>{shu.approvedBy.username}</span>
                  </div>
                  <div className="approval-item">
                    <span>Tanggal disetujui:</span>
                    <span>{formatDate(shu.approvedAt)}</span>
                  </div>
                </>
              )}
              {shu.distributedBy && (
                <>
                  <div className="approval-item">
                    <span>Didistribusikan oleh:</span>
                    <span>{shu.distributedBy.username}</span>
                  </div>
                  <div className="approval-item">
                    <span>Tanggal distribusi:</span>
                    <span>{formatDate(shu.distributedAt)}</span>
                  </div>
                </>
              )}
            </div>
          </div>
        </section>

        {/* Notes */}
        {shu.notes && (
          <section className="report-section">
            <h2>Catatan</h2>
            <div className="notes">
              <p>{shu.notes}</p>
            </div>
          </section>
        )}

        {/* Footer */}
        <div className="report-footer print-only">
          <p>
            Laporan ini digenerate secara otomatis oleh sistem TikTok Agency Management 
            pada tanggal {formatDate(new Date())}
          </p>
        </div>
      </div>
    </div>
  );
};

export default SHUReport;