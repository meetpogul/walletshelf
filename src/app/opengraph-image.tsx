import { ImageResponse } from "next/og";

// The card shown when the site's link is shared.
export const alt = "Expense Manager: an expense tracker that works offline";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        width: "100%",
        height: "100%",
        padding: 90,
        background: "linear-gradient(135deg, #0f766e, #134e4a)",
        color: "#ffffff",
      }}
    >
      <div style={{ display: "flex", fontSize: 34, opacity: 0.85 }}>
        Expense Manager
      </div>
      <div
        style={{
          display: "flex",
          fontSize: 80,
          lineHeight: 1.1,
          marginTop: 24,
          maxWidth: 900,
        }}
      >
        Know where your money goes
      </div>
      <div
        style={{ display: "flex", fontSize: 30, marginTop: 40, opacity: 0.85 }}
      >
        Works offline · Phone and computer · Budgets and loans
      </div>
    </div>,
    size,
  );
}
