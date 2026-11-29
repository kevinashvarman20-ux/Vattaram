/**
 * VATTARAM AgriVoice Design System Tokens
 * Exact brand palette, typography, spacing, radii, shadows, and breakpoints.
 */
export const designTokens = {
  colors: {
    primary: {
      forest: "#176B45",
      leaf: "#78A96B",
    },
    background: {
      canvas: "#F7F8F3",
      white: "#FFFFFF",
      softGreen: "#EDF3EA",
    },
    text: {
      primary: "#202923",
      secondary: "#737B75",
    },
    border: "#E3E8E1",
    status: {
      verified: "#27845A",
      pending: "#D99A32",
      rejected: "#C94D4D",
    },
  },
  typography: {
    heading: '"Outfit", "Noto Sans Tamil", system-ui, sans-serif',
    sans: '"Geist", "Noto Sans Tamil", system-ui, -apple-system, sans-serif',
    mono: '"Geist Mono", ui-monospace, SFMono-Regular, monospace',
    tamil: '"Noto Sans Tamil", "Geist", system-ui, sans-serif',
  },
  spacing: {
    sectionY: "py-16 md:py-24",
    containerX: "px-4 sm:px-6 lg:px-8",
    dashboardPadding: "p-4 sm:p-6 lg:p-8",
    cardGap: "gap-6",
  },
  radii: {
    sm: "6px",
    md: "10px",
    lg: "14px",
    xl: "20px",
  },
  shadows: {
    subtle: "0 1px 2px rgba(32, 41, 35, 0.04)",
    card: "0 2px 10px rgba(32, 41, 35, 0.05)",
    elevated: "0 10px 30px rgba(23, 107, 69, 0.08)",
  },
  breakpoints: {
    sm: "640px",
    md: "768px",
    lg: "1024px",
    xl: "1280px",
  },
  touchTargetMin: "44px",
} as const;
