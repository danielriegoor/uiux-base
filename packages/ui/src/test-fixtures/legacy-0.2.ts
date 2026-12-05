// Baseline publicada 0.2.0; fixture de compatibilidade, não editar para aceitar regressão.
export const legacyTheme = {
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
export const legacySpacing = {
  component: legacyTheme.shared.space.component,
  layout: legacyTheme.shared.space.layout,
  radius: legacyTheme.shared.radius
} as const;
export const legacyExports = [
  "AppStateBoundary",
  "BlockedState",
  "Button",
  "Checkbox",
  "DashboardContent",
  "DashboardShell",
  "DataTable",
  "DataTableEmptyState",
  "DataTablePagination",
  "DataTableToolbar",
  "Dialog",
  "DialogClose",
  "DialogContent",
  "DialogDescription",
  "DialogFooter",
  "DialogHeader",
  "DialogOverlay",
  "DialogPortal",
  "DialogTitle",
  "DialogTrigger",
  "DropdownMenu",
  "DropdownMenuCheckboxItem",
  "DropdownMenuContent",
  "DropdownMenuGroup",
  "DropdownMenuItem",
  "DropdownMenuLabel",
  "DropdownMenuPortal",
  "DropdownMenuRadioGroup",
  "DropdownMenuRadioItem",
  "DropdownMenuSeparator",
  "DropdownMenuShortcut",
  "DropdownMenuSub",
  "DropdownMenuSubContent",
  "DropdownMenuSubTrigger",
  "DropdownMenuTrigger",
  "EmptyState",
  "ErrorState",
  "FieldGroup",
  "FormSection",
  "GuardNotice",
  "Input",
  "KpiCard",
  "LoadingState",
  "RequireAccess",
  "Select",
  "SelectContent",
  "SelectGroup",
  "SelectItem",
  "SelectLabel",
  "SelectScrollDownButton",
  "SelectScrollUpButton",
  "SelectSeparator",
  "SelectTrigger",
  "SelectValue",
  "Sidebar",
  "Skeleton",
  "StatusBadge",
  "StatusBar",
  "SubmitBar",
  "Tabs",
  "TabsContent",
  "TabsList",
  "TabsTrigger",
  "Textarea",
  "ThemeToggle",
  "ToastProvider",
  "Tooltip",
  "TooltipContent",
  "TooltipProvider",
  "TooltipTrigger",
  "Topbar",
  "UiFoundationMark",
  "WorkspaceStateNotice",
  "buttonVariants",
  "cn",
  "colorTokens",
  "createAppMetadata",
  "createRouteNav",
  "spacingTokens",
  "themeTokens",
  "toast",
  "useAsyncState",
  "useDisclosure"
] as const;
