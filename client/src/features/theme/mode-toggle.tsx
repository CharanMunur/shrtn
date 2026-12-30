import { MoonIcon, SunIcon } from "@/components/icons"

import { Button } from "@/components/ui/button"
import { useTheme } from "@/providers/theme-provider"

export function ModeToggle() {
  const { setTheme } = useTheme()

  return (
    <Button
      variant="outline"
      size="icon-sm"
      onClick={() => setTheme(document.documentElement.classList.contains("dark") ? "light" : "dark")}
    >
      <SunIcon className="size-[1.1rem] dark:hidden" aria-hidden />
      <MoonIcon className="hidden size-[1.1rem] dark:block" aria-hidden />
      <span className="sr-only">Toggle theme</span>
    </Button>
  )
}
