import { ApiError } from "@/graft"

function extractErrorMessage(err: Error): string {
  if (err instanceof ApiError) {
    return err.detail
  }
  return err?.message || "Something went wrong."
}

export const handleError = function (this: (msg: string) => void, err: Error) {
  const errorMessage = extractErrorMessage(err)
  this(errorMessage)
}

export const getInitials = (name: string): string => {
  return name
    .split(" ")
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase()
}
