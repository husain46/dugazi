import type { ComponentProps } from "react";

/** Glass panel from the design system: cream 7% fill, 14px blur, cream 16% hairline, 18px radius. */
export default function Glass({ className = "", ...props }: ComponentProps<"div">) {
  return <div {...props} className={`glass relative p-6 shadow-[0_30px_80px_-40px_rgb(0_0_0/0.6)] ${className}`} />;
}
