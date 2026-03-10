import { Badge } from "./ui/badge";
import { ExternalLink } from "lucide-react";
import { cn } from "../lib/utils";

export function Footer() {
  return (
    <footer className="sticky bottom-0 mt-auto border-t border-border bg-card/70 backdrop-blur-xl supports-[backdrop-filter]:bg-card/70 shadow-lg shadow-primary/5">
      <div className="flex flex-col items-center justify-center gap-4 py-8 md:h-24 md:flex-row">
        
        <div className="flex flex-col items-center gap-1 md:items-start">
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="font-mono text-xs">
              Secure
            </Badge>
            <span className="text-sm font-medium text-primary">FaceVault</span>
          </div>
          <p className="text-xs text-muted-foreground">
            Biometric Security Platform
          </p>
        </div>
        
        <div className="flex flex-col items-center gap-2 text-center text-sm text-muted-foreground md:items-end md:text-right">
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-1">
            <p className="flex items-center gap-1">
              <span className="text-foreground">©</span> All rights reserved.
            </p>
            <p>© 2019 - {new Date().getFullYear()}</p>
            <p>Company Name</p>
            <p className="flex items-center gap-1">
              <a
                href="#"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-medium transition-colors hover:text-primary"
              >
                web address
                <ExternalLink className="h-3 w-3" />
              </a>
            </p>
          </div>
          <p className="text-xs text-muted-foreground/80">
            Securing your digital identity with facial recognition technology
          </p>
        </div>

      </div>
    </footer>
  );
}