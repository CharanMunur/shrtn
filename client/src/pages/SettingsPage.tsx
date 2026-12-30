import { useState } from "react"
import { useAuth } from "@/providers/auth-provider"
import { ApiError } from "@/lib/api"
import { LockCloseIcon, ShieldCheckIcon, RefreshIcon, KeyLeftIcon } from "@/components/icons"

export function SettingsPage() {
  const { email, changePassword } = useAuth()
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmNewPassword, setConfirmNewPassword] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!currentPassword || !newPassword || !confirmNewPassword) {
      setError("All fields are required.")
      return
    }
    if (newPassword !== confirmNewPassword) {
      setError("New passwords do not match.")
      return
    }
    if (newPassword.length < 6) {
      setError("New password must be at least 6 characters.")
      return
    }
    setIsLoading(true)
    setError("")
    setSuccess("")
    try {
      const res = await changePassword({ currentPassword, newPassword })
      setSuccess(res.message || "Password updated successfully.")
      setCurrentPassword("")
      setNewPassword("")
      setConfirmNewPassword("")
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to change password.")
    } finally {
      setIsLoading(false)
    }
  }

  const inputClass =
    "h-10 w-full rounded-[10px] border border-input bg-background pl-9 pr-3 py-2 text-base md:text-sm text-foreground shadow-[inset_0_1px_2px_rgb(23_24_33/0.04)] placeholder:text-muted-foreground transition-[border-color,box-shadow] duration-150 focus-visible:border-brand-border focus-visible:ring-3 focus-visible:ring-ring/35 focus-visible:outline-none disabled:opacity-50 dark:bg-input/20 dark:shadow-none"

  return (
    <div className="max-w-xl mx-auto py-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.025em] text-foreground">
          Settings
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your account security.
        </p>
      </div>

      {/* Account status */}
      <div className="ui-shell-lg">
        <div className="px-3 pt-1.5 pb-2">
          <h2 className="text-xs font-medium text-muted-foreground">Account</h2>
        </div>
        <div className="ui-panel-lg px-5 py-4 space-y-3 text-sm">
          <div className="flex items-center justify-between gap-3">
            <span className="text-muted-foreground">Email</span>
            <span className="font-medium text-foreground text-right wrap-anywhere">{email}</span>
          </div>
          <div className="flex items-center justify-between gap-3 pt-3 border-t border-border">
            <span className="text-muted-foreground">Status</span>
            <span className="ui-pill-active">
              <ShieldCheckIcon className="size-3" aria-hidden />
              Verified
            </span>
          </div>
        </div>
      </div>

      {/* Change password */}
      <div className="ui-shell-lg">
        <div className="flex items-center gap-2 px-3 pt-1.5 pb-2">
          <KeyLeftIcon className="size-3.5 text-muted-foreground" aria-hidden />
          <h2 className="text-xs font-medium text-muted-foreground">Change password</h2>
        </div>
        <div className="ui-panel-lg px-5 py-5">
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-foreground" htmlFor="current-pwd">
                Current password
              </label>
              <div className="relative">
                <LockCloseIcon className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" aria-hidden />
                <input
                  id="current-pwd"
                  type="password"
                  placeholder="Enter current password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  disabled={isLoading}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-foreground" htmlFor="new-pwd">
                New password
              </label>
              <div className="relative">
                <LockCloseIcon className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" aria-hidden />
                <input
                  id="new-pwd"
                  type="password"
                  placeholder="At least 6 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  disabled={isLoading}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-foreground" htmlFor="confirm-new-pwd">
                Confirm new password
              </label>
              <div className="relative">
                <LockCloseIcon className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" aria-hidden />
                <input
                  id="confirm-new-pwd"
                  type="password"
                  placeholder="Re-enter new password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  disabled={isLoading}
                  className={inputClass}
                />
              </div>
            </div>

            {error && (
              <div className="rounded-[10px] bg-destructive/10 border border-destructive/20 px-3 py-2 text-[13px] text-destructive">
                {error}
              </div>
            )}

            {success && (
              <div className="rounded-[10px] bg-success-soft border border-success-border px-3 py-2 text-[13px] text-success flex items-center gap-1.5">
                <ShieldCheckIcon className="size-4 shrink-0" aria-hidden />
                {success}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="ui-btn-primary h-10 w-full rounded-[10px] text-sm font-medium disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
            >
              {isLoading && <RefreshIcon className="size-4 animate-spin" aria-hidden />}
              Update password
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
