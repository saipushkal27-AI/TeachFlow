import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { LANGUAGES } from '../utils/i18n';
import {
  User,
  Building,
  Phone,
  Mail,
  MapPin,
  CreditCard,
  QrCode,
  Globe,
  Save,
} from 'lucide-react';

export const SettingsView: React.FC = () => {
  const {
    tutorProfile,
    updateTutorProfile,
    language,
    setLanguage,
  } = useApp();

  const [name, setName] = useState(tutorProfile.name);
  const [tuitionName, setTuitionName] = useState(tutorProfile.tuitionName);
  const [phone, setPhone] = useState(tutorProfile.phone);
  const [email, setEmail] = useState(tutorProfile.email);
  const [address, setAddress] = useState(tutorProfile.address);
  const [upiId, setUpiId] = useState(tutorProfile.upiId);
  const [bankName, setBankName] = useState(tutorProfile.bankName);
  const [accountNumber, setAccountNumber] = useState(tutorProfile.accountNumber);
  const [ifscCode, setIfscCode] = useState(tutorProfile.ifscCode);
  const [startingCashBalance, setStartingCashBalance] = useState(
    String(tutorProfile.startingCashBalance)
  );
  const [defaultNotes] = useState(tutorProfile.defaultNotes);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateTutorProfile({
      name,
      tuitionName,
      phone,
      email,
      address,
      upiId,
      bankName,
      accountNumber,
      ifscCode,
      startingCashBalance: parseInt(startingCashBalance) || 0,
      defaultNotes,
    });
  };

  return (
    <div className="space-y-6 max-w-4xl animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-navy tracking-tight">
          Tuition & Profile Settings
        </h1>
        <p className="text-xs text-navy-light mt-0.5">
          Configure tutor profile, UPI payment instructions, regional language, and baseline cash balances
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Tutor & Tuition Details */}
        <div className="bg-white rounded-3xl border border-surface-border p-6 shadow-soft space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-gray-100">
            <Building className="w-5 h-5 text-primary" />
            <h2 className="text-base font-bold text-navy">Tutor & Tuition Business Profile</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-navy mb-1.5">
                Tutor Full Name *
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-navy mb-1.5">
                Tuition Center / Brand Name *
              </label>
              <div className="relative">
                <Building className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  value={tuitionName}
                  onChange={(e) => setTuitionName(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-primary"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-navy mb-1.5">
                Phone Number (WhatsApp) *
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-navy mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-primary"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-navy mb-1.5">
              Classroom Address (Appears on Printable Invoices)
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-primary"
              />
            </div>
          </div>
        </div>

        {/* UPI & Payment Settings */}
        <div className="bg-white rounded-3xl border border-surface-border p-6 shadow-soft space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-gray-100">
            <CreditCard className="w-5 h-5 text-primary" />
            <h2 className="text-base font-bold text-navy">UPI & Direct Bank Payment Details</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-navy mb-1.5">
                  Tutor UPI ID (VPA) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. yourname@okhdfcbank"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-primary font-mono"
                />
                <span className="text-[10px] text-gray-400 mt-1 block">
                  Prefilled automatically in parent WhatsApp payment reminders
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-navy mb-1.5">
                    Bank Name
                  </label>
                  <input
                    type="text"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-navy mb-1.5">
                    IFSC Code
                  </label>
                  <input
                    type="text"
                    value={ifscCode}
                    onChange={(e) => setIfscCode(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-primary font-mono uppercase"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-navy mb-1.5">
                  Account Number
                </label>
                <input
                  type="text"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-primary font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-navy mb-1.5">
                  Starting Cash & Bank Balance (₹) *
                </label>
                <input
                  type="number"
                  required
                  value={startingCashBalance}
                  onChange={(e) => setStartingCashBalance(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-primary font-bold text-navy"
                />
                <span className="text-[10px] text-gray-400 mt-1 block">
                  Base opening cash used by the 30/60/90 day cash forecast algorithm
                </span>
              </div>
            </div>

            {/* UPI QR Code Preview Box */}
            <div className="p-5 bg-gradient-to-br from-emerald-50 to-primary-mint/40 rounded-2xl border border-emerald-200 text-center space-y-3">
              <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center mx-auto shadow-sm">
                <QrCode className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-navy">Live UPI QR Code Format</h3>
                <p className="text-[11px] text-gray-600 mt-0.5">
                  Scan to Pay directly to <strong>{upiId}</strong>
                </p>
              </div>

              <div className="p-3 bg-white rounded-xl border border-gray-200 inline-block shadow-soft">
                {/* Visual SVG QR representation */}
                <div className="w-32 h-32 bg-gray-900 rounded-lg p-2 flex flex-col justify-between">
                  <div className="flex justify-between">
                    <div className="w-8 h-8 border-2 border-white rounded-xs flex items-center justify-center">
                      <div className="w-4 h-4 bg-white" />
                    </div>
                    <div className="w-8 h-8 border-2 border-white rounded-xs flex items-center justify-center">
                      <div className="w-4 h-4 bg-white" />
                    </div>
                  </div>
                  <div className="text-white text-[9px] font-mono font-bold tracking-widest text-center">
                    TEACHFLOW UPI
                  </div>
                  <div className="flex justify-between items-end">
                    <div className="w-8 h-8 border-2 border-white rounded-xs flex items-center justify-center">
                      <div className="w-4 h-4 bg-white" />
                    </div>
                    <div className="w-6 h-6 bg-emerald-400 rounded-xs flex items-center justify-center text-navy font-bold text-[9px]">
                      ₹
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Regional Language Preference */}
        <div className="bg-white rounded-3xl border border-surface-border p-6 shadow-soft space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-gray-100">
            <Globe className="w-5 h-5 text-primary" />
            <h2 className="text-base font-bold text-navy">Regional Indian Language Selection</h2>
          </div>
          <p className="text-xs text-navy-light">
            Teachflow is engineered for tutors across all Indian states with multi-language ready dictionary support.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {LANGUAGES.map((l) => (
              <button
                key={l.code}
                type="button"
                onClick={() => setLanguage(l.code)}
                className={`p-3 rounded-2xl border text-left transition-all ${
                  language === l.code
                    ? 'bg-primary text-white border-primary shadow-soft'
                    : 'bg-surface-bg border-gray-200 text-navy hover:bg-gray-100'
                }`}
              >
                <p className="text-xs font-bold">{l.nativeName}</p>
                <p className={`text-[10px] mt-0.5 ${language === l.code ? 'text-emerald-100' : 'text-gray-400'}`}>
                  {l.name}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end pt-2">
          <button
            type="submit"
            className="px-6 py-2.5 text-xs font-bold text-white bg-primary hover:bg-primary-dark rounded-xl shadow-soft transition-all flex items-center gap-2"
          >
            <Save className="w-4 h-4" /> Save Profile Settings
          </button>
        </div>
      </form>
    </div>
  );
};
