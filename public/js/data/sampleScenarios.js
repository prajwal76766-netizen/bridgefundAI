/**
 * Saathi Built-in Hackathon Demo Scenarios
 * Compliant with specifications in Prompt Section 7.
 */
(function(root) {
  'use strict';

  const DEMO_SCENARIOS = {
    'demo-a': {
      id: 'demo-scenario-a',
      title: 'Scenario A: Sudden Medical Emergency (₹8,000)',
      category: 'Medical expenses',
      emergencyAmount: 8000,
      deadlineDays: 2,
      availableSavings: 3000,
      protectedReserve: 1000,
      expectedIncome: 7000,
      incomeDay: 10,
      isIncomeUncertain: false,
      description: 'Prescribed CT scan, medication, and clinical triage required within 48 hours for immediate family member.',
      essentialExpenses: [
        { id: 'exp-1', label: 'Upcoming College Term Fee', amount: 4000, dueDay: 7, category: 'Education' }
      ],
      existingDebts: [
        { id: 'deb-1', label: 'Monthly Two-Wheeler EMI', amount: 1200, dueDay: 12, category: 'EMI' }
      ],
      availableAlternatives: [
        {
          id: 'alt-1',
          title: 'Hospital Pharmacy Deferred Payment Plan',
          type: 'Payment Extension',
          estimatedRelief: 3000,
          verificationStatus: 'USER_MUST_CONFIRM_ELIGIBILITY',
          timingDays: 1
        },
        {
          id: 'alt-2',
          title: 'Red Cross Emergency Patient Medication Aid',
          type: 'NGO Assistance',
          estimatedRelief: 2500,
          verificationStatus: 'VERIFIED_RESOURCE',
          timingDays: 2
        }
      ],
      borrowingOptions: [
        {
          id: 'bor-1',
          name: 'Instant Digital Credit Line',
          principal: 6000,
          annualInterestRate: 20,
          tenureDays: 30,
          upfrontFeePercent: 2,
          upfrontFeeFixed: 100,
          repaymentDueDay: 25,
          disbursalDays: 1
        }
      ]
    },

    'demo-b': {
      id: 'demo-scenario-b',
      title: 'Scenario B: Urgent Education Fee & Hostel Dues (₹12,000)',
      category: 'Education and college fees',
      emergencyAmount: 12000,
      deadlineDays: 3,
      availableSavings: 4500,
      protectedReserve: 1500,
      expectedIncome: 10000,
      incomeDay: 14,
      isIncomeUncertain: false,
      description: 'Examination eligibility fee and mandatory semester lab registration dues.',
      essentialExpenses: [
        { id: 'exp-1', label: 'Hostel Rent & Mess Bill', amount: 6000, dueDay: 5, category: 'Rent' }
      ],
      existingDebts: [],
      availableAlternatives: [
        {
          id: 'alt-1',
          title: 'College Dean Hardship Staggered Installment Plan',
          type: 'Payment Extension',
          estimatedRelief: 6000,
          verificationStatus: 'REQUEST_NOT_YET_APPROVED',
          timingDays: 2
        },
        {
          id: 'alt-2',
          title: 'Alumni Emergency Bridge Scholarship [Demo Entry]',
          type: 'Institutional Aid',
          estimatedRelief: 5000,
          verificationStatus: 'ILLUSTRATIVE_DEMO_ENTRY',
          timingDays: 4
        }
      ],
      borrowingOptions: [
        {
          id: 'bor-1',
          name: 'Student BNPL Education Credit',
          principal: 6000,
          annualInterestRate: 24,
          tenureDays: 30,
          upfrontFeePercent: 1.5,
          upfrontFeeFixed: 150,
          repaymentDueDay: 22,
          disbursalDays: 1
        }
      ]
    },

    'demo-c': {
      id: 'demo-scenario-c',
      title: 'Scenario C: Delayed Income & Essential Repair (₹6,500)',
      category: 'Essential repairs',
      emergencyAmount: 6500,
      deadlineDays: 1,
      availableSavings: 2000,
      protectedReserve: 1000,
      expectedIncome: 12000,
      incomeDay: 20, // delayed by 15 days from typical day 5
      isIncomeUncertain: true,
      description: 'Vehicle engine failure directly threatening daily livelihood. Primary client income confirmed but delayed by 15 days.',
      essentialExpenses: [
        { id: 'exp-1', label: 'Room Rent', amount: 4500, dueDay: 7, category: 'Rent' },
        { id: 'exp-2', label: 'Electricity & Utilities', amount: 800, dueDay: 10, category: 'Utilities' }
      ],
      existingDebts: [
        { id: 'deb-1', label: 'Device Financing Installment', amount: 1500, dueDay: 8, category: 'EMI' }
      ],
      availableAlternatives: [
        {
          id: 'alt-1',
          title: 'Mechanic 50% Post-Delivery Settlement',
          type: 'Service Provider Extension',
          estimatedRelief: 3250,
          verificationStatus: 'USER_MUST_CONFIRM_ELIGIBILITY',
          timingDays: 1
        }
      ],
      borrowingOptions: [
        {
          id: 'bor-1',
          name: 'Quick Cash Instant App Loan',
          principal: 6500,
          annualInterestRate: 36,
          tenureDays: 15,
          upfrontFeePercent: 3.5,
          upfrontFeeFixed: 300,
          repaymentDueDay: 15, // due on day 15 BEFORE delayed income arrives on day 20!
          disbursalDays: 1,
          hasUnknownCosts: true
        }
      ]
    }
  };

  root.SaathiDemoData = {
    DEMO_SCENARIOS
  };
})(typeof window !== 'undefined' ? window : globalThis);
