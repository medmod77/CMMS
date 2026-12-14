import { useMachines } from "./context/MachineContext";
import { useCMMS } from "./context/CMMSContext";
export function P() {
  const a = useMachines();
  const b = useCMMS();
  return [a.setMachines, b.setWorkOrders, b.setSpareParts];
}
