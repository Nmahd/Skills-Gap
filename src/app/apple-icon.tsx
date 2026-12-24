import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};

export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#FAF9F6",
          borderRadius: 36,
        }}
      >
        <svg
          width="132"
          height="132"
          viewBox="0 0 36 36"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect x="2" y="23" width="10.5" height="10.5" fill="#101828" />
          <rect x="12.5" y="12.5" width="10.5" height="10.5" fill="#C2410C" />
          <rect x="23" y="2" width="10.5" height="10.5" fill="#101828" />
        </svg>
      </div>
    ),
    { ...size }
  );
}
