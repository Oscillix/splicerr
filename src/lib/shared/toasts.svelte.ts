export type ToastVariant = "default" | "error"

export type Toast = {
    id: number
    message: string
    variant: ToastVariant
}

let nextId = 1

export const toasts = $state<Toast[]>([])

export function showToast(
    message: string,
    { variant = "default", duration = 2600 }: { variant?: ToastVariant; duration?: number } = {}
) {
    const id = nextId++
    toasts.push({ id, message, variant })
    if (toasts.length > 4) toasts.shift()
    setTimeout(() => dismissToast(id), duration)
}

export function dismissToast(id: number) {
    const index = toasts.findIndex((t) => t.id === id)
    if (index > -1) toasts.splice(index, 1)
}
