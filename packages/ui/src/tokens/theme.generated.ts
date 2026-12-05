// Gerado por scripts/generate-tokens.mjs. Nao edite manualmente.
export const themeTokens = {
  "light": {
    "surface": {
      "canvas": "hsl(210 24% 98%)",
      "panel": "hsl(0 0% 100%)",
      "subtle": "hsl(210 24% 97%)",
      "muted": "hsl(210 20% 96%)",
      "raised": "hsl(0 0% 100%)"
    },
    "text": {
      "strong": "hsl(222 47% 11%)",
      "body": "hsl(215 25% 27%)",
      "muted": "hsl(215 16% 47%)",
      "subtle": "hsl(215 14% 58%)",
      "inverse": "hsl(0 0% 100%)"
    },
    "border": {
      "default": "hsl(214 32% 91%)",
      "strong": "hsl(214 24% 82%)"
    },
    "ring": "hsl(217 91% 50%)",
    "accent": {
      "surface": "hsl(214 100% 97%)",
      "border": "hsl(213 97% 87%)",
      "text": "hsl(224 76% 35%)",
      "solid": "hsl(222 47% 11%)",
      "hover": "hsl(217 33% 17%)"
    },
    "onAccent": "hsl(0 0% 100%)",
    "success": {
      "surface": "hsl(152 81% 96%)",
      "border": "hsl(149 80% 80%)",
      "text": "hsl(155 100% 24%)",
      "solid": "hsl(160 84% 39%)"
    },
    "warning": {
      "surface": "hsl(48 100% 96%)",
      "border": "hsl(48 96% 76%)",
      "text": "hsl(32 81% 29%)",
      "solid": "hsl(38 92% 50%)"
    },
    "danger": {
      "surface": "hsl(0 86% 97%)",
      "border": "hsl(0 94% 82%)",
      "text": "hsl(0 74% 35%)",
      "solid": "hsl(0 72% 51%)",
      "hover": "hsl(0 74% 42%)"
    },
    "info": {
      "surface": "hsl(214 100% 97%)",
      "border": "hsl(213 97% 87%)",
      "text": "hsl(224 76% 35%)",
      "solid": "hsl(217 91% 50%)"
    },
    "overlay": "hsl(222 47% 11% / 55%)"
  },
  "dark": {
    "surface": {
      "canvas": "hsl(222 47% 7%)",
      "panel": "hsl(222 38% 11%)",
      "subtle": "hsl(220 30% 14%)",
      "muted": "hsl(217 28% 17%)",
      "raised": "hsl(222 38% 11%)"
    },
    "text": {
      "strong": "hsl(210 40% 98%)",
      "body": "hsl(214 32% 91%)",
      "muted": "hsl(215 20% 65%)",
      "subtle": "hsl(215 16% 55%)",
      "inverse": "hsl(222 47% 11%)"
    },
    "border": {
      "default": "hsl(217 24% 24%)",
      "strong": "hsl(215 20% 34%)"
    },
    "ring": "hsl(213 94% 68%)",
    "accent": {
      "surface": "hsl(224 55% 17%)",
      "border": "hsl(216 55% 32%)",
      "text": "hsl(213 94% 80%)",
      "solid": "hsl(213 94% 68%)",
      "hover": "hsl(213 97% 76%)"
    },
    "onAccent": "hsl(222 47% 11%)",
    "success": {
      "surface": "hsl(157 45% 13%)",
      "border": "hsl(155 45% 28%)",
      "text": "hsl(151 60% 74%)",
      "solid": "hsl(158 64% 52%)"
    },
    "warning": {
      "surface": "hsl(35 53% 14%)",
      "border": "hsl(39 53% 30%)",
      "text": "hsl(48 96% 76%)",
      "solid": "hsl(43 96% 56%)"
    },
    "danger": {
      "surface": "hsl(0 46% 15%)",
      "border": "hsl(0 48% 31%)",
      "text": "hsl(0 94% 82%)",
      "solid": "hsl(0 84% 66%)",
      "hover": "hsl(0 91% 71%)"
    },
    "info": {
      "surface": "hsl(224 55% 17%)",
      "border": "hsl(216 55% 32%)",
      "text": "hsl(213 94% 80%)",
      "solid": "hsl(213 94% 68%)"
    },
    "overlay": "hsl(222 47% 4% / 72%)"
  },
  "shared": {
    "space": {
      "component": {
        "xs": "0.25rem",
        "sm": "0.5rem",
        "md": "0.75rem",
        "lg": "1rem",
        "xl": "1.5rem"
      },
      "layout": {
        "section": "2rem",
        "page": "3rem",
        "shell": "4rem"
      }
    },
    "radius": {
      "sm": "0.25rem",
      "md": "0.375rem",
      "lg": "0.5rem"
    }
  }
} as const;

export type ThemeTokens = typeof themeTokens;

export const componentTokens = {
  "legacy": {
    "radius": {
      "control": "0.375rem",
      "surface": "0.5rem",
      "media": "0.5rem",
      "overlay": "0.5rem",
      "overlayCompact": "0.375rem",
      "controlCompact": "0.25rem",
      "pill": "9999px"
    },
    "space": {
      "surface": "1rem",
      "overlay": "1.5rem",
      "controlX": "0.75rem",
      "controlY": "0.5rem",
      "controlGap": "0.5rem",
      "buttonX": "1rem"
    },
    "size": {
      "control": "2.75rem"
    },
    "shadow": {
      "surface": "0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)",
      "overlay": "0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)",
      "overlayCompact": "0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)"
    },
    "layer": {
      "drawerBackdrop": "40",
      "overlay": "50",
      "skipLink": "60"
    },
    "motion": {
      "control": "150ms",
      "enter": "160ms",
      "exit": "120ms",
      "drawer": "200ms",
      "loading": "1s",
      "pulse": "2s"
    },
    "font": {
      "family": "inherit",
      "size": "inherit",
      "lineHeight": "inherit"
    }
  },
  "modern": {
    "radius": {
      "control": "0.625rem",
      "surface": "0.875rem",
      "media": "1rem",
      "overlay": "0.875rem",
      "overlayCompact": "0.625rem",
      "controlCompact": "0.375rem",
      "pill": "9999px"
    },
    "space": {
      "surface": "1.25rem",
      "overlay": "1.75rem",
      "controlX": "0.875rem",
      "controlY": "0.5rem",
      "controlGap": "0.625rem",
      "buttonX": "1.125rem"
    },
    "size": {
      "control": "3rem"
    },
    "shadow": {
      "surface": "0 1px 2px rgb(0 0 0 / 0.09), 0 6px 16px rgb(0 0 0 / 0.08)",
      "overlay": "0 12px 36px rgb(0 0 0 / 0.22)"
    },
    "layer": {
      "drawerBackdrop": "40",
      "overlay": "50",
      "skipLink": "60"
    },
    "motion": {
      "control": "160ms",
      "enter": "180ms",
      "exit": "140ms",
      "drawer": "220ms",
      "loading": "1s",
      "pulse": "2s"
    },
    "font": {
      "size": "1rem",
      "lineHeight": "1.5"
    },
    "border": {
      "control": "hsl(215 15% 47%)"
    },
    "placeholder": {
      "control": "light-dark(hsl(215 16% 42%), hsl(215 20% 71%))"
    }
  },
  "density": {
    "compact": {
      "size": {
        "control": "2.75rem"
      },
      "space": {
        "controlX": "0.625rem",
        "controlY": "0.375rem",
        "controlGap": "0.375rem",
        "buttonX": "0.875rem",
        "surface": "0.875rem"
      }
    },
    "comfortable": {
      "size": {
        "control": "3rem"
      },
      "space": {
        "controlX": "0.875rem",
        "controlY": "0.5rem",
        "controlGap": "0.625rem",
        "buttonX": "1.125rem",
        "surface": "1.25rem"
      }
    }
  }
} as const;

export type ComponentTokens = typeof componentTokens;
