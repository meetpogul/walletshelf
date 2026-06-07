export function calculateLoanEmi(input: {
  principal: number;
  annualRate: number;
  tenureMonths: number;
  interestType: "reducing" | "flat";
}) {
  const { principal, annualRate, tenureMonths, interestType } = input;

  if (
    !Number.isFinite(principal) ||
    !Number.isFinite(annualRate) ||
    !Number.isInteger(tenureMonths) ||
    principal <= 0 ||
    annualRate < 0 ||
    tenureMonths <= 0
  ) {
    return null;
  }

  if (annualRate === 0) {
    return roundMoney(principal / tenureMonths);
  }

  if (interestType === "flat") {
    const totalInterest = principal * (annualRate / 100) * (tenureMonths / 12);
    return roundMoney((principal + totalInterest) / tenureMonths);
  }

  const monthlyRate = annualRate / 12 / 100;
  const factor = (1 + monthlyRate) ** tenureMonths;
  return roundMoney((principal * monthlyRate * factor) / (factor - 1));
}

export function calculateLoanPaymentSplit(input: {
  outstanding: number;
  annualRate: number;
  paymentAmount: number;
  interestType: "reducing" | "flat";
  principal: number;
  tenureMonths: number;
}) {
  const {
    outstanding,
    annualRate,
    paymentAmount,
    interestType,
    principal,
    tenureMonths,
  } = input;
  const interest =
    interestType === "flat"
      ? (principal * (annualRate / 100) * (tenureMonths / 12)) / tenureMonths
      : outstanding * (annualRate / 12 / 100);
  const interestAmount = roundMoney(Math.min(paymentAmount, interest));
  const principalAmount = roundMoney(
    Math.min(outstanding, Math.max(0, paymentAmount - interestAmount)),
  );

  return {
    interestAmount,
    principalAmount,
  };
}

export function calculateRemainingLoanMonths(input: {
  annualRate: number;
  emiAmount: number;
  interestType: "reducing" | "flat";
  outstanding: number;
}) {
  const { annualRate, emiAmount, interestType, outstanding } = input;
  if (
    !Number.isFinite(outstanding) ||
    !Number.isFinite(emiAmount) ||
    !Number.isFinite(annualRate) ||
    outstanding <= 0 ||
    emiAmount <= 0 ||
    annualRate < 0
  ) {
    return null;
  }

  if (annualRate === 0 || interestType === "flat") {
    return Math.max(1, Math.ceil(outstanding / emiAmount));
  }

  const monthlyRate = annualRate / 12 / 100;
  if (emiAmount <= outstanding * monthlyRate) {
    return null;
  }

  return Math.max(
    1,
    Math.ceil(
      -Math.log(1 - (outstanding * monthlyRate) / emiAmount) /
        Math.log(1 + monthlyRate),
    ),
  );
}

function roundMoney(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}
