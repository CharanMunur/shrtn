import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { QrIcon } from "@/components/icons"

interface QrCodeDialogProps {
  isOpen: boolean
  onClose: () => void
  qrCodeUrl: string | null
  qrCodeCode: string
  onDownload: () => void
}

export function QrCodeDialog({ isOpen, onClose, qrCodeUrl, qrCodeCode, onDownload }: QrCodeDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="sm:max-w-xs">
        <DialogHeader className="gap-1.5">
          <DialogTitle className="flex items-center gap-2.5 text-base font-semibold">
            <span className="ui-icon-tile size-8 shrink-0">
              <QrIcon className="size-4" aria-hidden />
            </span>
            Link QR code
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Scan to visit{" "}
            <span className="wrap-anywhere font-semibold tracking-[-0.01em] text-foreground">/{qrCodeCode}</span>
          </DialogDescription>
        </DialogHeader>
        <div className="ui-shell">
          <div className="ui-panel flex items-center justify-center p-5 bg-white">
            {qrCodeUrl && (
              <img
                src={`${qrCodeUrl}?format=qr`}
                alt={`QR Code for /${qrCodeCode}`}
                className="aspect-square w-44 max-w-full rounded-[6px]"
              />
            )}
          </div>
          <div className="flex items-center justify-between px-2.5 pt-2 pb-1 text-[11px] text-muted-foreground">
            <span className="tracking-[-0.01em] truncate">shrtn.fun/{qrCodeCode}</span>
            <span className="ui-pill-active py-0.5 px-2">
              <span className="ui-status-dot" />
              Ready
            </span>
          </div>
        </div>
        <DialogFooter className="flex gap-2 sm:justify-end">
          <Button variant="outline" size="sm" onClick={onClose} className="w-full sm:w-auto">
            Close
          </Button>
          <Button size="sm" onClick={onDownload} className="w-full sm:w-auto">
            Download PNG
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
