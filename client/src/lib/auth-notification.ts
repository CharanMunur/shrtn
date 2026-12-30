import { toast } from "sonner"

export function notifySignedIn(message = "Signed in") {
  toast.success(message, {
    id: "signed-in",
    position: "top-center",
    className: "sign-in-toast",
    duration: 2200,
  })
}
