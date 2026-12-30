import { useState, useEffect } from "react"
import {
  RefreshIcon,
  LinkSlantIcon,
  CopyIcon,
  CopyCopiedIcon,
  ExternalLinkSquareIcon,
  AlertTriangleIcon,
  QrIcon,
  LockCloseIcon,
  EyeOnIcon,
  EyeOffIcon,
  MultipleCrossCancelIcon,
  ClockIcon,
  PhoneIcon,
  FireIcon,
  TagIcon,
  ChevronDownIcon,
} from "@/components/icons"
import { useAuth } from "@/providers/auth-provider"
import { createShortUrl, getUserUrls } from "@/lib/urls-api"
import { ApiError } from "@/lib/api"
import { extractShortCode, buildShortUrl, downloadQrCode } from "@/lib/url"
import { QrCodeDialog } from "@/components/url-shortener/QrCodeDialog"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"

const URL_LIMIT = 25

export function ShortenPage() {
  const { token } = useAuth()
  const [longUrl, setLongUrl] = useState("")
  const [customCode, setCustomCode] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [expiryOption, setExpiryOption] = useState<"1" | "7" | "30" | "90">("30")
  const [iosUrl, setIosUrl] = useState("")
  const [androidUrl, setAndroidUrl] = useState("")
  const [maxClicks, setMaxClicks] = useState("")
  const [activeTab, setActiveTab] = useState("basic")
  const [result, setResult] = useState<{
    shortCode: string
    shortUrl: string
    expiresAt: string
    isPasswordProtected?: boolean
    iosUrl?: string
    androidUrl?: string
    maxClicks?: number
  } | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [copied, setCopied] = useState(false)
  const [urlCount, setUrlCount] = useState<number | null>(null)
  const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null)
  const [qrCodeCode, setQrCodeCode] = useState<string>("")

  async function handleDownload(shortUrl: string, shortCode: string) {
    try {
      await downloadQrCode(shortUrl, shortCode)
    } catch {
      toast.error("Failed to download QR code.")
    }
  }

  useEffect(() => {
    getUserUrls(token!)
      .then((urls) => setUrlCount(urls.length))
      .catch(() => {})
  }, [token])

  const atLimit = urlCount !== null && urlCount >= URL_LIMIT
  const nearLimit = urlCount !== null && urlCount >= URL_LIMIT - 5 && !atLimit

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = longUrl.trim()
    if (!trimmed) {
      setError("Please enter a destination URL.")
      return
    }
    if (atLimit) return
    setIsLoading(true)
    setError("")
    setResult(null)
    setCopied(false)
    try {
      const offsetDate = new Date(Date.now() + parseInt(expiryOption) * 24 * 60 * 60 * 1000)
      const expiresAtStr = new Date(offsetDate.getTime() - offsetDate.getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 19)

      const parsedMaxClicks = maxClicks.trim() ? parseInt(maxClicks.trim(), 10) : undefined

      const payload = {
        originalUrl: trimmed,
        customCode: customCode.trim() || undefined,
        expiresAt: expiresAtStr,
        password: password.trim() || undefined,
        iosUrl: iosUrl.trim() || undefined,
        androidUrl: androidUrl.trim() || undefined,
        maxClicks:
          parsedMaxClicks && !isNaN(parsedMaxClicks) && parsedMaxClicks > 0 ? parsedMaxClicks : undefined,
      }

      const data = await createShortUrl(payload, token!)

      let shortUrl = ""
      if (data.shortUrl && data.shortUrl.includes("http")) {
        shortUrl = data.shortUrl
      } else if (data.shortCode && data.shortCode.includes("http")) {
        shortUrl = data.shortCode
      } else {
        const code = data.shortCode || data.shortUrl || ""
        if (code) shortUrl = buildShortUrl(code)
      }

      let shortCode = shortUrl ? extractShortCode(shortUrl) : ""
      if (!shortCode) shortCode = data.shortCode || data.shortUrl || ""

      setResult({
        shortCode,
        shortUrl,
        expiresAt: data.expiresAt,
        isPasswordProtected: !!password.trim(),
        iosUrl: data.iosUrl,
        androidUrl: data.androidUrl,
        maxClicks: data.maxClicks,
      })
      setUrlCount((c) => (c !== null ? c + 1 : c))
      setCustomCode("")
      setPassword("")
      setIosUrl("")
      setAndroidUrl("")
      setMaxClicks("")
      toast.success("Short link created successfully!")
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to shorten URL.")
    } finally {
      setIsLoading(false)
    }
  }

  function handleCopy() {
    if (!result?.shortUrl) return
    navigator.clipboard.writeText(result.shortUrl)
    setCopied(true)
    toast.success("Copied to clipboard!")
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 py-8">

      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold text-foreground tracking-[-0.025em]">
          Shorten a URL
        </h1>
        <p className="mt-1 max-w-xl text-sm text-muted-foreground">
          Create smart links with custom aliases, expiry, and device routing.
        </p>
      </div>

      {/* Limit warning */}
      {atLimit && (
        <div className="flex items-start gap-2.5 rounded-[12px] border border-destructive/20 bg-destructive/10 px-4 py-3">
          <AlertTriangleIcon className="size-4 text-destructive shrink-0 mt-0.5" aria-hidden />
          <div>
            <p className="text-sm font-medium text-destructive">Quota reached</p>
            <p className="text-xs text-muted-foreground mt-0.5">Delete existing links to create new ones.</p>
          </div>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="ui-shell-lg">
          <div className="ui-panel-lg p-4 @xl:px-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="long-url" className="text-sm font-medium text-foreground">
                Destination URL
              </label>
              {urlCount !== null && (
                <div className="flex items-center gap-2.5">
                  <div aria-hidden className="hidden h-1 w-20 overflow-hidden rounded-full bg-selected-border @xl:block">
                    <div
                      className={`h-full rounded-full transition-[width] ${atLimit ? "bg-destructive" : nearLimit ? "bg-warning" : "bg-foreground"}`}
                      style={{ width: `${Math.min((urlCount / URL_LIMIT) * 100, 100)}%` }}
                    />
                  </div>
                  <span className={`tabular-nums ${atLimit ? "ui-pill-danger" : nearLimit ? "ui-pill-warning" : "ui-pill-muted"}`}>
                    {urlCount} / {URL_LIMIT} links used
                  </span>
                </div>
              )}
            </div>
            <div className="flex flex-col gap-2.5 @xl:flex-row">
              <div className="relative min-w-0 flex-1">
                <LinkSlantIcon className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" aria-hidden />
                <Input
                  id="long-url"
                  type="url"
                  placeholder="https://your-long-url.com/..."
                  value={longUrl}
                  onChange={(e) => setLongUrl(e.target.value)}
                  disabled={isLoading || atLimit}
                  className="h-10 rounded-[9px] px-9 @xl:text-sm dark:bg-background"
                />
                {longUrl && !isLoading && (
                  <button
                    type="button"
                    aria-label="Clear destination URL"
                    onClick={() => setLongUrl("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer p-1"
                  >
                    <MultipleCrossCancelIcon className="size-3.5" aria-hidden />
                  </button>
                )}
              </div>
              <Button
                type="submit"
                disabled={isLoading || atLimit}
                className="h-10 shrink-0 rounded-[9px] px-4 [--shadow-btn-primary:inset_0_0_0_1px_var(--brand-border-solid),inset_0_2px_0_rgb(255_255_255/0.4)]"
              >
                {isLoading ? (
                  <><RefreshIcon className="size-4 animate-spin" aria-hidden /> Creating…</>
                ) : (
                  <>
                    <LinkSlantIcon className="size-4" aria-hidden />
                    Shorten
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>

        {/* Options Shell */}
        <div className="ui-shell-lg">
          <div className="ui-panel-lg p-4 @xl:p-5">
            <div className="mb-4">
              <h2 className="text-sm font-semibold text-foreground">Link settings</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">Optional controls for how your short link behaves</p>
            </div>
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid w-full grid-cols-3 gap-1 p-1 rounded-[14px]">
                <TabsTrigger value="basic" className="h-10 @xl:h-9 min-w-0 gap-1.5 px-1 text-xs @xl:text-[13px] cursor-pointer @max-xl:[&_svg]:hidden">
                  <TagIcon className="size-3.5" aria-hidden />
                  <span className="@xl:hidden">Basics</span>
                  <span className="hidden @xl:inline">Alias & expiry</span>
                </TabsTrigger>
                <TabsTrigger value="security" className="h-10 @xl:h-9 min-w-0 gap-1.5 px-1 text-xs @xl:text-[13px] cursor-pointer @max-xl:[&_svg]:hidden">
                  <FireIcon className="size-3.5" aria-hidden />
                  <span className="@xl:hidden">Limits</span>
                  <span className="hidden @xl:inline">Auto-destruct</span>
                </TabsTrigger>
                <TabsTrigger value="routing" className="h-10 @xl:h-9 min-w-0 gap-1.5 px-1 text-xs @xl:text-[13px] cursor-pointer @max-xl:[&_svg]:hidden">
                  <PhoneIcon className="size-3.5" aria-hidden />
                  <span className="@xl:hidden">Devices</span>
                  <span className="hidden @xl:inline">Device routes</span>
                </TabsTrigger>
              </TabsList>

              {/* Tab: Alias & Expiry */}
              <TabsContent value="basic" className="mt-5">
                <div className="grid grid-cols-1 @xl:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="custom-code" className="text-[13px] font-medium text-foreground">
                      Custom alias
                    </label>
                    <div className="flex h-10 w-full items-stretch overflow-hidden rounded-[10px] border border-input bg-background shadow-[inset_0_1px_2px_rgb(23_24_33/0.04)] transition-[border-color,box-shadow] duration-150 focus-within:border-brand-border focus-within:ring-3 focus-within:ring-ring/35 dark:bg-input/20 dark:shadow-none">
                      <span className="flex items-center border-r border-input bg-shell/75 px-3 text-[13px] font-medium tracking-[-0.01em] text-muted-foreground select-none whitespace-nowrap">
                        shrtn.fun/
                      </span>
                      <input
                        id="custom-code"
                        type="text"
                        placeholder="summer-launch"
                        value={customCode}
                        onChange={(e) => setCustomCode(e.target.value)}
                        disabled={isLoading || atLimit}
                        className="min-w-0 flex-1 bg-transparent px-3 text-base md:text-sm tracking-[-0.01em] text-foreground placeholder:text-muted-foreground/75 outline-none disabled:cursor-not-allowed disabled:opacity-60"
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">Leave blank to auto-generate.</p>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="expiry-option" className="text-[13px] font-medium text-foreground">
                      Expires after
                    </label>
                    <div className="relative">
                      <select
                        id="expiry-option"
                        value={expiryOption}
                        onChange={(e) => setExpiryOption(e.target.value as typeof expiryOption)}
                        disabled={isLoading || atLimit}
                        className="h-10 w-full appearance-none rounded-[10px] border border-input bg-background pl-3 pr-9 text-base md:text-sm text-foreground shadow-[inset_0_1px_2px_rgb(23_24_33/0.04)] focus-visible:border-brand-border focus-visible:ring-3 focus-visible:ring-ring/35 focus-visible:outline-none cursor-pointer dark:bg-input/20 dark:shadow-none"
                      >
                        <option value="1">1 day</option>
                        <option value="7">7 days</option>
                        <option value="30">30 days (default)</option>
                        <option value="90">90 days</option>
                      </select>
                      <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" aria-hidden />
                    </div>
                    <p className="text-xs text-muted-foreground">Link stops working after this period.</p>
                  </div>
                </div>
              </TabsContent>

              {/* Tab: Auto-Destruct */}
              <TabsContent value="security" className="mt-5">
                <div className="grid grid-cols-1 @xl:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="max-clicks" className="text-[13px] font-medium text-foreground">
                      Burn after clicks
                    </label>
                    <Input
                      id="max-clicks"
                      type="number"
                      min="1"
                      placeholder="e.g. 5"
                      value={maxClicks}
                      onChange={(e) => setMaxClicks(e.target.value)}
                      disabled={isLoading || atLimit}
                      className="text-base md:text-sm h-10 tabular-nums"
                    />
                    <p className="text-xs text-muted-foreground">Link deactivates after this many visits.</p>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="link-password" className="text-[13px] font-medium text-foreground">
                      Password lock
                    </label>
                    <div className="relative">
                      <Input
                        id="link-password"
                        type={showPassword ? "text" : "password"}
                        placeholder="Set unlock password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        disabled={isLoading || atLimit}
                        className="pr-9 text-base md:text-sm h-10"
                      />
                      <button
                        type="button"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer p-1"
                      >
                        {showPassword ? <EyeOffIcon className="size-3.5" aria-hidden /> : <EyeOnIcon className="size-3.5" aria-hidden />}
                      </button>
                    </div>
                    <p className="text-xs text-muted-foreground">Visitors must enter this to open the link.</p>
                  </div>
                </div>
              </TabsContent>

              {/* Tab: Device Routes */}
              <TabsContent value="routing" className="mt-5">
                <div className="grid grid-cols-1 @xl:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="ios-url" className="text-[13px] font-medium text-foreground">
                      iOS redirect
                    </label>
                    <Input
                      id="ios-url"
                      type="url"
                      placeholder="https://apps.apple.com/..."
                      value={iosUrl}
                      onChange={(e) => setIosUrl(e.target.value)}
                      disabled={isLoading || atLimit}
                      className="text-base md:text-sm h-10"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="android-url" className="text-[13px] font-medium text-foreground">
                      Android redirect
                    </label>
                    <Input
                      id="android-url"
                      type="url"
                      placeholder="https://play.google.com/..."
                      value={androidUrl}
                      onChange={(e) => setAndroidUrl(e.target.value)}
                      disabled={isLoading || atLimit}
                      className="text-base md:text-sm h-10"
                    />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mt-4">
                  iOS and Android visitors are sent to their matching URL; everyone else hits the main destination.
                </p>
              </TabsContent>
            </Tabs>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div role="alert" className="flex items-center gap-2 rounded-[12px] border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            <AlertTriangleIcon className="size-4 shrink-0" aria-hidden />
            <span>{error}</span>
          </div>
        )}
      </form>

      {/* Result */}
      {result && (
        <div className="ui-shell-lg animate-in fade-in slide-in-from-bottom-2 duration-200">
          <div className="ui-panel-lg p-5 space-y-4">
            {/* Status row */}
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="ui-pill-active text-xs px-2.5 py-1">
                <span className="ui-status-dot" />
                Link created
              </span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {result.isPasswordProtected && (
                  <Badge variant="secondary">
                    <LockCloseIcon className="size-3" aria-hidden /> Password
                  </Badge>
                )}
                {result.maxClicks != null && (
                  <Badge variant="secondary">
                    <FireIcon className="size-3" aria-hidden /> {result.maxClicks} clicks
                  </Badge>
                )}
                {(result.iosUrl || result.androidUrl) && (
                  <Badge variant="secondary">
                    <PhoneIcon className="size-3" aria-hidden /> Smart routed
                  </Badge>
                )}
              </div>
            </div>

            {/* Short URL display */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="min-w-0 basis-full rounded-[10px] border border-selected-border bg-selected px-3.5 h-10 flex items-center @xl:basis-auto @xl:flex-1">
                <span className="text-sm font-semibold tracking-[-0.01em] text-foreground truncate">{result.shortUrl}</span>
              </div>
              <Button onClick={handleCopy} size="sm" className="h-10 px-4 shrink-0">
                {copied ? (
                  <>
                    <CopyCopiedIcon className="size-3.5" aria-hidden />
                    Copied
                  </>
                ) : (
                  <>
                    <CopyIcon className="size-3.5" aria-hidden />
                    Copy
                  </>
                )}
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-10 px-3.5 shrink-0"
                onClick={() => {
                  setQrCodeUrl(result.shortUrl)
                  setQrCodeCode(result.shortCode)
                }}
              >
                <QrIcon className="size-3.5" aria-hidden />
                QR
              </Button>
              <Button
                variant="outline"
                size="icon"
                aria-label="Open short link in a new tab"
                className="size-10 shrink-0"
                onClick={() => window.open(result.shortUrl, "_blank")}
              >
                <ExternalLinkSquareIcon className="size-3.5" aria-hidden />
              </Button>
            </div>
          </div>

          {/* Shell Footer Caption */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 pt-2.5 pb-1 text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5 tabular-nums">
              <ClockIcon className="size-3" aria-hidden />
              Expires {new Date(result.expiresAt).toLocaleDateString()}
            </div>
            <span className="wrap-anywhere text-foreground/80 font-medium tracking-[-0.01em]">/{result.shortCode}</span>
          </div>
        </div>
      )}

      <QrCodeDialog
        isOpen={!!qrCodeUrl}
        onClose={() => setQrCodeUrl(null)}
        qrCodeUrl={qrCodeUrl}
        qrCodeCode={qrCodeCode}
        onDownload={() => handleDownload(qrCodeUrl!, qrCodeCode)}
      />
    </div>
  )
}
