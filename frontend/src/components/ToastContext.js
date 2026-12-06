import React from "react";

export const ToastContext = React.createContext({ notify: () => {} });

export function useToast() {
  return React.useContext(ToastContext);
}
