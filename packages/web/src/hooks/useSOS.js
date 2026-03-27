import { useContext } from "react";
import { SOSContext } from "../context/SOSContext";

export function useSOSContext() {
  const context = useContext(SOSContext);
  if (!context) {
    throw new Error("useSOSContext must be used within SOSProvider");
  }
  return context;
}
