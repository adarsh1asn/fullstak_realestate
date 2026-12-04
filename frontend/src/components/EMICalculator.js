'use client';
import { useState } from 'react';
import { inr } from '../services/api';

export default function EMICalculator({ price = 0 }) {
  const [down, setDown] = useState(20);   // % down payment
  const [rate, setRate] = useState(8.5);  // % per year
  const [years, setYears] = useState(20);

  const principal = price * (1 - down / 100);
  const r = rate / 12 / 100, n = years * 12;
  const emi = r === 0 ? principal / n : (principal * r * (1 + r) ** n) / ((1 + r) ** n - 1);

  return (
    <div className="card body">
      <h3>EMI Calculator</h3>
      <label>Down payment: {down}%<input type="range" min="0" max="90" value={down} onChange={(e) => setDown(+e.target.value)} /></label><br />
      <label>Interest: {rate}%<input type="range" min="5" max="15" step="0.1" value={rate} onChange={(e) => setRate(+e.target.value)} /></label><br />
      <label>Tenure: {years} yrs<input type="range" min="1" max="30" value={years} onChange={(e) => setYears(+e.target.value)} /></label>
      <h2>{inr(Math.round(emi))} / month</h2>
      <small>Total payable: {inr(Math.round(emi * n))}</small>
    </div>
  );
}
