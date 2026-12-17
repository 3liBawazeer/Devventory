"use client";

import React from 'react';
import { LucideIcon } from 'lucide-react';
import { Button } from '../ui/button';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}) => {
  return (
    <div className="desktop-panel flex flex-col items-center justify-center px-6 py-16 text-center rounded-md bg-card">
      <div className="h-14 w-14 rounded-md bg-primary/10 text-primary flex items-center justify-center mb-5">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="font-semibold text-base text-foreground mb-1">{title}</h3>
      <p className="text-sm text-muted-foreground max-w-sm mb-6 leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <Button onClick={onAction} size="sm">
          {actionLabel}
        </Button>
      )}
    </div>
  );
};
