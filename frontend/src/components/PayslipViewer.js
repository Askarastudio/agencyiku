import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { generatePayslip } from '../services/payrollApi';
import './PayslipViewer.css';

const PayslipViewer = () => {
  const { payrollId } = useParams();
  const [payslip, setPayslip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchPayslip();
  }, [payrollId]);

  const fetchPayslip = async () => {
    try {
      setLoading(true);
      const response = await generatePayslip(payrollId);
      setPayslip(response.data);
      setError('');
    } catch (err) {
      setError(err.error || 'Failed to generate payslip');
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

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('id-ID', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="payslip-viewer">
        <div className="loading">Loading payslip...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="payslip-viewer">
        <div className="error">{error}</div>
      </div>
    );
  }

  if (!payslip) {
    return (
      <div className="payslip-viewer">
        <div className="error">Payslip not found</div>
      </div>
    );
  }

  const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  return (
    <div className="payslip-viewer">
      <div className="payslip-actions no-print">
        <button className="btn btn-primary" onClick={handlePrint}>
          Print Payslip
        </button>
      </div>

      <div className="payslip">
        <div className="payslip-header">
          <div className="company-info">
            <h1>PT TikTok Agency Management</h1>
            <p>Jl. Contoh No. 123, Jakarta 12345</p>
            <p>Telp: (021) 1234-5678 | Email: info@tiktokagency.com</p>
          </div>
          <div className="payslip-title">
            <h2>SLIP GAJI</h2>
            <p>Periode: {months[payslip.period.month - 1]} {payslip.period.year}</p>
          </div>
        </div>

        <div className="employee-info">
          <div className="info-section">
            <h3>Informasi Karyawan</h3>
            <table className="info-table">
              <tbody>
                <tr>
                  <td className="label">Nama:</td>
                  <td className="value">{payslip.talent.name}</td>
                </tr>
                <tr>
                  <td className="label">Tipe:</td>
                  <td className="value">{payslip.talent.type === 'individual' ? 'Individual' : 'Grup'}</td>
                </tr>
                <tr>
                  <td className="label">Email:</td>
                  <td className="value">{payslip.talent.email || '-'}</td>
                </tr>
                <tr>
                  <td className="label">No. Telepon:</td>
                  <td className="value">{payslip.talent.phone || '-'}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="info-section">
            <h3>Informasi Bank</h3>
            <table className="info-table">
              <tbody>
                <tr>
                  <td className="label">Bank:</td>
                  <td className="value">{payslip.talent.bankAccount?.bankName || '-'}</td>
                </tr>
                <tr>
                  <td className="label">No. Rekening:</td>
                  <td className="value">{payslip.talent.bankAccount?.accountNumber || '-'}</td>
                </tr>
                <tr>
                  <td className="label">Atas Nama:</td>
                  <td className="value">{payslip.talent.bankAccount?.accountHolder || '-'}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="salary-breakdown">
          <div className="breakdown-section">
            <h3>Komponen Gaji</h3>
            <table className="breakdown-table">
              <tbody>
                <tr>
                  <td className="component">Gaji Pokok</td>
                  <td className="amount">{formatCurrency(payslip.components.baseSalary)}</td>
                </tr>
                <tr>
                  <td className="component">Komisi Diamond</td>
                  <td className="amount">{formatCurrency(payslip.components.diamondCommission)}</td>
                </tr>
                <tr>
                  <td className="component">Komisi Affiliate</td>
                  <td className="amount">{formatCurrency(payslip.components.affiliateCommission)}</td>
                </tr>
                <tr>
                  <td className="component">Bonus</td>
                  <td className="amount">{formatCurrency(payslip.components.bonus)}</td>
                </tr>
                <tr>
                  <td className="component">Lembur</td>
                  <td className="amount">{formatCurrency(payslip.components.overtime)}</td>
                </tr>
                <tr className="subtotal">
                  <td className="component"><strong>Total Kotor</strong></td>
                  <td className="amount"><strong>{formatCurrency(payslip.totalGross)}</strong></td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="breakdown-section">
            <h3>Potongan</h3>
            <table className="breakdown-table">
              <tbody>
                <tr>
                  <td className="component">Pajak</td>
                  <td className="amount deduction">-{formatCurrency(payslip.components.deductions.tax)}</td>
                </tr>
                <tr>
                  <td className="component">BPJS</td>
                  <td className="amount deduction">-{formatCurrency(payslip.components.deductions.bpjs)}</td>
                </tr>
                <tr>
                  <td className="component">Lain-lain</td>
                  <td className="amount deduction">-{formatCurrency(payslip.components.deductions.other)}</td>
                </tr>
                <tr className="subtotal">
                  <td className="component"><strong>Total Potongan</strong></td>
                  <td className="amount deduction">
                    <strong>-{formatCurrency(
                      payslip.components.deductions.tax + 
                      payslip.components.deductions.bpjs + 
                      payslip.components.deductions.other
                    )}</strong>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {payslip.adjustments && payslip.adjustments.length > 0 && (
          <div className="adjustments-section">
            <h3>Penyesuaian</h3>
            <table className="breakdown-table">
              <tbody>
                {payslip.adjustments.map((adjustment, index) => (
                  <tr key={index}>
                    <td className="component">
                      {adjustment.description}
                      <span className="adjustment-type">({adjustment.type})</span>
                    </td>
                    <td className={`amount ${adjustment.type === 'deduction' ? 'deduction' : ''}`}>
                      {adjustment.type === 'deduction' ? '-' : ''}{formatCurrency(Math.abs(adjustment.amount))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="work-summary">
          <h3>Ringkasan Kerja</h3>
          <div className="summary-grid">
            <div className="summary-item">
              <span className="summary-label">Jam Kerja:</span>
              <span className="summary-value">{payslip.workingHours || 0} jam</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Jam Lembur:</span>
              <span className="summary-value">{payslip.overtimeHours || 0} jam</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Hari Hadir:</span>
              <span className="summary-value">{payslip.calculationDetails?.attendanceDays || 0} hari</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Diamond Gifts:</span>
              <span className="summary-value">{payslip.calculationDetails?.diamondGiftsCount || 0}</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Affiliate Sales:</span>
              <span className="summary-value">{payslip.calculationDetails?.affiliateSalesCount || 0}</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Skor Performa:</span>
              <span className="summary-value">{payslip.calculationDetails?.performanceScore || 0}/100</span>
            </div>
          </div>
        </div>

        <div className="net-salary">
          <div className="net-salary-box">
            <h3>GAJI BERSIH</h3>
            <div className="net-amount">{formatCurrency(payslip.totalNet)}</div>
          </div>
        </div>

        <div className="payslip-footer">
          <div className="footer-info">
            <div className="status-info">
              <p><strong>Status:</strong> {payslip.status.toUpperCase()}</p>
              {payslip.paidDate && (
                <p><strong>Tanggal Dibayar:</strong> {formatDate(payslip.paidDate)}</p>
              )}
            </div>
            
            <div className="signature-section">
              <div className="signature">
                <p>Dibuat oleh:</p>
                <div className="signature-line"></div>
                <p>{payslip.createdBy?.username}</p>
                <p>{formatDate(payslip.createdAt)}</p>
              </div>
              
              {payslip.approvedBy && (
                <div className="signature">
                  <p>Disetujui oleh:</p>
                  <div className="signature-line"></div>
                  <p>{payslip.approvedBy.username}</p>
                  <p>{formatDate(payslip.approvedAt)}</p>
                </div>
              )}
            </div>
          </div>
          
          <div className="footer-note">
            <p><em>Slip gaji ini dibuat secara otomatis oleh sistem dan sah tanpa tanda tangan basah.</em></p>
            <p><em>Untuk pertanyaan mengenai slip gaji ini, silakan hubungi bagian HRD.</em></p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PayslipViewer;