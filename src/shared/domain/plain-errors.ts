import { z } from "zod";

// What a person reads when a rule has no message of its own.
const LABELS: Record<string, string> = {
  event_date: "date",
  next_due_date: "first due date",
  next_emi_date: "first EMI date",
  next_renewal_date: "next billing date",
  opening_date: "date",
  payment_date: "date",
  principal_amount: "loan amount",
  reduces_side: "side this reduces",
  total_amount: "total",
};

z.config({
  customError: (issue) => {
    const field = String(issue.path?.at(-1) ?? "value");
    const label =
      LABELS[field] ?? field.replace(/_id$/, "").replaceAll("_", " ");
    const subject = label.charAt(0).toUpperCase() + label.slice(1);

    switch (issue.code) {
      case "invalid_type":
        return issue.expected === "number"
          ? `Enter a number for ${label}.`
          : `Enter the ${label}.`;
      case "too_small":
        if (issue.origin !== "number") return `Enter the ${label}.`;

        return `${subject} must be ${issue.inclusive ? "at least" : "more than"} ${issue.minimum}.`;
      case "too_big":
        return issue.origin === "number"
          ? `${subject} can be at most ${issue.maximum}.`
          : `${subject} is too long.`;
      case "invalid_value":
      case "invalid_union":
        return `Choose the ${label}.`;
      default:
        return undefined;
    }
  },
});
