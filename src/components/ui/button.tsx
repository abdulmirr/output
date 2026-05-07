"use client"

import { Button as ButtonPrimitive } from "@base-ui/react/button"
import type { VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"
import { buttonVariants } from "./button-variants"

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

// Re-export so existing `import { buttonVariants } from "@/components/ui/button"`
// callers from CLIENT components keep working. Server components must import
// from "@/components/ui/button-variants" directly — `"use client"` here makes
// any export from this file client-only at the runtime boundary.
export { Button, buttonVariants }
