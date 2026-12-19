import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Organizer — Task Management & Team Workspace";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OgImage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const isKa = locale === "ka";

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#141311",
          padding: "64px 72px",
          color: "#f4f2ee",
          fontFamily: "sans-serif",
          borderTop: "8px solid #FACC15",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 12,
              backgroundColor: "#FACC15",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 26,
              fontWeight: 700,
              color: "#18181b",
            }}
          >
            O
          </div>
          <span style={{ fontSize: 28, fontWeight: 600, letterSpacing: -0.5 }}>
            Organizer
          </span>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 18,
            maxWidth: 940,
          }}
        >
          <div
            style={{
              fontSize: 56,
              fontWeight: 600,
              lineHeight: 1.12,
              letterSpacing: -1.5,
            }}
          >
            {isKa
              ? "Task Management & Team Workspace"
              : "Keep every task visible, from personal to-dos to team releases."}
          </div>
          <div style={{ fontSize: 24, color: "#a8a29e", lineHeight: 1.4 }}>
            Kanban Boards · List View · Calendar · Team Groups · EN & KA
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: 20,
            color: "#78716c",
          }}
        >
          <span>task-manager.lukabuts.site</span>
          <span style={{ color: "#FACC15", fontWeight: 600 }}>
            Personal & Team Workspace
          </span>
        </div>
      </div>
    ),
    { ...size }
  );
}
