import React, {useState} from 'react';
import {ArrowDownLeft, ArrowUpRight, Plus, CheckCircle2, Building2} from 'lucide-react';
import {
  formatRupiah,
  maskAccountNumber,
  type BankAccount,
  type WalletTransaction,
} from '../types/studio';

interface WalletTabProps {
  balance: number;
  pendingBalance: number;
  transactions: WalletTransaction[];
  accounts: BankAccount[];
  onWithdraw: (amount: number, account: BankAccount) => void;
  onAddAccount: (account: Omit<BankAccount, 'id' | 'isPrimary'>) => void;
  onSetPrimaryAccount: (id: string) => void;
}

type WalletSubTab = 'saldo' | 'tarik' | 'riwayat' | 'rekening';

const WEEKLY_DATA = [
  {day: 'Sen', value: 320},
  {day: 'Sel', value: 480},
  {day: 'Rab', value: 210},
  {day: 'Kam', value: 650},
  {day: 'Jum', value: 920},
  {day: 'Sab', value: 425},
  {day: 'Min', value: 540},
];

export const WalletTab: React.FC<WalletTabProps> = ({
  balance,
  pendingBalance,
  transactions,
  accounts,
  onWithdraw,
  onAddAccount,
  onSetPrimaryAccount,
}) => {
  const [subTab, setSubTab] = useState<WalletSubTab>('saldo');
  const [txFilter, setTxFilter] = useState<'semua' | 'masuk' | 'keluar'>('semua');

  const [amountInput, setAmountInput] = useState('500000');
  const [selectedAccId, setSelectedAccId] = useState(accounts[0]?.id ?? '');
  const [wdError, setWdError] = useState('');
  const [wdSuccess, setWdSuccess] = useState('');

  const [bankName, setBankName] = useState('Bank Mandiri');
  const [accNumber, setAccNumber] = useState('');
  const [holderName, setHolderName] = useState('');
  const [accErr, setAccErr] = useState('');

  const totalMasuk = transactions
    .filter((t) => t.type === 'masuk')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalKeluar = transactions
    .filter((t) => t.type === 'keluar')
    .reduce((sum, t) => sum + t.amount, 0);

  const filteredTx =
    txFilter === 'semua'
      ? transactions
      : transactions.filter((t) => t.type === txFilter);

  const handleWithdrawSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setWdSuccess('');
    const num = Number(amountInput.replace(/[^\d]/g, ''));
    const targetAcc = accounts.find((a) => a.id === selectedAccId) ?? accounts[0];
    if (!targetAcc) {
      setWdError('Tambahkan rekening tujuan terlebih dahulu.');
      return;
    }
    if (!num || num < 50000) {
      setWdError('Nominal penarikan minimal Rp50.000.');
      return;
    }
    if (num > balance) {
      setWdError('Saldo tersedia tidak mencukupi.');
      return;
    }
    setWdError('');
    onWithdraw(num, targetAcc);
    setWdSuccess(`Penarikan ${formatRupiah(num)} ke ${targetAcc.bankName} berhasil dicatat.`);
    setAmountInput('');
  };

  const handleAddAccountSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (accNumber.trim().length < 6 || holderName.trim().length < 3) {
      setAccErr('Isi nomor rekening minimal 6 digit dan nama pemilik yang benar.');
      return;
    }
    onAddAccount({
      bankName,
      accountNumber: accNumber.trim(),
      holderName: holderName.trim(),
    });
    setAccNumber('');
    setHolderName('');
    setAccErr('');
  };

  const maxWeekly = Math.max(...WEEKLY_DATA.map((d) => d.value));

  return (
    <div className="space-y-4">
      <div className="flex gap-2 overflow-x-auto subtabs-scroll pb-1" role="tablist" aria-label="Menu Dompet PJP">
        {[
          {id: 'saldo' as WalletSubTab, label: 'Saldo'},
          {id: 'tarik' as WalletSubTab, label: 'Tarik Dana'},
          {id: 'riwayat' as WalletSubTab, label: 'Riwayat'},
          {id: 'rekening' as WalletSubTab, label: 'Rekening'},
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={subTab === tab.id}
            onClick={() => setSubTab(tab.id)}
            className={`shrink-0 min-h-[44px] rounded-[12px] border px-4 text-[13px] font-extrabold cursor-pointer transition whitespace-nowrap ${
              subTab === tab.id
                ? 'bg-[#3B6FE0] border-[#5B8DEF] text-white'
                : 'bg-[#171A23] border-[#2E3446] text-[#A6AFC4] hover:border-[#38BDF8] hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {subTab === 'saldo' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <section className="lg:col-span-6 rounded-[20px] border border-[#5B8DEF]/60 bg-gradient-to-br from-[#1C2340] via-[#191E32] to-[#171A23] p-5 text-[#F3F5FA] flex flex-col justify-between">
              <div>
                <p className="text-sm font-bold text-[#A6AFC4]">Saldo Siap Tarik (Dompet PJP)</p>
                <p className="text-3xl sm:text-4xl font-extrabold font-mono-num text-[#38BDF8] mt-1">
                  {formatRupiah(balance)}
                </p>
                <p className="text-xs font-semibold text-[#A6AFC4] mt-2 tabular-nums">
                  Menunggu penyelesaian campaign: {formatRupiah(pendingBalance)}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 mt-5 pt-4 border-t border-[#2E3446]">
                <div>
                  <p className="text-xs font-semibold text-[#A6AFC4]">Total Masuk</p>
                  <p className="text-base font-extrabold text-[#F5B951] font-mono-num mt-0.5">
                    {formatRupiah(totalMasuk)}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#A6AFC4]">Total Ditarik</p>
                  <p className="text-base font-extrabold text-white font-mono-num mt-0.5">
                    {formatRupiah(totalKeluar)}
                  </p>
                </div>
              </div>
            </section>

            <section className="lg:col-span-6 rounded-[20px] border border-[#2E3446] bg-[#171A23] p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base font-extrabold text-white">Pemasukan 7 Hari (ribu Rp)</h2>
              </div>
              <div className="flex items-end justify-between gap-2 h-36 pt-2">
                {WEEKLY_DATA.map((item) => {
                  const pct = Math.max(12, Math.round((item.value / maxWeekly) * 100));
                  return (
                    <div key={item.day} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                      <span className="text-[11px] font-bold text-[#A6AFC4] tabular-nums">
                        {item.value}
                      </span>
                      <div
                        className="w-full max-w-[34px] rounded-t-[8px] bg-gradient-to-t from-[#5B8DEF] to-[#38BDF8] transition-all duration-300"
                        style={{height: `${pct}%`}}
                        title={`${item.day}: Rp${item.value}.000`}
                      />
                      <span className="text-xs font-bold text-[#A6AFC4]">{item.day}</span>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          <button
            type="button"
            onClick={() => setSubTab('tarik')}
            className="w-full min-h-[52px] rounded-[14px] bg-[#38BDF8] text-[15px] font-extrabold text-[#0F1117] cursor-pointer hover:opacity-90"
          >
            Tarik Dana ke Rekening Terverifikasi
          </button>
        </div>
      )}

      {subTab === 'tarik' && (
        <form
          onSubmit={handleWithdrawSubmit}
          className="rounded-[20px] border border-[#38BDF8]/60 bg-[#171A23] p-5 text-white space-y-4 max-w-xl"
        >
          <div>
            <p className="text-xs font-bold text-[#A6AFC4]">Saldo tersedia</p>
            <p className="text-2xl font-extrabold font-mono-num text-[#38BDF8]">{formatRupiah(balance)}</p>
          </div>

          <div>
            <label htmlFor="wd-amount" className="block text-[13px] font-extrabold text-[#38BDF8] mb-1">
              Nominal Penarikan (Rp)
            </label>
            <input
              id="wd-amount"
              type="number"
              min={50000}
              step={10000}
              value={amountInput}
              onChange={(e) => {
                setAmountInput(e.target.value);
                setWdError('');
              }}
              placeholder="Minimal 50000"
              className="w-full min-h-[48px] rounded-[12px] border border-[#2E3446] bg-[#0F1117] px-3.5 text-base font-extrabold text-white font-mono-num focus:border-[#38BDF8]"
            />
            <div className="flex flex-wrap gap-2 mt-2">
              {[100000, 250000, 500000, balance].filter((v) => v >= 50000).map((preset, idx) => (
                <button
                  key={`${preset}-${idx}`}
                  type="button"
                  onClick={() => setAmountInput(String(preset))}
                  className="min-h-[38px] rounded-[10px] border border-[#2E3446] bg-[#202431] px-3 text-xs font-extrabold text-white cursor-pointer hover:border-[#38BDF8] tabular-nums"
                >
                  {idx === 3 ? 'Semua' : formatRupiah(preset)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="wd-account" className="block text-[13px] font-extrabold text-[#38BDF8] mb-1">
              Rekening Tujuan
            </label>
            <select
              id="wd-account"
              value={selectedAccId}
              onChange={(e) => setSelectedAccId(e.target.value)}
              className="w-full min-h-[48px] rounded-[12px] border border-[#2E3446] bg-[#0F1117] px-3.5 text-sm font-bold text-white focus:border-[#38BDF8]"
            >
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.bankName} — {maskAccountNumber(acc.accountNumber)} ({acc.holderName})
                </option>
              ))}
            </select>
          </div>

          {wdError && <p className="text-xs font-extrabold text-[#FF8587]">{wdError}</p>}
          {wdSuccess && (
            <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#38BDF8]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {wdSuccess}
            </p>
          )}

          <button
            type="submit"
            className="w-full min-h-[50px] rounded-[14px] bg-[#5B8DEF] text-[15px] font-extrabold text-white cursor-pointer hover:bg-[#4D80EC]"
          >
            Ajukan Penarikan (Bebas Admin)
          </button>
        </form>
      )}

      {subTab === 'riwayat' && (
        <div className="space-y-3">
          <div className="flex gap-2">
            {[
              {id: 'semua' as const, label: 'Semua'},
              {id: 'masuk' as const, label: 'Masuk'},
              {id: 'keluar' as const, label: 'Keluar'},
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setTxFilter(f.id)}
                className={`min-h-[40px] rounded-[10px] px-4 text-xs font-extrabold cursor-pointer ${
                  txFilter === f.id
                    ? 'bg-[#38BDF8] text-[#0F1117]'
                    : 'bg-[#171A23] text-[#A6AFC4] border border-[#2E3446]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="rounded-[20px] border border-[#2E3446] bg-[#171A23] divide-y divide-[#2E3446]">
            {filteredTx.map((tx) => {
              const isIn = tx.type === 'masuk';
              return (
                <div key={tx.id} className="flex items-center justify-between gap-3 p-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`grid h-10 w-10 shrink-0 place-items-center rounded-[12px] ${
                        isIn ? 'bg-[#38BDF8] text-[#0F1117]' : 'bg-[#202431] text-[#FF8587]'
                      }`}
                    >
                      {isIn ? (
                        <ArrowDownLeft className="h-5 w-5" />
                      ) : (
                        <ArrowUpRight className="h-5 w-5" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-white truncate">{tx.title}</p>
                      <p className="text-xs font-semibold text-[#A6AFC4] mt-0.5 truncate">
                        {tx.source} · {tx.date} · {tx.status}
                      </p>
                    </div>
                  </div>
                  <p
                    className={`text-sm font-extrabold font-mono-num shrink-0 ${
                      isIn ? 'text-[#38BDF8]' : 'text-white'
                    }`}
                  >
                    {isIn ? '+' : '-'}
                    {formatRupiah(tx.amount)}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'rekening' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          <div className="space-y-3">
            {accounts.map((acc) => (
              <div
                key={acc.id}
                className="flex items-center justify-between gap-3 rounded-[18px] border border-[#2E3446] bg-[#171A23] p-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[12px] bg-[#8B7CF6] text-white">
                    <Building2 className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-white">{acc.bankName}</p>
                    <p className="text-xs font-semibold text-[#A6AFC4] font-mono-num">
                      {maskAccountNumber(acc.accountNumber)} · {acc.holderName}
                    </p>
                  </div>
                </div>
                {acc.isPrimary ? (
                  <span className="text-xs font-extrabold text-[#38BDF8] whitespace-nowrap">
                    Utama
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSetPrimaryAccount(acc.id)}
                    className="min-h-[38px] rounded-[10px] border border-[#2E3446] bg-[#202431] px-3 text-xs font-extrabold text-white cursor-pointer hover:border-[#38BDF8] whitespace-nowrap"
                  >
                    Jadikan Utama
                  </button>
                )}
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddAccountSubmit}
            className="rounded-[20px] border border-[#2E3446] bg-[#171A23] p-4 space-y-3"
          >
            <h3 className="text-base font-extrabold text-white flex items-center gap-2">
              <Plus className="h-4 w-4 text-[#38BDF8]" />
              Tambah Rekening / E-Wallet
            </h3>
            <div>
              <label htmlFor="bank-name" className="block text-xs font-extrabold text-[#38BDF8] mb-1">
                Bank / Penyedia
              </label>
              <select
                id="bank-name"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className="w-full min-h-[46px] rounded-[12px] border border-[#2E3446] bg-[#0F1117] px-3 text-sm font-bold text-white"
              >
                <option>Bank BCA</option>
                <option>Bank Mandiri</option>
                <option>Bank BRI</option>
                <option>Bank BNI</option>
                <option>GoPay / Dompet Digital</option>
                <option>OVO</option>
                <option>DANA</option>
              </select>
            </div>
            <div>
              <label htmlFor="acc-number" className="block text-xs font-extrabold text-[#38BDF8] mb-1">
                Nomor Rekening / HP
              </label>
              <input
                id="acc-number"
                type="text"
                value={accNumber}
                onChange={(e) => setAccNumber(e.target.value)}
                placeholder="Contoh: 123000987654"
                className="w-full min-h-[46px] rounded-[12px] border border-[#2E3446] bg-[#0F1117] px-3 text-sm font-bold text-white font-mono-num"
              />
            </div>
            <div>
              <label htmlFor="acc-holder" className="block text-xs font-extrabold text-[#38BDF8] mb-1">
                Nama Pemilik Rekening
              </label>
              <input
                id="acc-holder"
                type="text"
                value={holderName}
                onChange={(e) => setHolderName(e.target.value)}
                placeholder="Sesuai buku tabungan"
                className="w-full min-h-[46px] rounded-[12px] border border-[#2E3446] bg-[#0F1117] px-3 text-sm font-bold text-white"
              />
            </div>
            {accErr && <p className="text-xs font-extrabold text-[#FF8587]">{accErr}</p>}
            <button
              type="submit"
              className="w-full min-h-[48px] rounded-[14px] bg-[#38BDF8] text-sm font-extrabold text-[#0F1117] cursor-pointer hover:opacity-90"
            >
              Simpan Rekening
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
