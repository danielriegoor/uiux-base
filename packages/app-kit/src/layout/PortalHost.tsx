import type { ReactNode } from "react";
import { PortalHostContext, type PortalHost } from "./portal-host-context";

export function PortalHostProvider({
  children,
  container
}: {
  children: ReactNode;
  container: PortalHost;
}) {
  return <PortalHostContext.Provider value={container}>{children}</PortalHostContext.Provider>;
}
