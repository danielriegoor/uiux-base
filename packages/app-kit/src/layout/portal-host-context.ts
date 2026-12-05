import { createContext, useContext } from "react";

export type PortalHost = Element | DocumentFragment | null;

export const PortalHostContext = createContext<PortalHost | undefined>(undefined);

/** Undefined uses the primitive default; null waits for the host to mount. */
export function usePortalHost(container?: PortalHost): PortalHost | undefined {
  const scopedHost = useContext(PortalHostContext);

  return container === undefined ? scopedHost : container;
}
