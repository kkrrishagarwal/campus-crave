"use client";

import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
}: ErrorStateProps) {
  return (
    <Card className="border-destructive/40">
      <CardContent className="flex flex-col items-center justify-center py-10 text-center">
        <AlertCircle className="mb-3 h-8 w-8 text-destructive" />
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">{message}</p>
        {onRetry ? (
          <Button variant="outline" onClick={onRetry} className="mt-4">
            Try Again
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}
