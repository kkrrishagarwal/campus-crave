"use client";

import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { FoodCategory } from "@/types";

interface CategoryStripProps {
  categories: FoodCategory[];
  activeCategory?: string;
  onSelectCategory?: (categoryName: string) => void;
}

export function CategoryStrip({
  categories,
  activeCategory,
  onSelectCategory,
}: CategoryStripProps) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {categories.map((cat) => {
        const isActive = activeCategory === cat.name;
        const inner = (
          <Card
            className={cn(
              "h-full cursor-pointer transition-colors hover:border-primary/60",
              isActive && "border-primary bg-primary/5"
            )}
          >
            <CardContent className="p-3.5">
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: cat.accentColor }}
                />
                <p className="font-semibold text-sm">{cat.name}</p>
              </div>
              <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
                {cat.description}
              </p>
            </CardContent>
          </Card>
        );

        if (onSelectCategory) {
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.name)}
              className="text-left"
            >
              {inner}
            </button>
          );
        }

        return (
          <Link
            key={cat.id}
            href={`/restaurants?cuisine=${encodeURIComponent(cat.name)}`}
          >
            {inner}
          </Link>
        );
      })}
    </div>
  );
}
