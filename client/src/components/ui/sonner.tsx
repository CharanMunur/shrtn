import { useTheme } from "@/providers/theme-provider"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CheckTickCircleIcon, InformationCircleIcon, AlertTriangleIcon, AlertCircleIcon, RefreshIcon } from "@/components/icons"

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      icons={{
        success: (
          <CheckTickCircleIcon className="size-4" aria-hidden />
        ),
        info: (
          <InformationCircleIcon className="size-4" aria-hidden />
        ),
        warning: (
          <AlertTriangleIcon className="size-4" aria-hidden />
        ),
        error: (
          <AlertCircleIcon className="size-4" aria-hidden />
        ),
        loading: (
          <RefreshIcon className="size-4 animate-spin" aria-hidden />
        ),
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
