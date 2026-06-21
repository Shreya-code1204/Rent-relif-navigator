import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { Layers } from 'lucide-react';

export default function CostBreakdown({ baseRent = 0, deposit = 0, brokerage = 0 }) {
  const rentVal = parseFloat(baseRent) || 0;
  const depositVal = parseFloat(deposit) || 0;
  const brokerageVal = parseFloat(brokerage) || 0;

  const LEASE_MONTHS = 11;
  const amortizedDeposit = depositVal / LEASE_MONTHS;
  const amortizedBrokerage = brokerageVal / LEASE_MONTHS;
  const trueMonthlyCost = rentVal + amortizedDeposit + amortizedBrokerage;

  const data = [
    { name: 'Base Rent', value: Math.round(rentVal), color: '#2563eb' }, // Blue
    { name: 'Amortized Deposit', value: Math.round(amortizedDeposit), color: '#0d9488' }, // Soft Teal
    { name: 'Amortized Brokerage', value: Math.round(amortizedBrokerage), color: '#ea580c' } // Warm Orange
  ].filter(item => item.value > 0);

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(val);
  };

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const dataInfo = payload[0].payload;
      return (
        <div className="bg-white border border-slate-200 rounded-md p-3 shadow-md">
          <p className="text-xs font-semibold text-slate-800 mb-1">{dataInfo.name}</p>
          <p className="text-sm font-bold" style={{ color: dataInfo.color }}>
            {formatCurrency(dataInfo.value)}/mo
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="w-full bg-white border border-slate-200/60 rounded-md p-6 md:p-8 shadow-md relative">

      <div className="flex items-center gap-2 mb-6">
        <div className="p-1.5 bg-blue-50 border border-blue-100 rounded-md text-blue-600">
          <Layers className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-900">True Monthly Cost</h2>
          <p className="text-xs text-slate-500 font-medium">Your real monthly out-of-pocket cost</p>
        </div>
      </div>

      {trueMonthlyCost > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          {/* Donut Chart */}
          <div className="relative h-[200px] flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {data.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>

            {/* Inner Text overlay */}
            <div className="absolute flex flex-col items-center text-center">
              <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">True Monthly</span>
              <span className="text-xl font-extrabold text-slate-900 mt-0.5">
                {formatCurrency(trueMonthlyCost)}
              </span>
              <span className="text-[9px] text-slate-400">per month</span>
            </div>
          </div>

          {/* Breakdowns List */}
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between p-2.5 rounded-md bg-white border border-slate-200">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: '#2563eb' }} />
                  <span className="text-xs font-medium text-slate-700">Base Rent</span>
                </div>
                <span className="text-xs font-bold text-slate-900">{formatCurrency(rentVal)}/mo</span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-md bg-white border border-slate-200">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: '#0d9488' }} />
                  <span className="text-xs font-medium text-slate-700">Amortized Deposit <span className="text-[10px] text-slate-500">(1/11)</span></span>
                </div>
                <span className="text-xs font-bold text-slate-900">{formatCurrency(amortizedDeposit)}/mo</span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-md bg-white border border-slate-200">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: '#ea580c' }} />
                  <span className="text-xs font-medium text-slate-700">Amortized Brokerage <span className="text-[10px] text-slate-500">(1/11)</span></span>
                </div>
                <span className="text-xs font-bold text-slate-900">{formatCurrency(amortizedBrokerage)}/mo</span>
              </div>
            </div>

            {rentVal > 0 && (
              <div className="p-3 bg-blue-50/50 border border-blue-100 rounded-md text-center">
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Amortized fees increase monthly obligations by{' '}
                  <span className="text-blue-600 font-bold">
                    {(((trueMonthlyCost - rentVal) / rentVal) * 100).toFixed(1)}%
                  </span>{' '}
                  above base rent.
                </p>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="py-12 text-center text-slate-400 border border-dashed border-slate-200 rounded-md">
          Enter values to visualize your true monthly housing cost breakdown.
        </div>
      )}
    </div>
  );
}
