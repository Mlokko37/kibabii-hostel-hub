'use client';

import type { HostelPaymentDetails, PaymentMethod } from '@/types';

const PAYMENT_OPTIONS: Array<{ value: PaymentMethod; label: string; placeholder: string }> = [
  { value: 'mobile_payment', label: 'Mobile payment', placeholder: 'Mobile payment number or instructions' },
  { value: 'pochi_la_biashara', label: 'Pochi la Biashara', placeholder: 'Pochi la Biashara number' },
  { value: 'paybill', label: 'Paybill', placeholder: 'Paybill number and account number' },
  { value: 'till_number', label: 'Buy Goods and Services (Till)', placeholder: 'Till number' },
  { value: 'bank_account', label: 'Bank account', placeholder: 'Bank name and account number' },
  { value: 'other', label: 'Other payment method', placeholder: 'Describe the accepted payment method' },
];

export default function HostelPaymentFields({
  paymentDetails,
  onChange,
}: {
  paymentDetails: HostelPaymentDetails;
  onChange: (details: HostelPaymentDetails) => void;
}) {
  const fieldClass = 'mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-xs text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100';

  const toggleMethod = (method: PaymentMethod, checked: boolean) => {
    const methods = checked
      ? [...paymentDetails.methods, method]
      : paymentDetails.methods.filter((value) => value !== method);
    onChange({ ...paymentDetails, methods });
  };

  return (
    <div className="space-y-4">
      <fieldset>
        <legend className="text-[10px] font-semibold text-slate-700">Is cash accepted? *</legend>
        <div className="mt-2 flex flex-wrap gap-4">
          {[{ value: true, label: 'Cash is accepted' }, { value: false, label: 'Cash is not accepted' }].map(({ value, label }) => (
            <label key={label} className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="radio"
                name="cash-accepted"
                checked={paymentDetails.cash_accepted === value}
                onChange={() => onChange({ ...paymentDetails, cash_accepted: value })}
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-[10px] font-semibold text-slate-700">Other accepted payment methods</legend>
        <p className="mt-1 text-[10px] text-slate-500">Select each accepted method and provide its number or account details.</p>
        <div className="mt-2 space-y-3">
          {PAYMENT_OPTIONS.map(({ value, label, placeholder }) => {
            const selected = paymentDetails.methods.includes(value);
            return (
              <div key={value}>
                <label className="flex items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={selected}
                    onChange={(event) => toggleMethod(value, event.target.checked)}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  {label}
                </label>
                {selected && (
                  <input
                    required
                    maxLength={200}
                    aria-label={`${label} details`}
                    placeholder={placeholder}
                    className={fieldClass}
                    value={paymentDetails.method_details[value] ?? ''}
                    onChange={(event) => onChange({
                      ...paymentDetails,
                      method_details: {
                        ...paymentDetails.method_details,
                        [value]: event.target.value,
                      },
                    })}
                  />
                )}
              </div>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}
