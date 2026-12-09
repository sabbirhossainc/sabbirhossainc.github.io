import type { GlobalProvider } from "@ladle/react";
import { TooltipProvider } from "@portfolio/ui/components/tooltip";
import "./stories.css";

export const Provider: GlobalProvider = ({ children, globalState }) => (
  <div className={globalState.theme === "dark" ? "dark" : ""}>
    <TooltipProvider>
      <div className="min-h-screen bg-background p-6 font-sans text-foreground">{children}</div>
    </TooltipProvider>
  </div>
);
