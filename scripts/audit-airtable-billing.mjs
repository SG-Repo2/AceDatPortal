#!/usr/bin/env node

const PAT = process.env.VITE_AIRTABLE_PAT;
const BASE_ID = process.env.VITE_AIRTABLE_BASE_ID;

if (!PAT || !BASE_ID) {
  console.error('Missing VITE_AIRTABLE_PAT or VITE_AIRTABLE_BASE_ID environment variables.');
  process.exit(1);
}

const BASE_URL = `https://api.airtable.com/v0/${BASE_ID}`;
const LEGACY_KINDS = new Set(['Session', 'Package', 'Cancellation']);
const CREDIT_PAYMENT_KINDS = new Set(['Payment', 'Deposit']);
const DEBIT_PAYMENT_KINDS = new Set(['Refund', 'Adjustment']);
const CHARGE_PAYMENT_KINDS = new Set(['Charge']);

async function listRecords(table) {
  let records = [];
  let offset = null;

  do {
    const url = new URL(`${BASE_URL}/${encodeURIComponent(table)}`);
    if (offset) url.searchParams.set('offset', offset);

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${PAT}`,
      },
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Airtable ${response.status} for ${table}: ${text}`);
    }

    const payload = await response.json();
    records = records.concat(payload.records || []);
    offset = payload.offset || null;
  } while (offset);

  return records;
}

function toStudent(record) {
  const fields = record.fields || {};
  return {
    airtableId: record.id,
    id: fields['Portal ID'] || '',
    name: fields['Full Name'] || '',
    packagePrice: Number(fields['Package Price'] ?? fields['Package Cost']) || 0,
    amountPaid: Number(fields['Amount Paid']) || 0,
    remainingBalance: Number(fields['Balance Due']) || 0,
    paymentBaselinePaid:
      fields['Payment Baseline Paid'] == null
        ? undefined
        : Number(fields['Payment Baseline Paid']) || 0,
  };
}

function toPayment(record) {
  const fields = record.fields || {};
  return {
    airtableId: record.id,
    studentId: fields['Student Portal ID'] || '',
    date: fields['Date'] || '',
    amount: Number(fields['Amount']) || 0,
    kind: fields['Kind'] || '',
    note: fields['Note'] || '',
    isTeamPayout: Boolean(fields['Is Team Payout']),
  };
}

function roundMoney(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

function normalizePaymentKind(payment) {
  return String(payment?.kind || '').trim();
}

function isCharge(payment) {
  return CHARGE_PAYMENT_KINDS.has(normalizePaymentKind(payment));
}

function isCashCredit(payment) {
  return CREDIT_PAYMENT_KINDS.has(normalizePaymentKind(payment));
}

function isCashDebit(payment) {
  return DEBIT_PAYMENT_KINDS.has(normalizePaymentKind(payment));
}

function isLegacyNonCashKind(payment) {
  return LEGACY_KINDS.has(normalizePaymentKind(payment));
}

function getNetPaymentAmount(payment) {
  const amount = Number(payment?.amount) || 0;
  if (!amount) return 0;
  if (isCharge(payment) || isLegacyNonCashKind(payment)) return 0;
  if (isCashDebit(payment)) return -amount;
  if (isCashCredit(payment)) return amount;
  return 0;
}

function getStudentPaymentSummary(student, payments = []) {
  const studentPayments = payments
    .filter((payment) => payment.studentId === student.id)
    .sort((left, right) => String(right.date).localeCompare(String(left.date)));
  const legacyAmountPaid = Number(student.amountPaid) || 0;
  const legacyOutstanding = Number(student.remainingBalance) || 0;
  const basePackagePrice = Number(student.packagePrice ?? (legacyAmountPaid + legacyOutstanding)) || 0;
  const baselinePaid = Number(
    student.paymentBaselinePaid
      ?? (studentPayments.length === 0 ? legacyAmountPaid : 0),
  ) || 0;
  const loggedPaid = studentPayments.reduce((sum, payment) => sum + getNetPaymentAmount(payment), 0);
  const totalPaid = baselinePaid + loggedPaid;
  const totalCharges = studentPayments
    .filter(isCharge)
    .reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0);
  const packagePrice = Math.max(basePackagePrice + totalCharges, totalPaid);
  const outstanding = Math.max(packagePrice - totalPaid, 0);

  return {
    amountPaid: totalPaid,
    remainingBalance: outstanding,
  };
}

async function main() {
  const [studentRecords, paymentRecords] = await Promise.all([
    listRecords('Students'),
    listRecords('Payments'),
  ]);

  const students = studentRecords.map(toStudent).filter((student) => student.id);
  const payments = paymentRecords
    .map(toPayment)
    .filter((payment) => payment.studentId && !payment.isTeamPayout);

  const paymentKinds = payments.reduce((collection, payment) => {
    const kind = payment.kind || '(blank)';
    collection[kind] = (collection[kind] || 0) + 1;
    return collection;
  }, {});

  const mismatches = students.map((student) => {
    const studentPayments = payments.filter((payment) => payment.studentId === student.id);
    const summary = getStudentPaymentSummary(student, studentPayments);

    return {
      id: student.id,
      name: student.name,
      storedAmountPaid: roundMoney(student.amountPaid),
      derivedAmountPaid: roundMoney(summary.amountPaid),
      storedBalanceDue: roundMoney(student.remainingBalance),
      derivedBalanceDue: roundMoney(summary.remainingBalance),
      amountPaidDelta: roundMoney(student.amountPaid - summary.amountPaid),
      balanceDueDelta: roundMoney(student.remainingBalance - summary.remainingBalance),
      paymentCount: studentPayments.length,
      legacyKinds: [...new Set(studentPayments.map((payment) => payment.kind).filter((kind) => LEGACY_KINDS.has(kind)))],
    };
  }).filter((row) => row.amountPaidDelta !== 0 || row.balanceDueDelta !== 0);

  console.log(JSON.stringify({
    auditedAt: new Date().toISOString(),
    studentCount: students.length,
    paymentCount: payments.length,
    paymentKinds,
    mismatchCount: mismatches.length,
    mismatches,
  }, null, 2));
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
